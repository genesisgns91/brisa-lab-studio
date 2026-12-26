// v1.78: exportação MP4 que sobrevive a recarregar ou fechar a página.
// O vídeo é desenhado em pedaços de ~1 min, cada um num arquivo próprio no disco
// privado do app (OPFS), e o som vai para outro arquivo. O que já ficou pronto é anotado
// no "trabalho" (job) salvo no IndexedDB. Se a página recarregar, o app abre de novo,
// pula os pedaços prontos e continua do próximo. No fim, os pedaços são juntados no MP4
// final SEM recodificar (só copia os pacotes), então a qualidade é a mesma da exportação normal.
import * as MB from '../../vendor/mediabunny.min.mjs';
import { analyze, frameAt } from './analysis.js';
import { drawScene } from './visuals.js';
import { pickVideoConfig, pickAudioCodec, parallelAudio, waitDequeue, yieldTask, qOf, detailText, containerFor, codecErr, guard, nextLayers, encodeCanvas, paceMeter } from './export.js';

const ROOT = 'brisa-jobs';
const UNIT_SEC = globalThis.__brisaUnitSec || 60; // tamanho de cada pedaço: no pior caso, recarregar perde ~1 min de desenho

async function jobDir(id, create = true) {
  const root = await navigator.storage.getDirectory();
  const jobs = await root.getDirectoryHandle(ROOT, { create });
  return jobs.getDirectoryHandle(id, { create });
}
/** O navegador tem o disco privado com escrita em fluxo? (Chrome/Edge/Firefox/Safari recentes) */
export function jobSupported() {
  return !!(navigator.storage?.getDirectory && globalThis.FileSystemFileHandle && 'createWritable' in FileSystemFileHandle.prototype && 'VideoEncoder' in globalThis && 'AudioEncoder' in globalThis);
}
/** Apaga os pedaços de um trabalho (ou de todos, menos o `keep`). */
export async function clearJobFiles(id, keep = null) {
  try {
    const root = await navigator.storage.getDirectory();
    const jobs = await root.getDirectoryHandle(ROOT, { create: false });
    if (id) { await jobs.removeEntry(id, { recursive: true }); return; }
    for await (const [k] of jobs.entries()) if (k !== keep) await jobs.removeEntry(k, { recursive: true }).catch(() => {});
  } catch { /* nada para apagar */ }
}
const toArr = (d) => (d ? Array.from(new Uint8Array(d.buffer ? d.buffer.slice(d.byteOffset, d.byteOffset + d.byteLength) : d)) : null);

/**
 * v2.3.1: "receita" do codificador (SPS/PPS…) no formato que vai dentro do próprio vídeo. Se a placa de vídeo
 * falhar no meio e o processador assumir, os pedaços têm receitas diferentes: cada quadro-chave leva a sua.
 */
function inlineSets(codec, desc) {
  const d = new Uint8Array(desc), out = []; let p, size;
  const take = (n) => { for (let i = 0; i < n; i++) { const len = (d[p] << 8) | d[p + 1]; p += 2; for (let b = size - 1; b >= 0; b--) out.push((len >>> (8 * b)) & 255); for (let j = 0; j < len; j++) out.push(d[p + j]); p += len; } };
  if (codec === 'avc') { size = (d[4] & 3) + 1; p = 6; take(d[5] & 31); take(d[p++]); } else {
    size = (d[21] & 3) + 1; p = 23; for (let a = d[22]; a > 0; a--) { p++; const n = (d[p] << 8) | d[p + 1]; p += 2; take(n); }
  }
  return new Uint8Array(out);
}
const withSets = (sets, pkt) => { const data = new Uint8Array(sets.length + pkt.data.length); data.set(sets); data.set(pkt.data, sets.length); return new MB.EncodedPacket(data, pkt.type, pkt.timestamp, pkt.duration); };

/**
 * Divide o desenho em pedaços. Pacotes repetidos (repetições, imagem em loop) são copiados na junção.
 * v1.84: be = { head: {kind, b, n, base}, tail: {kind, b, n, base}, need: {kind:b → [ranges]} } — abertura e
 * final do arquivo viram pedaços próprios ('ov'), e os pedaços normais são cortados exatamente onde eles começam.
 */
function planUnits(K, F, frameDur, loop, be = null) {
  const units = [];
  const split = (kind, b, count, dur, cuts = []) => {
    const S = Math.max(1, Math.round((globalThis.__brisaUnitSec || UNIT_SEC) / dur));
    const marks = [...new Set([0, ...cuts.filter((c) => c > 0 && c < count), count])].sort((x, y) => x - y);
    for (let m = 0; m < marks.length - 1; m++) {
      const a = marks[m], z = marks[m + 1];
      if (be?.skip?.(kind, b, a, z)) continue; // trecho que só existe com abertura/final: não desenha a versão limpa
      for (let i0 = a; i0 < z; i0 += S) units.push({ kind, b, i0, i1: Math.min(z, i0 + S) });
    }
  };
  const cutsFor = (kind, b) => (be ? be.cuts(kind, b) : []);
  if (loop) { split('loop', 0, loop.Fv, 1 / loop.fps, cutsFor('loop', 0)); if (loop.rem) split('rem', 0, loop.rem, 1 / loop.fps, cutsFor('rem', 0)); } else for (let b = 0; b < K; b++) split('blk', b, F, frameDur, cutsFor('blk', b));
  if (be) for (const ov of [be.head, be.tail]) if (ov && ov.i1 > ov.i0) {
    const dur = ov.kind === 'blk' ? frameDur : 1 / loop.fps;
    const S = Math.max(1, Math.round((globalThis.__brisaUnitSec || UNIT_SEC) / dur));
    for (let i0 = ov.i0; i0 < ov.i1; i0 += S) units.push({ kind: ov.kind, b: ov.b, i0, i1: Math.min(ov.i1, i0 + S), ov: ov.ov, base: ov.base });
  }
  return units;
}

/**
 * Mesmas opções do exportMp4, mais:
 *  job: objeto salvo pela página ({ id, done: [], audioDone, vcfg, desc, ... }); é alterado aqui
 *  saveJob(): grava o job (chamado a cada pedaço pronto)
 *  finalWritable(): abre o arquivo final só na hora de juntar (o "Salvar direto no disco" ou o temporário)
 */
export async function exportMp4Job(blocks, opts) {
  const { width: W, height: H, fps, repeats, scene, background, sr, onProgress = () => {}, signal, job, saveJob = async () => {} } = opts;
  const n = blocks[0].audio[0].length, L = n / sr, K = blocks.length;
  const F = Math.max(1, Math.round(L * fps)), frameDur = L / F;
  const check = () => { if (signal?.aborted) throw new DOMException('Cancelado', 'AbortError'); };
  // a configuração do codificador fica guardada: ao continuar, os pedaços novos saem iguais aos antigos
  if (!job.vcfg) {
    const v = await pickVideoConfig(W, H, fps, opts.quality, opts.bitrate, opts.codec, opts.hw);
    job.vcfg = { mbCodec: v.mbCodec, config: { ...v.config, avc: v.config.avc ? { ...v.config.avc } : undefined, hevc: v.config.hevc ? { ...v.config.hevc } : undefined } };
  } else if (!(await VideoEncoder.isConfigSupported(job.vcfg.config).catch(() => ({}))).supported) {
    job.sw = true; // a placa de vídeo não aceita mais (driver, energia): o processador termina
  }
  const vcfg = job.vcfg;
  for (const k of ['avc', 'hevc']) if (!vcfg.config[k]) delete vcfg.config[k];
  const acfg = await pickAudioCodec(qOf(opts.quality).a, opts.lossless);

  const VL = K === 1 && opts.visualLoop > 0 ? opts.visualLoop : 0;
  const Fv = VL ? Math.max(1, Math.round(VL * fps)) : 0, Lv = Fv / fps;
  const loopMode = VL > 0 && Lv < L - 1;
  const Ftot = Math.round(L * fps), full = loopMode ? Math.floor(Ftot / Fv) : 0, rem = loopMode ? Ftot - full * Fv : 0;
  // v1.84: abertura (começo do arquivo) e final (fim do arquivo), fora das repetições
  const BE = opts.bookends && (opts.bookends.intro > 0 || opts.bookends.outro > 0) ? opts.bookends : null;
  const totalT = repeats * K * L;
  let beCfg = null;
  if (BE) {
    // segmento do começo e do fim: bloco 0 / último bloco, ou 1ª cópia da imagem em loop / último trecho
    const headSeg = loopMode ? { kind: 'loop', b: 0, count: Fv, dt: 1 / fps } : { kind: 'blk', b: 0, count: F, dt: frameDur };
    const tailSeg = loopMode ? (rem > 0 ? { kind: 'rem', b: 0, count: rem, dt: 1 / fps } : { kind: 'loop', b: 0, count: Fv, dt: 1 / fps }) : { kind: 'blk', b: K - 1, count: F, dt: frameDur };
    const nI = Math.min(headSeg.count, Math.round((BE.intro || 0) / headSeg.dt));
    let nO = Math.min(tailSeg.count, Math.round((BE.outro || 0) / tailSeg.dt));
    const same = headSeg.kind === tailSeg.kind && headSeg.b === tailSeg.b && repeats === 1 && (loopMode ? full === 1 && rem === 0 : K === 1);
    if (same) nO = Math.min(nO, headSeg.count - nI);
    const tailBase = loopMode ? (repeats - 1) * L + (rem > 0 ? full * Lv : (full - 1) * Lv) : ((repeats - 1) * K + K - 1) * L;
    // um segmento é usado só uma vez (sem repetição nem cópia)? então não precisa da versão limpa do trecho
    const uses = (kind, b) => (kind === 'blk' ? repeats : kind === 'loop' ? repeats * full : repeats);
    beCfg = {
      head: nI ? { kind: headSeg.kind, b: headSeg.b, i0: 0, i1: nI, ov: 'head', base: 0 } : null,
      tail: nO ? { kind: tailSeg.kind, b: tailSeg.b, i0: tailSeg.count - nO, i1: tailSeg.count, ov: 'tail', base: tailBase } : null,
      cuts: (kind, b) => [kind === headSeg.kind && b === headSeg.b ? nI : 0, kind === tailSeg.kind && b === tailSeg.b && nO ? tailSeg.count - nO : 0],
      skip: (kind, b, a, z) => uses(kind, b) === 1 && ((nI && kind === headSeg.kind && b === headSeg.b && z <= nI) || (nO && kind === tailSeg.kind && b === tailSeg.b && a >= tailSeg.count - nO)),
    };
  }
  if (!job.units) job.units = planUnits(K, F, frameDur, loopMode ? { Fv, fps, rem } : null, beCfg);
  job.done ||= []; job.descs ||= {};
  let softDecode = false, retries = 0;
  const units = job.units;
  const dir = await jobDir(job.id);
  await saveJob();

  const t0 = performance.now();
  const drawTotal = units.reduce((a, u) => a + (u.i1 - u.i0), 0);
  let drawDone = units.reduce((a, u, k) => a + (job.done.includes(k) ? u.i1 - u.i0 : 0), 0);
  const drawStart = drawDone;
  let drawn = 0, tFrames = 0, mergeP = 0;
  let pa = null;
  // v1.79: onde o tempo de cada quadro vai (vídeo de fundo, desenho da cena, codificador)
  const prof = { bg: 0, draw: 0, enc: 0, n: 0, merge: 0, audioWait: 0 }, pace = paceMeter();
  const profOut = () => (prof.n ? { fundo: +(prof.bg / prof.n).toFixed(1), desenho: +(prof.draw / prof.n).toFixed(1), codificador: +(prof.enc / prof.n).toFixed(1), juntar: Math.round(prof.merge / 1000), esperaSom: Math.round(prof.audioWait / 1000), ...pace.out() } : null);
  let lastDet = 0;
  const report = (phase) => {
    const pd = drawDone / drawTotal;
    const pAud = job.audioDone ? 1 : pa ? pa.progress() : 0;
    const p = Math.min(0.999, pd * 0.82 + pAud * 0.08 + mergeP * 0.1);
    const el = (performance.now() - t0) / 1000, part = drawDone - drawStart;
    const now = performance.now();
    const detail = prof.n > 30 && now - lastDet > 2000 ? ((lastDet = now), detailText(profOut(), W, H, fps, vcfg.config)) : undefined;
    onProgress({ p, phase, eta: part > fps * 3 && mergeP === 0 ? (el / part) * (drawTotal - drawDone) + 5 : null, detail });
  };

  // ---- som: arquivo próprio, codificado em paralelo enquanto os quadros são desenhados
  let aOut = null, asrc = null, audioErr = null, aW = null;
  let aRun = null;
  const startAudio = async () => {
    audioErr = null; const me = (aRun = {}); // erros atrasados do som anterior não contam
    aW = await (await dir.getFileHandle('a.mp4', { create: true })).createWritable();
    aOut = new MB.Output({ format: containerFor(acfg, { fastStart: false }).format, target: new MB.StreamTarget(aW, { chunked: true }) });
    asrc = new MB.EncodedAudioPacketSource(acfg.codec);
    aOut.addAudioTrack(asrc);
    await aOut.start();
    pa = parallelAudio(MB, blocks, sr, acfg, K * repeats, opts.fadeIn || 0, opts.fadeOut || 0, (e) => { if (aRun === me) audioErr ||= e; });
  };
  if (!job.audioDone) await startAudio();
  const T = K * repeats * n;
  const audioCheck = () => { check(); if (audioErr) throw audioErr; };
  let aTries = 0;
  // v2.3.1: se o codificador de som cair (o navegador fecha os que ficam parados), o som recomeça; a imagem pronta fica
  const feedAudio = async (frac) => {
    if (!pa) return;
    try { await pa.addUntil(asrc, frac === Infinity ? Infinity : Math.min(T, Math.floor(T * frac)), audioCheck); } catch (e) {
      if (signal?.aborted || !audioErr || ++aTries > 3) throw e;
      console.warn('[exportação] o som recomeçou', e);
      pa.stop(); try { await aOut.cancel(); } catch {}
      await startAudio(); return feedAudio(frac);
    }
  };

  let canvas, ctx;
  const newCanvas = () => { canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H; ctx = canvas.getContext('2d', { alpha: false }); };
  newCanvas();
  const anCache = new Map();
  const anFor = (u) => {
    const key = u.kind === 'blk' ? 'b' + u.b : 'loop';
    if (!anCache.has(key)) {
      const nv = Math.min(n, Math.round(Lv * sr));
      const [la, ra] = blocks[u.b].audio;
      anCache.set(key, u.kind === 'blk' ? analyze(blocks[u.b].audio, sr, F / L) : analyze([la.subarray(0, nv), ra.subarray(0, nv)], sr, fps));
    }
    return anCache.get(key);
  };

  const encodeUnit = async (k) => {
    const u = units[k];
    const isBlk = u.kind === 'blk', Lu = isBlk ? L : Lv, dt = isBlk ? frameDur : 1 / fps;
    const times = []; for (let i = u.i0; i < u.i1; i++) times.push(i * dt);
    const t0u = u.i0 * dt;
    const label = u.kind === 'blk' ? (K > 1 ? `Desenhando quadros (bloco ${u.b + 1}/${K})…` : 'Desenhando quadros…') : u.kind === 'loop' ? `Desenhando a imagem (${Math.round(Lv)} s que se repetem)…` : 'Desenhando o final…';
    report(label); await yieldTask();
    const an = anFor(u);
    const w = await (await dir.getFileHandle(`v${k}.mp4`, { create: true })).createWritable();
    const out = new MB.Output({ format: new MB.Mp4OutputFormat({ fastStart: false }), target: new MB.StreamTarget(w, { chunked: true }) });
    const vsrc = new MB.EncodedVideoPacketSource(vcfg.mbCodec);
    out.addVideoTrack(vsrc, { frameRate: fps });
    await out.start();
    let pending = [], firstMeta = null, sent = false, encErr = null;
    const encoder = new VideoEncoder({ output: (chunk, meta) => { if (meta?.decoderConfig && !firstMeta) firstMeta = meta; pending.push(MB.EncodedPacket.fromEncodedChunk(chunk)); }, error: (e) => { encErr = codecErr('enc', e); } });
    let reader = null, ovr = null, nextBg = null;
    const flush = async () => {
      const list = pending; pending = [];
      for (const pkt of list) { await vsrc.add(pkt, sent ? undefined : firstMeta || undefined); sent = true; }
    };
    try {
      encoder.configure(job.sw ? { ...vcfg.config, hardwareAcceleration: 'prefer-software' } : vcfg.config);
      try {
        reader = await background.exportReader(MB, Lu, times, { w: W, h: H, soft: softDecode });
        ovr = opts.overlays ? await opts.overlays(MB, Lu, times, { w: W, h: H, soft: softDecode }) : null;
      } catch (e) { throw codecErr('dec', e); }
      nextBg = reader.next(0);
      for (let j = 0; j < times.length; j++) {
        check(); if (encErr) throw encErr;
        const t = times[j];
        let q0 = performance.now();
        const qf = q0, bgLayers = await nextLayers(nextBg, ovr, j);
        nextBg = j + 1 < times.length ? reader.next(j + 1) : null; nextBg?.catch(() => {});
        let q1 = performance.now(); prof.bg += q1 - q0;
        drawScene(ctx, W, H, t, Lu, frameAt(an, t), scene, bgLayers);
        if (u.ov && BE) BE.draw(ctx, W, H, (u.base || 0) + t, totalT);
        q0 = performance.now(); prof.draw += q0 - q1;
        encodeCanvas(encoder, canvas, { timestamp: Math.round((t - t0u) * 1e6), duration: Math.round(dt * 1e6) }, { keyFrame: j === 0 || j % Math.round(fps * 2) === 0 });
        while (encoder.encodeQueueSize > 6) await waitDequeue(encoder);
        if (pending.length > 30 && firstMeta) await flush();
        prof.enc += performance.now() - q0; prof.n++; pace.add(performance.now() - qf);
        drawDone++; drawn++;
        if (j % 10 === 0) { report(label); if (j % 30 === 0) await yieldTask(); }
      }
      await guard(encoder.flush(), 60000, 'enc'); if (encErr) throw encErr;
      await flush();
      encoder.close();
      await out.finalize();
    } catch (e) {
      try { encoder.state !== 'closed' && encoder.close(); } catch {}
      try { await out.cancel(); } catch {}
      throw encErr && !signal?.aborted ? encErr : e;
    } finally { if (nextBg) await guard(nextBg, 5000, 'dec').catch(() => {}); reader?.close(); ovr?.close(); }
    // a "receita" do codificador deste pedaço: a junção confere se todas são iguais
    job.descs[k] = toArr(firstMeta?.decoderConfig?.description);
    job.done.push(k);
    await saveJob();
  };

  let aborted = false;
  try {
    for (let k = 0; k < units.length; k++) {
      if (job.done.includes(k)) continue;
      check();
      // v2.3.1: uma falha da placa de vídeo não derruba mais a exportação: o pedaço é refeito (os prontos ficam).
      // 1ª vez: tenta igual; 2ª: lê os vídeos e codifica pelo processador; 3ª: mostra o erro.
      for (let a = 0; ; a++) {
        const was = [drawDone, drawn];
        try { await encodeUnit(k); break; } catch (e) {
          if (signal?.aborted || e?.name === 'AbortError' || !e?.part || a >= 2) throw e;
          console.warn(`[exportação] pedaço ${k + 1}/${units.length}: nova tentativa`, e);
          [drawDone, drawn] = was; retries++; newCanvas();
          if (a >= 1 || e.part === 'dec') softDecode = true;
          if (a >= 1 && e.part !== 'dec') {
            const sw = await VideoEncoder.isConfigSupported({ ...vcfg.config, hardwareAcceleration: 'prefer-software' }).catch(() => null);
            if (sw?.supported) job.sw = true;
          }
          report('A placa de vídeo falhou; refazendo este trecho…');
          await new Promise((r) => setTimeout(r, 1500)); // o driver leva um instante para voltar
        }
      }
      const a0 = performance.now();
      await feedAudio(drawDone / drawTotal);
      prof.audioWait += performance.now() - a0;
    }
    tFrames = performance.now() - t0;
    if (pa) {
      report('Terminando o som…');
      const a0 = performance.now();
      await feedAudio(Infinity);
      prof.audioWait += performance.now() - a0;
      await aOut.finalize(); aOut = null;
      job.audioDone = true; await saveJob();
    }
  } catch (e) {
    aborted = true;
    if (aOut) { try { await aOut.cancel(); } catch {} }
    pa?.stop();
    throw e;
  } finally { if (!aborted) pa?.stop(); }

  // receitas diferentes entre os pedaços? (trabalhos antigos guardavam uma só, em job.desc)
  const descOf = (k) => (k in job.descs ? job.descs[k] : job.desc ?? null);
  const used = units.map((_, k) => descOf(k)), mixed = used.some((d) => String(d) !== String(used[0]));
  if (mixed && (!/^(avc|hevc)$/.test(vcfg.mbCodec) || used.some((d) => !d))) throw new Error('o codificador de vídeo mudou no meio da exportação; comece de novo.');
  const sets = mixed ? used.map((d) => inlineSets(vcfg.mbCodec, d)) : null;

  // ---- junção: copia os pacotes dos pedaços para o MP4 final, intercalando o som
  report('Juntando o vídeo…');
  const m0 = performance.now();
  const writable = await opts.finalWritable();
  const useStream = !!writable;
  const target = useStream ? new MB.StreamTarget(writable, { chunked: true }) : new MB.BufferTarget();
  const cont = containerFor(acfg, { fastStart: useStream ? false : 'in-memory' });
  const output = new MB.Output({ format: cont.format, target });
  const vsrc = new MB.EncodedVideoPacketSource(vcfg.mbCodec);
  output.addVideoTrack(vsrc, { frameRate: fps });
  const fsrc = new MB.EncodedAudioPacketSource(acfg.codec);
  output.addAudioTrack(fsrc);
  output.setMetadataTags?.({ title: opts.title || 'Brisa Lab Studio', comment: 'Criado com Brisa Lab Studio — áudio e visual gerados por código' });
  const inputs = [];
  const open = async (name) => { const inp = new MB.Input({ source: new MB.BlobSource(await (await dir.getFileHandle(name)).getFile()), formats: MB.ALL_FORMATS }); inputs.push(inp); return inp; };
  try {
    await output.start();
    const aIn = await open('a.mp4');
    const aTrack = await aIn.getPrimaryAudioTrack();
    const aMeta = { decoderConfig: await aTrack.getDecoderConfig() };
    const aIt = new MB.EncodedPacketSink(aTrack).packets();
    let apk = (await aIt.next()).value, aSent = false;
    const pumpAudio = async (until) => {
      while (apk && apk.timestamp < until) { await fsrc.add(apk, aSent ? undefined : aMeta); aSent = true; apk = (await aIt.next()).value; }
    };
    // ordem dos pedaços no tempo final
    const seq = [];
    // v1.84: no 1º segmento do arquivo entra o pedaço com a abertura; no último, o pedaço com o final
    const hasOv = units.some((u) => u.ov);
    const pick = (kind, b, first, last) => {
      const out = [];
      units.forEach((u, k) => {
        if (u.kind !== kind || u.b !== b) return;
        if (!hasOv) { if (!u.ov) out.push([k, u]); return; }
        const headU = units.find((x) => x.ov === 'head' && x.kind === kind && x.b === b), tailU = units.find((x) => x.ov === 'tail' && x.kind === kind && x.b === b);
        const hEnd = first && headU ? Math.max(...units.filter((x) => x.ov === 'head').map((x) => x.i1)) : 0;
        const tStart = last && tailU ? Math.min(...units.filter((x) => x.ov === 'tail').map((x) => x.i0)) : Infinity;
        if (u.ov === 'head') { if (first) out.push([k, u]); return; }
        if (u.ov === 'tail') { if (last) out.push([k, u]); return; }
        if (u.i0 < hEnd || u.i0 >= tStart) return;
        out.push([k, u]);
      });
      return out.sort((x, y) => x[1].i0 - y[1].i0);
    };
    for (let rep = 0; rep < repeats; rep++) {
      const lastRep = rep === repeats - 1;
      if (loopMode) {
        for (let c = 0; c < full; c++) for (const [k, u] of pick('loop', 0, rep === 0 && c === 0, lastRep && rem === 0 && c === full - 1)) seq.push({ k, off: rep * L + c * Lv + u.i0 / fps });
        for (const [k, u] of pick('rem', 0, false, lastRep)) seq.push({ k, off: rep * L + full * Lv + u.i0 / fps });
      } else for (let b = 0; b < K; b++) for (const [k, u] of pick('blk', b, rep === 0 && b === 0, lastRep && b === K - 1)) seq.push({ k, off: (rep * K + b) * L + u.i0 * frameDur });
    }
    const totalT = repeats * K * L;
    let vMeta = null, vSent = false, s = 0;
    const cache = new Map(); // pedaços curtos usados várias vezes (imagem em loop) ficam na memória
    for (const { k, off } of seq) {
      check();
      let pk = cache.get(k);
      if (!pk) {
        const inp = await open(`v${k}.mp4`);
        const tr = await inp.getPrimaryVideoTrack();
        if (!vMeta) vMeta = { decoderConfig: await tr.getDecoderConfig() };
        pk = new MB.EncodedPacketSink(tr).packets();
        if (loopMode && units[k].kind === 'loop' && full > 1) {
          const arr = []; for await (const p of pk) arr.push(p);
          inp.dispose?.(); cache.set(k, arr); pk = arr;
        }
      }
      for await (const p of pk) {
        const ts = p.timestamp + off;
        await vsrc.add((sets && p.type === 'key' ? withSets(sets[k], p) : p).clone({ timestamp: ts }), vSent ? undefined : vMeta); vSent = true;
        await pumpAudio(ts + 0.5);
      }
      mergeP = Math.min(1, (off + 1) / totalT);
      if (++s % 3 === 0) { report('Juntando o vídeo…'); await yieldTask(); }
    }
    await pumpAudio(Infinity);
    report('Finalizando o arquivo…');
    await output.finalize();
  } catch (e) {
    try { await output.cancel(); } catch {}
    try { await writable?.abort?.(); } catch {}
    throw e;
  } finally { for (const i of inputs) i.dispose?.(); }
  prof.merge = performance.now() - m0;
  onProgress({ p: 1, phase: 'Pronto!' });
  await clearJobFiles(job.id);
  return {
    blob: useStream ? null : new Blob([target.buffer], { type: cont.mime }), ext: cont.ext,
    codec: vcfg.config.codec, audio: acfg.codec, duration: repeats * K * L,
    stats: { secs: (performance.now() - t0) / 1000, frames: drawn, resumed: drawStart > 0, visualLoop: loopMode ? Lv : 0, msPerFrame: drawn ? tFrames / drawn : 0, vbitrate: vcfg.config.bitrate, abitrate: acfg.bitrate, hw: vcfg.config.hardwareAcceleration, job: true, retries, fallback: !!job.sw, parts: profOut() },
  };
}
