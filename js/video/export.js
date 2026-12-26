// Exportação MP4 (WebCodecs + Mediabunny).
// Estratégia: o bloco de loop (L segundos, ou K variações) é desenhado e
// codificado UMA vez; depois os pacotes de vídeo já codificados são repetidos
// com novos tempos. Isso permite vídeos de 1–10 h rapidamente, com o loop
// perfeito (cada bloco começa num quadro-chave).
import * as MB from '../../vendor/mediabunny.min.mjs';
import { analyze, frameAt } from './analysis.js';
import { drawScene } from './visuals.js';

import { FORMATS } from './formats.js';
export { FORMATS };

// Tamanho do arquivo. "Máxima" segue as recomendações do YouTube para upload (SDR).
// Nos testes (v1.45), cenas de loop calmas ficaram iguais a olho com 1/2 e 1/4 disso:
// o que mais gasta é o granulado (ruído novo a cada quadro), que o próprio YouTube
// alisa ao recodificar. O codificador usa taxa variável: cenas simples gastam menos.
// v1.73: o som sai sempre na melhor taxa que o aparelho aceitar (320k; no Windows o AAC vai até 192k),
// em qualquer opção. A qualidade escolhida só muda o tamanho da imagem: o áudio é ~3 MB a mais em 3 min.
export const QUALITY = {
  equilibrada: { k: 0.5, a: 320000, t: 'Equilibrada (recomendado)' },
  leve: { k: 0.28, a: 320000, t: 'Leve (arquivo pequeno)' },
  maxima: { k: 1, a: 320000, t: 'Máxima (arquivo grande)' },
};
export const qOf = (q) => QUALITY[q] || QUALITY.equilibrada;
export function bitrateFor(w, h, fps, q) {
  const px = w * h;
  const base = px <= 409920 ? 3.5e6 : px <= 921600 ? 6.5e6 : px <= 2073600 ? 10e6 : px <= 3686400 ? 18e6 : 42e6;
  return Math.round(base * (fps > 30 ? 1.5 : 1) * qOf(q).k);
}
/** Tamanho máximo esperado em MB (vídeo + áudio). */
export function estimateMB(w, h, fps, sec, q, lossless = false) {
  const a = lossless ? PCM_BPS : Math.min(qOf(q).a, 192000); // a maioria dos aparelhos usa até 192k no AAC
  return ((bitrateFor(w, h, fps, q) + a) * sec) / 8 / 1048576;
}

function avcCodecs(w, h, fps) {
  const px = w * h;
  if (px <= 2073600 && fps <= 30) return ['avc1.640028', 'avc1.4d0028', 'avc1.42e028'];
  if (px <= 2228224) return ['avc1.64002a', 'avc1.4d002a', 'avc1.640032'];
  return fps > 30 ? ['avc1.640034', 'avc1.640033'] : ['avc1.640033', 'avc1.640034'];
}

// v1.77: codec escolhido pela pessoa. H.264 abre em tudo; HEVC e AV1 dão o mesmo visual com arquivo menor,
// mas nem todo aparelho grava (aí cai para o H.264 sozinho). O YouTube aceita os três dentro do MP4.
export const CODECS = { avc: 'H.264 (abre em qualquer lugar)', hevc: 'H.265 / HEVC (arquivo ~40% menor)', av1: 'AV1 (arquivo ~50% menor, mais lento)' };
const hevcCodecs = (w, h, fps) => (w * h > 2228224 ? ['hvc1.1.6.L153.B0', 'hvc1.1.6.L156.B0'] : fps > 30 ? ['hvc1.1.6.L123.B0', 'hvc1.1.6.L150.B0'] : ['hvc1.1.6.L120.B0', 'hvc1.1.6.L123.B0']);
// v1.85: "placa de vídeo" ou "processador" escolhido pela pessoa depois do teste de velocidade (hwMode)
export async function pickVideoConfig(w, h, fps, q, bitrateOverride, prefer = 'avc', hwMode = null) {
  const bitrate = bitrateOverride || bitrateFor(w, h, fps, q);
  const av1 = { mb: 'av1', codec: w * h > 2228224 ? 'av01.0.12M.08' : 'av01.0.08M.08' };
  const hevc = hevcCodecs(w, h, fps).map((codec) => ({ mb: 'hevc', codec, hevc: { format: 'hevc' } }));
  const tries = [
    ...(prefer === 'hevc' ? hevc : prefer === 'av1' ? [av1] : []),
    ...avcCodecs(w, h, fps).map((codec) => ({ mb: 'avc', codec, avc: { format: 'avc' } })),
    { mb: 'vp9', codec: w * h > 2228224 ? 'vp09.00.51.08' : 'vp09.00.41.08' },
    av1,
  ];
  if (!('VideoEncoder' in globalThis)) throw new Error('Este navegador não tem WebCodecs. Use Chrome, Edge ou Safari recentes.');
  for (const tr of tries) {
    for (const hw of hwMode ? [hwMode] : ['prefer-hardware', 'no-preference', 'prefer-software']) {
      // HEVC/AV1 chegam na mesma qualidade com menos bits (se a pessoa não fixou a taxa)
      const k = bitrateOverride ? 1 : tr.mb === 'hevc' ? 0.6 : tr.mb === 'av1' && prefer === 'av1' ? 0.5 : 1;
      const config = { codec: tr.codec, width: w, height: h, bitrate: Math.round(bitrate * k), framerate: fps, bitrateMode: 'variable', latencyMode: 'quality', hardwareAcceleration: hw };
      if (tr.avc) config.avc = tr.avc;
      if (tr.hevc) config.hevc = tr.hevc;
      try {
        const sup = await VideoEncoder.isConfigSupported(config);
        if (sup.supported) return { mbCodec: tr.mb, config };
      } catch { /* tenta o próximo */ }
    }
  }
  if (hwMode) return pickVideoConfig(w, h, fps, q, bitrateOverride, prefer); // o modo pedido não existe aqui: automático
  throw new Error(`Este aparelho não consegue codificar vídeo ${w}×${h}. Tente uma resolução menor.`);
}

// v1.85: som sem perda dentro do vídeo. PCM 24 bits (o mesmo do WAV) num arquivo .mov, formato que o
// YouTube aceita. Não passa por codificador nenhum: é o som masterizado exatamente como saiu do app.
export const PCM_BPS = 48000 * 2 * 24;
export const PCM_CODEC = 'pcm-s24';
/** Formato do arquivo: MP4 normal, ou MOV quando o som vai sem perda (PCM). */
export function containerFor(acfg, opts = {}) {
  const pcm = acfg.codec.startsWith('pcm');
  return { pcm, ext: pcm ? 'mov' : 'mp4', mime: pcm ? 'video/quicktime' : 'video/mp4', format: pcm ? new MB.MovOutputFormat(opts) : new MB.Mp4OutputFormat(opts) };
}

export async function pickAudioCodec(target = 320000, lossless = false) {
  if (lossless) return { codec: PCM_CODEC, bitrate: PCM_BPS };
  // o AAC do Windows só aceita 96/128/160/192 kbps: tenta do alvo para baixo
  const aac = [320000, 256000, 192000, 160000, 128000].filter((b) => b <= target);
  const list = [...aac.map((b) => ['aac', b]), ['aac', 192000], ['opus', Math.min(target, 256000)], ['opus', 128000]];
  for (const [codec, bitrate] of list) {
    try { if (await MB.canEncodeAudio(codec, { numberOfChannels: 2, sampleRate: 48000, bitrate })) return { codec, bitrate }; } catch {}
  }
  throw new Error('Este navegador não consegue codificar áudio AAC/Opus.');
}

// Espera sem usar setTimeout: com a janela em segundo plano o navegador atrasa os
// timers para 1×/s (ou 1×/min), o que deixava a exportação parada. Mensagens e
// eventos do codificador não sofrem esse freio.
const chan = new MessageChannel(); const waiters = [];
chan.port1.onmessage = () => waiters.shift()?.();
export const yieldTask = () => new Promise((r) => { waiters.push(r); chan.port2.postMessage(0); });
export function waitDequeue(enc) {
  return guard(new Promise((r) => {
    let done = false; const fin = () => { if (!done) { done = true; enc.removeEventListener?.('dequeue', fin); r(); } };
    if ('ondequeue' in enc) enc.addEventListener('dequeue', fin); else yieldTask().then(fin);
    // segurança: se o evento não vier, tenta de novo logo
    yieldTask().then(() => { if (enc.encodeQueueSize <= 2) fin(); });
  }), 30000, 'enc');
}
// v2.3.1: falhas da placa de vídeo. part: 'enc' (codificador) | 'dec' (leitura de um vídeo) | 'gpu' (desenho)
const PART = { enc: 'o codificador de vídeo falhou', dec: 'não deu para ler um dos vídeos da cena', gpu: 'a placa de vídeo falhou ao desenhar' };
export function codecErr(part, e) {
  if (e?.part) return e;
  return Object.assign(new Error(`${PART[part]} (${e?.name && e.name !== 'Error' ? e.name + ': ' : ''}${e?.message || e})`), { name: 'CodecError', part, cause: e });
}
/** Espera com limite: um codificador travado parava a exportação para sempre, sem erro nenhum. */
export function guard(p, ms, part) {
  let tm; const lim = new Promise((_, no) => { tm = setTimeout(() => no(codecErr(part, new Error(`sem resposta há ${Math.round(ms / 1000)} s`))), ms); });
  return Promise.race([p, lim]).finally(() => clearTimeout(tm));
}
/** Próximo quadro do vídeo de fundo e dos vídeos por cima, com erro explicado. */
export async function nextLayers(bg, ovr, i) {
  try { const l = await guard(bg, 90000, 'dec'); if (ovr) await guard(ovr.next(i), 90000, 'dec'); return l; } catch (e) { throw codecErr('dec', e); }
}
/** Fotografa a tela e manda para o codificador. */
export function encodeCanvas(enc, canvas, init, opt) {
  let f; try { f = new VideoFrame(canvas, init); } catch (e) { throw codecErr('gpu', e); }
  try { enc.encode(f, opt); } catch (e) { throw codecErr('enc', e); } finally { f.close(); }
}
/** Tempo por quadro com a janela à vista e escondida (o Windows e o Chrome freiam janelas escondidas). */
export function paceMeter() {
  const v = { n: 0, ms: 0 }, z = { n: 0, ms: 0 };
  const avg = (o) => (o.n > 60 ? +(o.ms / o.n).toFixed(1) : null);
  return { add(ms) { const o = document.hidden ? z : v; o.n++; o.ms += ms; }, out: () => ({ aVista: avg(v), escondida: avg(z), pEscondida: +(z.n / Math.max(1, z.n + v.n)).toFixed(2) }) };
}

/**
 * Áudio em paralelo: a duração total é dividida em trechos e cada trecho vai para um
 * codificador próprio (vários núcleos ao mesmo tempo), enquanto os quadros do vídeo são
 * desenhados. Cada trecho começa um pouco antes e termina um pouco depois do seu pedaço
 * (sobra descartada), então os pacotes se encaixam sem emenda audível. Os pacotes
 * recebem tempos exatos pela contagem de amostras.
 */
export function parallelAudio(MBx, blocks, sr, acfg, totalBlocks, fadeIn, fadeOut, onErr) {
  const K = blocks.length, n = blocks[0].audio[0].length, T = totalBlocks * n;
  const GRID = 15360; // múltiplo de 1024 (AAC) e 960 (Opus)
  const PAD = GRID;
  const MAXBUF = 40e6; // bytes de áudio já codificado guardados por trecho
  const cores = navigator.hardwareConcurrency || 4;
  const want = T < sr * 120 ? 1 : Math.max(1, Math.min(4, Math.floor(cores / 2)));
  const seg = Math.ceil(T / want / GRID) * GRID;
  const fi = Math.round(fadeIn * sr), fo = Math.round(fadeOut * sr);
  const fill = (start, len) => {
    const L = new Float32Array(len * 2);
    for (let o = 0; o < len;) {
      const abs = start + o;
      if (abs >= T || abs < 0) { o++; continue; } // silêncio fora do vídeo
      const bi = Math.floor(abs / n), off = abs - bi * n;
      const [l, r] = blocks[bi % K].audio;
      const k = Math.min(len - o, n - off, T - abs);
      L.set(l.subarray(off, off + k), o); L.set(r.subarray(off, off + k), len + o);
      o += k;
    }
    if ((fi && start < fi) || (fo && start + len > T - fo)) {
      for (let i = 0; i < len; i++) {
        const abs = start + i; let g = 1;
        if (abs < fi) g *= Math.sin((Math.max(0, abs) / fi) * Math.PI / 2) ** 2;
        if (abs > T - fo) g *= Math.sin(Math.max(0, (T - abs) / fo) * Math.PI / 2) ** 2;
        if (g !== 1) { L[i] *= g; L[len + i] *= g; }
      }
    }
    return L;
  };
  const codec = acfg.codec === 'aac' ? 'mp4a.40.2' : acfg.codec;
  const segs = [];
  for (let A = 0; A < T; A += seg) {
    const B = Math.min(T, A + seg);
    segs.push({ A, B, pk: [], done: false, wake: null, meta: null, bytes: 0, drain: null });
  }
  let stopped = false;
  // v1.85: PCM (sem perda) não usa codificador: as amostras viram pacotes de 24 bits direto
  const runPcm = async (sg) => {
    sg.meta = { decoderConfig: { codec: PCM_CODEC, sampleRate: sr, numberOfChannels: 2 } };
    const STEP = 9600; // 0,2 s por pacote
    for (let p = sg.A; p < sg.B && !stopped; p += STEP) {
      const len = Math.min(STEP, sg.B - p);
      const data = pcm24(fill(p, len), len);
      sg.pk.push({ data, type: 'key', s: p, d: len }); sg.bytes += data.byteLength;
      sg.wake?.(); sg.wake = null;
      if ((p - sg.A) % (STEP * 10) === 0) await yieldTask();
      while (sg.bytes > MAXBUF && !stopped) await new Promise((r) => { sg.drain = r; });
    }
    sg.done = true; sg.wake?.(); sg.wake = null;
  };
  const run = async (sg, j) => {
    if (acfg.codec.startsWith('pcm')) return runPcm(sg);
    const first = j === 0, last = j === segs.length - 1;
    const from = first ? 0 : sg.A - PAD, to = last ? T : sg.B + PAD;
    let k = 0, frame = 0;
    const enc = new AudioEncoder({
      output: (chunk, meta) => {
        if (meta?.decoderConfig && !sg.meta) sg.meta = meta;
        if (!frame) frame = Math.max(1, Math.round((chunk.duration || 0) * sr / 1e6)) || (acfg.codec === 'opus' ? 960 : 1024);
        const s = from + k * frame; k++;
        if (s < sg.A - frame / 2 || (!last && s >= sg.B - frame / 2)) return;
        const data = new Uint8Array(chunk.byteLength); chunk.copyTo(data);
        sg.pk.push({ data, type: chunk.type, s, d: frame }); sg.bytes += data.byteLength;
        sg.wake?.(); sg.wake = null;
      },
      error: (e) => { onErr(e); sg.wake?.(); sg.wake = null; },
    });
    enc.configure({ codec, sampleRate: sr, numberOfChannels: 2, bitrate: acfg.bitrate });
    const CH = sr * 2;
    for (let p = from; p < to && !stopped; p += CH) {
      const len = Math.min(CH, to - p);
      enc.encode(new AudioData({ format: 'f32-planar', sampleRate: sr, numberOfFrames: len, numberOfChannels: 2, timestamp: Math.round(((p - from) / sr) * 1e6), data: fill(p, len) }));
      while (enc.encodeQueueSize > 3 && !stopped) await waitDequeue(enc);
      // não deixa os trechos adiantados ocuparem memória demais (vídeos de muitas horas)
      while (sg.bytes > MAXBUF && !stopped) await new Promise((r) => { sg.drain = r; });
    }
    if (!stopped) await enc.flush();
    try { enc.close(); } catch {}
    sg.done = true; sg.wake?.(); sg.wake = null;
  };
  // começa os codificadores aos poucos (o primeiro logo; os outros em seguida)
  const all = segs.map((sg, j) => run(sg, j).catch((e) => { sg.done = true; sg.wake?.(); onErr(e); }));
  let si = 0, pi = 0, sentMeta = false;
  return {
    segments: segs.length,
    progress: () => segs.reduce((a, sg) => a + (sg.done ? sg.B - sg.A : Math.min(sg.B - sg.A, sg.pk.length ? sg.pk[sg.pk.length - 1].s - sg.A : 0)), 0) / T,
    /** Envia ao arquivo os pacotes de áudio até a amostra X (espera se ainda não chegaram). */
    async addUntil(asrc, X, check) {
      while (si < segs.length) {
        const sg = segs[si];
        while (pi < sg.pk.length) {
          const q = sg.pk[pi];
          if (q.s >= X) return;
          const pkt = new MBx.EncodedPacket(q.data, q.type, q.s / sr, q.d / sr);
          const meta = !sentMeta ? (segs[0].meta || sg.meta || undefined) : undefined;
          sentMeta = true;
          await asrc.add(pkt, meta);
          sg.pk[pi++] = null; sg.bytes -= q.data.byteLength;
          if (sg.drain && sg.bytes < MAXBUF / 2) { sg.drain(); sg.drain = null; }
        }
        if (sg.done) { sg.pk = []; si++; pi = 0; continue; }
        check();
        await new Promise((r) => { sg.wake = r; });
      }
    },
    stop() { stopped = true; segs.forEach((sg) => { sg.wake?.(); sg.drain?.(); }); return Promise.allSettled(all); },
  };
}

/** Planar float (L depois R) → PCM 24 bits intercalado (little-endian), com limite em ±1. */
function pcm24(f, len) {
  const out = new Uint8Array(len * 6);
  for (let i = 0, o = 0; i < len; i++) {
    for (let c = 0; c < 2; c++, o += 3) {
      let v = f[c * len + i]; v = v > 1 ? 1 : v < -1 ? -1 : v;
      const x = Math.round(v * 8388607);
      out[o] = x & 255; out[o + 1] = (x >> 8) & 255; out[o + 2] = (x >> 16) & 255;
    }
  }
  return out;
}

/** v1.79: texto curto com o custo de cada quadro, para achar o que deixa a exportação lenta. */
export function detailText(pt, W, H, fps, cfg) {
  if (!pt) return '';
  const tot = pt.fundo + pt.desenho + pt.codificador, ideal = 1000 / tot;
  const big = [['desenho da cena (camadas e efeitos)', pt.desenho], ['leitura do vídeo de fundo', pt.fundo], ['codificador de vídeo', pt.codificador]].sort((a, b) => b[1] - a[1])[0];
  const enc = cfg?.hardwareAcceleration === 'prefer-hardware' ? 'placa de vídeo' : cfg?.hardwareAcceleration === 'prefer-software' ? 'processador' : 'automático';
  return `${W}×${H} · ${tot.toFixed(0)} ms por quadro (~${ideal.toFixed(0)} quadros/s, o vídeo tem ${fps}/s) · desenho ${pt.desenho} ms, fundo ${pt.fundo} ms, codificador ${pt.codificador} ms (${enc}) · mais lento: ${big[0]}` + (pt.escondida && pt.aVista && pt.escondida > pt.aVista * 1.5 ? ` · com a janela escondida cada quadro leva ${pt.escondida} ms, à vista ${pt.aVista} ms: deixe a janela do app aberta na tela` : '');
}

/**
 * blocks: [{ audio: [l, r] }] (todos com o mesmo tamanho)
 * opts: { width, height, fps, repeats, scene, background, sr, fadeIn, fadeOut, onProgress, signal, writable }
 */
export async function exportMp4(blocks, opts) {
  const { width: W, height: H, fps, repeats, scene, background, sr, onProgress = () => {}, signal } = opts;
  const n = blocks[0].audio[0].length;
  const L = n / sr;
  const F = Math.max(1, Math.round(L * fps));
  const frameDur = L / F; // duração exata por quadro (o vídeo fecha com o áudio)
  const vcfg = await pickVideoConfig(W, H, fps, opts.quality, opts.bitrate, opts.codec, opts.hw);
  const acfg = await pickAudioCodec(qOf(opts.quality).a, opts.lossless);
  let audioErrRef = () => null;
  const check = () => { if (signal?.aborted) throw new DOMException('Cancelado', 'AbortError'); const ae = audioErrRef(); if (ae) throw ae; };

  const useStream = !!opts.writable;
  const target = useStream ? new MB.StreamTarget(opts.writable, { chunked: true }) : new MB.BufferTarget();
  const cont = containerFor(acfg, { fastStart: useStream ? false : 'in-memory' });
  const output = new MB.Output({ format: cont.format, target });
  const vsrc = new MB.EncodedVideoPacketSource(vcfg.mbCodec);
  output.addVideoTrack(vsrc, { frameRate: fps });
  // áudio: codificadores em paralelo (rápido) ou, se o navegador não tiver AudioEncoder, o jeito antigo
  const fastAudio = (acfg.codec.startsWith('pcm') || 'AudioEncoder' in globalThis) && opts.parallelAudio !== false;
  const asrc = fastAudio ? new MB.EncodedAudioPacketSource(acfg.codec) : new MB.AudioBufferSource({ codec: acfg.codec, bitrate: acfg.bitrate });
  output.addAudioTrack(asrc);
  output.setMetadataTags?.({ title: opts.title || 'Brisa Lab Studio', comment: 'Criado com Brisa Lab Studio — áudio e visual gerados por código' });
  await output.start();
  let audioErr = null;
  const K0 = blocks.length;
  const pa = fastAudio ? parallelAudio(MB, blocks, sr, acfg, K0 * repeats, opts.fadeIn || 0, opts.fadeOut || 0, (e) => { audioErr ||= e; }) : null;
  // mantém a tela do celular acesa durante a exportação (sem isso o aparelho dorme e a exportação para)
  let wake = null;
  try { wake = await navigator.wakeLock?.request('screen'); } catch {}

  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d', { alpha: false });

  const K = blocks.length;
  const totalBlocks = K * repeats;
  // guarda os pacotes para repetir sem redesenhar, se couber na memória (~700 MB)
  const keep = repeats > 1 && (vcfg.config.bitrate / 8) * K * L < 700e6;
  const stored = blocks.map(() => []);
  let firstMeta = null, sentMeta = false;
  let pending = [];
  let encErr = null;
  let curBlock = 0, curMode = { send: true, store: true };
  // v1.84: abertura e final (opts.bookends) ficam só no começo e no fim do ARQUIVO, não a cada repetição.
  // Os quadros com abertura/final são desenhados à parte; os blocos guardados para repetir ficam limpos.
  const BE = opts.bookends && (opts.bookends.intro > 0 || opts.bookends.outro > 0) ? opts.bookends : null;
  const totalT = totalBlocks * L;
  const Fi = BE ? Math.min(F, Math.round((BE.intro || 0) / frameDur)) : 0;
  let Fo = BE ? Math.min(F, Math.round((BE.outro || 0) / frameDur)) : 0;
  if (totalBlocks === 1) Fo = Math.min(Fo, F - Fi);
  const markedAt = (b, rep, i) => !!BE && ((rep === 0 && b === 0 && i < Fi) || (rep === repeats - 1 && b === K - 1 && i >= F - Fo));
  const encoder = new VideoEncoder({
    output: (chunk, meta) => {
      const pkt = MB.EncodedPacket.fromEncodedChunk(chunk);
      if (meta?.decoderConfig && !firstMeta) firstMeta = meta;
      pending.push({ pkt, block: curBlock, ...curMode });
    },
    error: (e) => { encErr = codecErr('enc', e); },
  });
  encoder.configure(vcfg.config);

  // áudio do bloco em pedaços de 10 s (com fades no início/fim do vídeo inteiro)
  audioErrRef = () => audioErr;
  const addAudio = async (b, rep) => {
    if (pa) { await pa.addUntil(asrc, (rep * K + b + 1) * n, check); return; }
    const [l, r] = blocks[b].audio;
    const idx = rep * K + b;
    const fi = Math.round((opts.fadeIn || 0) * sr), fo = Math.round((opts.fadeOut || 0) * sr);
    const total = totalBlocks * n;
    const CH = sr * 10;
    for (let s0 = 0; s0 < n; s0 += CH) {
      const len = Math.min(CH, n - s0);
      const L2 = l.slice(s0, s0 + len), R2 = r.slice(s0, s0 + len);
      const absStart = idx * n + s0;
      if ((fi && absStart < fi) || (fo && absStart + len > total - fo)) {
        for (let i = 0; i < len; i++) {
          const abs = absStart + i; let g = 1;
          if (abs < fi) g *= Math.sin((abs / fi) * Math.PI / 2) ** 2;
          if (abs > total - fo) g *= Math.sin(Math.max(0, (total - abs) / fo) * Math.PI / 2) ** 2;
          L2[i] *= g; R2[i] *= g;
        }
      }
      const ab = new AudioBuffer({ length: len, numberOfChannels: 2, sampleRate: sr });
      ab.copyToChannel(L2, 0); ab.copyToChannel(R2, 1);
      await asrc.add(ab);
    }
  };

  const flushPending = async (offsetSec) => {
    const list = pending; pending = [];
    for (const { pkt, block, send, store, dirtyFrom, dirtyTo } of list) {
      // pacotes de quadros com abertura/final não vão para as repetições
      const local = pkt.timestamp - block * L;
      const dirty = dirtyTo > dirtyFrom && local >= dirtyFrom - 1e-6 && local < dirtyTo - 1e-6;
      if (keep && store && !dirty) (store === 'head' ? headStore : stored[block]).push(pkt);
      if (!send) continue;
      const out = offsetSec ? pkt.clone({ timestamp: pkt.timestamp + offsetSec }) : pkt;
      const meta = !sentMeta ? firstMeta : undefined;
      sentMeta = true;
      await vsrc.add(out, meta);
    }
  };

  const headStore = [];
  const VL = K === 1 && opts.visualLoop > 0 ? opts.visualLoop : 0;
  const Fv = VL ? Math.max(1, Math.round(VL * fps)) : 0, Lv = Fv / fps;
  // com abertura/final, a "imagem em loop" fica para a exportação em pedaços (export-job.js)
  const loopMode = !BE && VL > 0 && Lv < L - 1 && (vcfg.config.bitrate / 8) * Lv < 600e6;
  const t0 = performance.now();
  let drawn = 0, tFrames = 0;
  const prof = { bg: 0, draw: 0, enc: 0, n: 0 }, pace = paceMeter();
  const profOut = () => (prof.n ? { fundo: +(prof.bg / prof.n).toFixed(1), desenho: +(prof.draw / prof.n).toFixed(1), codificador: +(prof.enc / prof.n).toFixed(1), ...pace.out() } : null);
  let lastDet = 0;
  const totalWork = loopMode ? Fv + (Math.round(L * fps) % Fv) + 0.02 * Math.round(L * fps) * repeats : K * F + (totalBlocks - K) * (keep ? 0.02 : 1) * F;
  let work = 0;
  const report = (phase) => {
    const pv = Math.min(1, work / totalWork);
    const p = Math.min(0.999, pa ? pv * 0.8 + pa.progress() * 0.2 : pv);
    const el = (performance.now() - t0) / 1000;
    const now = performance.now();
    const detail = prof.n > 30 && now - lastDet > 2000 ? ((lastDet = now), detailText(profOut(), W, H, fps, vcfg.config)) : undefined;
    onProgress({ p, phase, eta: p > 0.02 ? el / p - el : null, detail });
  };

  // v1.77: "imagem em loop" para linhas do tempo longas. O som segue inteiro, mas a imagem é desenhada
  // só por VL segundos (fechando o loop, como no modo de loop dos Sons) e os pacotes já codificados
  // são repetidos. Um vídeo de 1 h com imagem de 1 min desenha 1.800 quadros em vez de 108.000.
  const runVisualLoop = async () => {
    const Ftot = Math.max(1, Math.round(L * fps)), nv = Math.min(n, Math.round(Lv * sr));
    const [la, ra] = blocks[0].audio;
    report('Analisando o som do trecho da imagem…'); await yieldTask();
    const an = analyze([la.subarray(0, nv), ra.subarray(0, nv)], sr, fps);
    const drawRange = async (count, label) => {
      const times = Array.from({ length: count }, (_, i) => i / fps);
      const reader = await background.exportReader(MB, Lv, times, { w: W, h: H, soft: opts.softDecode });
      const ovr = opts.overlays ? await opts.overlays(MB, Lv, times, { w: W, h: H, soft: opts.softDecode }) : null;
      const store = [];
      let nextBg = reader.next(0);
      try {
        for (let i = 0; i < count; i++) {
          check(); if (encErr) throw encErr;
          const t = times[i];
          const bgLayers = await nextLayers(nextBg, ovr, i);
          nextBg = i + 1 < count ? reader.next(i + 1) : null; nextBg?.catch(() => {});
          drawScene(ctx, W, H, t, Lv, frameAt(an, t), scene, bgLayers);
          encodeCanvas(encoder, canvas, { timestamp: Math.round(t * 1e6), duration: Math.round(1e6 / fps) }, { keyFrame: i === 0 || i % Math.round(fps * 2) === 0 });
          while (encoder.encodeQueueSize > 6) await waitDequeue(encoder);
          if (pending.length) { for (const q of pending) store.push(q.pkt); pending = []; }
          work++; drawn++;
          if (i % 10 === 0) { report(label); if (i % 30 === 0) await yieldTask(); }
        }
      } finally { await nextBg?.catch(() => {}); reader.close(); ovr?.close(); }
      await guard(encoder.flush(), 60000, 'enc').catch((e) => { throw encErr || codecErr('enc', e); }); if (encErr) throw encErr;
      for (const q of pending) store.push(q.pkt); pending = [];
      return store;
    };
    const addCopy = async (store, off) => {
      for (const pkt of store) { const meta = !sentMeta ? firstMeta : undefined; sentMeta = true; await vsrc.add(pkt.clone({ timestamp: pkt.timestamp + off }), meta); }
    };
    const full = Math.floor(Ftot / Fv), rem = Ftot - full * Fv;
    let loopPk = null, remPk = null;
    for (let rep = 0; rep < repeats; rep++) {
      const base = rep * L;
      for (let c = 0; c < full; c++) {
        check();
        if (!loopPk) { loopPk = await drawRange(Fv, `Desenhando a imagem (${Math.round(Lv)} s que se repetem)…`); tFrames = performance.now() - t0; }
        await addCopy(loopPk, base + c * Lv);
        if (pa) await pa.addUntil(asrc, Math.round((base + (c + 1) * Lv) * sr), check);
        work += 0.02 * Fv; report(`Montando o vídeo (${Math.round(((rep * Ftot + (c + 1) * Fv) / (repeats * Ftot)) * 100)}%)…`);
      }
      if (rem > 0) {
        if (!remPk) remPk = await drawRange(rem, 'Desenhando o final…');
        await addCopy(remPk, base + full * Lv);
      }
      await addAudio(0, rep);
    }
  };

  try {
    // from/to: só uma parte do bloco; clean: sem abertura/final; send/store: para o arquivo e/ou para repetir
    const encodeBlock = async (b, rep, { from = 0, to = F, clean = false, send = true, store = true, audio = true } = {}) => {
      curBlock = b;
      // quadros marcados (abertura/final) deste trecho: não entram nos blocos guardados
      const dFrom = !clean && rep === 0 && b === 0 && Fi ? 0 : !clean && rep === repeats - 1 && b === K - 1 && Fo ? (F - Fo) * frameDur : 0;
      const dTo = !clean && rep === 0 && b === 0 && Fi ? (rep === repeats - 1 && b === K - 1 && Fo ? L + 1 : Fi * frameDur) : !clean && rep === repeats - 1 && b === K - 1 && Fo ? L + 1 : 0;
      curMode = { send, store, dirtyFrom: dFrom, dirtyTo: dTo };
      const label = repeats > 1 ? ` (repetição ${rep + 1}/${repeats})` : '';
      report(`Analisando o áudio do bloco ${b + 1}/${K}…`);
      await yieldTask();
      const an = analyze(blocks[b].audio, sr, F / L);
      const times = Array.from({ length: to - from }, (_, j) => (from + j) * frameDur);
      const reader = await background.exportReader(MB, L, times, { w: W, h: H, soft: opts.softDecode });
      const ovr = opts.overlays ? await opts.overlays(MB, L, times, { w: W, h: H, soft: opts.softDecode }) : null;
      const base = (rep * K + b) * L;
      // o próximo quadro do fundo (vídeo) já é decodificado enquanto este é desenhado
      let nextBg = reader.next(0);
      const nT = times.length;
      try {
        for (let j = 0; j < nT; j++) {
          check();
          if (encErr) throw encErr;
          const t = times[j], i = from + j;
          let q0 = performance.now();
          const qf = q0, bgLayers = await nextLayers(nextBg, ovr, j);
          nextBg = j + 1 < nT ? reader.next(j + 1) : null;
          nextBg?.catch(() => {});
          let q1 = performance.now(); prof.bg += q1 - q0;
          drawScene(ctx, W, H, t, L, frameAt(an, t), scene, bgLayers);
          if (!clean && markedAt(b, rep, i)) BE.draw(ctx, W, H, base + t, totalT);
          q0 = performance.now(); prof.draw += q0 - q1;
          // quadro-chave onde a abertura termina e onde o final começa: dá para trocar só esses trechos
          const cut = BE && ((b === 0 && i === Fi) || i === F - Fo);
          encodeCanvas(encoder, canvas, { timestamp: Math.round((base + t) * 1e6), duration: Math.round(frameDur * 1e6) }, { keyFrame: j === 0 || i % Math.round(fps * 2) === 0 || cut });
          while (encoder.encodeQueueSize > 6) await waitDequeue(encoder);
          if (pending.length > 30 && firstMeta) await flushPending(0);
          prof.enc += performance.now() - q0; prof.n++; pace.add(performance.now() - qf);
          work++;
          if (j % 10 === 0) { report(`Desenhando quadros (bloco ${b + 1}/${K})${label}…`); if (j % 30 === 0) await yieldTask(); }
        }
      } finally { await nextBg?.catch(() => {}); reader.close(); ovr?.close(); }
      drawn += nT;
      await guard(encoder.flush(), 60000, 'enc').catch((e) => { throw encErr || codecErr('enc', e); });
      if (encErr) throw encErr;
      await flushPending(0);
      if (audio) await addAudio(b, rep);
    };

    if (loopMode) {
      await runVisualLoop();
    } else {
    // 1) Desenha e codifica cada bloco uma vez
    for (let b = 0; b < K; b++) {
      check(); await encodeBlock(b, 0);
      // v1.84: o começo do bloco 1 sem a abertura, para as repetições
      if (b === 0 && keep && Fi > 0) {
        await encodeBlock(0, 0, { to: Fi, clean: true, send: false, store: 'head', audio: false });
        stored[0] = [...headStore, ...stored[0]];
      }
    }
    tFrames = performance.now() - t0;

    // 2) Repete os blocos (copiando pacotes já codificados, ou redesenhando se não couber na memória)
    for (let rep = 1; rep < repeats; rep++) {
      for (let b = 0; b < K; b++) {
        check();
        if (keep) {
          const off = (rep * K) * L;
          // v1.84: no último bloco do arquivo, o final (fade) é desenhado de novo por cima
          const tail = Fo > 0 && rep === repeats - 1 && b === K - 1;
          const cutT = b * L + (F - Fo) * frameDur - frameDur / 2;
          for (const pkt of stored[b]) { if (tail && pkt.timestamp >= cutT) break; await vsrc.add(pkt.clone({ timestamp: pkt.timestamp + off })); }
          if (tail) await encodeBlock(b, rep, { from: F - Fo, store: false, audio: false });
          await addAudio(b, rep);
          work += 0.02 * F;
          report(`Montando a repetição ${rep + 1}/${repeats}…`);
        } else {
          await encodeBlock(b, rep);
        }
      }
    }
    }
    encoder.close();
    if (pa) { report('Terminando o áudio…'); await pa.addUntil(asrc, Infinity, check); }
    report('Finalizando o arquivo…');
    await output.finalize();
  } catch (e) {
    try { encoder.state !== 'closed' && encoder.close(); } catch {}
    try { await output.cancel(); } catch {}
    pa?.stop();
    throw encErr && !signal?.aborted ? encErr : e;
  } finally { try { await wake?.release(); } catch {} }
  onProgress({ p: 1, phase: 'Pronto!' });
  return {
    blob: useStream ? null : new Blob([target.buffer], { type: cont.mime }), ext: cont.ext,
    codec: vcfg.config.codec, audio: acfg.codec, duration: totalBlocks * L,
    stats: { secs: (performance.now() - t0) / 1000, frames: drawn, visualLoop: loopMode ? Lv : 0, msPerFrame: loopMode ? tFrames / Fv : tFrames / (K * F), vbitrate: vcfg.config.bitrate, abitrate: acfg.bitrate, hw: vcfg.config.hardwareAcceleration, parts: profOut() },
  };
}

/**
 * Arquivo temporário no armazenamento privado do app (OPFS): o vídeo vai sendo gravado
 * no disco em vez de ficar inteiro na memória (no celular, vídeos de horas travavam).
 * Apaga sobras de exportações antigas (mais de 10 min) antes de começar.
 */
export async function tempWritable(name) {
  try {
    if (!navigator.storage?.getDirectory || !globalThis.FileSystemFileHandle || !('createWritable' in FileSystemFileHandle.prototype)) return null;
    const dir = await navigator.storage.getDirectory();
    for await (const [k, hd] of dir.entries()) {
      if (!k.startsWith('brisa-export-') || hd.kind !== 'file') continue;
      try { const f = await hd.getFile(); if (Date.now() - f.lastModified > 600e3) await dir.removeEntry(k); } catch {}
    }
    const fname = 'brisa-export-' + Date.now() + '-' + name.replace(/[^a-z0-9.-]/gi, '_');
    const fh = await dir.getFileHandle(fname, { create: true });
    const writable = await fh.createWritable();
    return { writable, file: () => fh.getFile(), discard: async () => { try { await writable.abort?.(); } catch {} try { await dir.removeEntry(fname); } catch {} } };
  } catch { return null; }
}

/**
 * Música em formato comprimido: AAC num .m4a (ou Opus num .ogg se o navegador não tiver AAC).
 * Usa os mesmos codificadores em paralelo do vídeo. ~10× menor que o WAV.
 * blocks: [[l, r], ...] tocados em sequência e repetidos `repeats` vezes.
 */
export async function exportAudio(blocks, opts) {
  const { sr, repeats = 1, onProgress = () => {}, signal } = opts;
  if (opts.fmt === 'mp3') return exportMp3(blocks, opts);
  if (!('AudioEncoder' in globalThis)) throw new Error('Este navegador não consegue gerar M4A. Use o WAV.');
  const acfg = await pickAudioCodec(opts.bitrate || 320000);
  const ext = acfg.codec === 'aac' ? 'm4a' : 'ogg';
  const target = opts.writable ? new MB.StreamTarget(opts.writable, { chunked: true }) : new MB.BufferTarget();
  const format = ext === 'm4a' ? new MB.Mp4OutputFormat({ fastStart: opts.writable ? false : 'in-memory' }) : new MB.OggOutputFormat();
  const output = new MB.Output({ format, target });
  const asrc = new MB.EncodedAudioPacketSource(acfg.codec);
  output.addAudioTrack(asrc);
  output.setMetadataTags?.({ title: opts.title || 'Brisa Lab Studio', comment: 'Criado com Brisa Lab Studio' });
  await output.start();
  let err = null;
  const check = () => { if (signal?.aborted) throw new DOMException('Cancelado', 'AbortError'); if (err) throw err; };
  const n = blocks[0][0].length, T = blocks.length * repeats * n;
  const pa = parallelAudio(MB, blocks.map((audio) => ({ audio })), sr, acfg, blocks.length * repeats, opts.fadeIn || 0, opts.fadeOut || 0, (e) => { err ||= e; });
  const t0 = performance.now();
  try {
    const step = sr * 30;
    for (let X = step; X < T + step; X += step) {
      check();
      await pa.addUntil(asrc, Math.min(X, T + 1), check);
      const p = Math.min(0.99, X / T), el = (performance.now() - t0) / 1000;
      onProgress({ p, phase: `Comprimindo a música (${acfg.codec.toUpperCase()})…`, eta: p > 0.05 ? el / p - el : null });
    }
    await pa.addUntil(asrc, Infinity, check);
    onProgress({ p: 0.995, phase: 'Finalizando o arquivo…' });
    await output.finalize();
  } catch (e) {
    try { await output.cancel(); } catch {}
    pa.stop();
    throw e;
  }
  return { blob: opts.writable ? null : new Blob([target.buffer], { type: ext === 'm4a' ? 'audio/mp4' : 'audio/ogg' }), ext, codec: acfg.codec, bitrate: acfg.bitrate, secs: (performance.now() - t0) / 1000 };
}

/**
 * v1.87: MP3 (abre em qualquer lugar). Os navegadores não codificam MP3, então usa o LAME em WASM
 * do pacote oficial @mediabunny/mp3-encoder (vendor/, carregado só quando precisa; roda num worker).
 */
let mp3Ready = null;
async function exportMp3(blocks, opts) {
  const { sr, repeats = 1, onProgress = () => {}, signal } = opts;
  mp3Ready ||= (async () => {
    if (!(await MB.canEncodeAudio('mp3'))) (await import('../../vendor/mediabunny-mp3-encoder.min.mjs')).registerMp3Encoder();
  })();
  mp3Ready.catch(() => { mp3Ready = null; }); // falhou (ex.: sem internet): tenta de novo na próxima vez
  await mp3Ready;
  const bitrate = opts.bitrate || 320000;
  const target = opts.writable ? new MB.StreamTarget(opts.writable, { chunked: true }) : new MB.BufferTarget();
  const output = new MB.Output({ format: new MB.Mp3OutputFormat(), target });
  const src = new MB.AudioSampleSource({ codec: 'mp3', bitrate });
  output.addAudioTrack(src);
  output.setMetadataTags?.({ title: opts.title || 'Brisa Lab Studio', comment: 'Criado com Brisa Lab Studio' });
  await output.start();
  const n = blocks[0][0].length, T = blocks.length * repeats * n;
  const fi = Math.round((opts.fadeIn || 0) * sr), fo = Math.round((opts.fadeOut || 0) * sr);
  const CH = sr * 5, t0 = performance.now();
  try {
    for (let pos = 0; pos < T; pos += CH) {
      if (signal?.aborted) throw new DOMException('Cancelado', 'AbortError');
      const len = Math.min(CH, T - pos), data = new Float32Array(len * 2);
      for (let i = 0; i < len; i++) {
        const g = pos + i, b = blocks[Math.floor(g / n) % blocks.length], k = g % n;
        let f = 1;
        if (g < fi) f = g / fi;
        if (T - g < fo) f = Math.min(f, (T - g) / fo);
        data[i] = b[0][k] * f; data[len + i] = b[1][k] * f;
      }
      const smp = new MB.AudioSample({ data, format: 'f32-planar', numberOfChannels: 2, sampleRate: sr, timestamp: pos / sr });
      await src.add(smp); smp.close();
      const p = Math.min(0.99, (pos + len) / T), el = (performance.now() - t0) / 1000;
      onProgress({ p, phase: 'Comprimindo a música (MP3)…', eta: p > 0.05 ? el / p - el : null });
    }
    src.close();
    onProgress({ p: 0.995, phase: 'Finalizando o arquivo…' });
    await output.finalize();
  } catch (e) { try { await output.cancel(); } catch {} throw e; }
  return { blob: opts.writable ? null : new Blob([target.buffer], { type: 'audio/mpeg' }), ext: 'mp3', codec: 'mp3', bitrate, secs: (performance.now() - t0) / 1000 };
}

/**
 * v1.85: teste rápido de velocidade antes de exportar. Desenha alguns quadros da cena de verdade
 * (fundo, camadas, efeitos) e codifica com a placa de vídeo e com o processador, um de cada vez.
 * v2.3.1: mede vários pontos do vídeo, do começo ao fim. Antes só via o primeiro segundo, e cenas, textos,
 * efeitos e trechos do vídeo de fundo que vinham depois ficavam fora da conta (11 min previstos, horas reais).
 * Devolve ms por quadro de cada jeito e o trecho mais pesado ({ t, ms }).
 * opts: { width, height, fps, scene, background, overlays, L, quality, bitrate, codec, maxMs, signal }
 */
export async function benchExport(opts) {
  const { width: W, height: H, fps, scene, background, L = 60, signal } = opts;
  const N = 10, WARM = 2, sr = 48000, tEnd = performance.now() + (opts.maxMs || 9000);
  const len = N / fps, spots = Math.max(1, Math.min(8, Math.floor(L / len / 2)));
  // ordem espalhada: se o tempo do teste acabar antes, os pontos medidos ainda cobrem o vídeo todo
  const order = [0, 4, 2, 6, 1, 5, 3, 7].filter((k) => k < spots), at = (k) => (spots > 1 ? (k / (spots - 1)) * Math.max(0, L - len - 0.05) : 0);
  // som de teste (os visualizadores precisam de algo para reagir; o custo do desenho é o mesmo)
  const z = new Float32Array(sr); for (let i = 0; i < z.length; i++) z[i] = (Math.random() * 2 - 1) * 0.25 * (0.6 + 0.4 * Math.sin(i / sr * 6.3));
  const an = analyze([z, z], sr, fps);
  const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d', { alpha: false });
  const out = { modes: {}, codec: null, peak: null, spots: 0 };
  const unit = Math.max(1, Math.min(60, L) * fps); // a exportação abre os vídeos de novo a cada ~1 min
  const measure = async (vcfg, ks, limit) => {
    let encErr = null; const res = new Map();
    const enc = new VideoEncoder({ output: () => {}, error: (e) => { encErr = codecErr('enc', e); } });
    try {
      enc.configure(vcfg.config);
      for (const k of ks) {
        if (signal?.aborted) throw new DOMException('Cancelado', 'AbortError');
        if (limit && res.size && performance.now() > tEnd) break;
        const times = Array.from({ length: N }, (_, i) => Math.min(L - 0.001, at(k) + i / fps));
        let t0 = performance.now(), done = 0, draw = 0, bg = 0, lead = 0, reader = null, ovr = null;
        const open = t0;
        try {
          reader = await background.exportReader(MB, L, times, { w: W, h: H });
          ovr = opts.overlays ? await opts.overlays(MB, L, times, { w: W, h: H }) : null;
          for (let i = 0; i < N; i++) {
            if (encErr) throw encErr;
            if (i === WARM) { await guard(enc.flush(), 15000, 'enc'); t0 = performance.now(); }
            const q0 = performance.now();
            const layers = await nextLayers(reader.next(i), ovr, i);
            const q1 = performance.now(); if (!i) lead = q1 - open;
            drawScene(ctx, W, H, times[i], L, frameAt(an, times[i] % 1), scene, layers);
            const q2 = performance.now();
            encodeCanvas(enc, canvas, { timestamp: Math.round(times[i] * 1e6), duration: Math.round(1e6 / fps) }, { keyFrame: i === 0 });
            while (enc.encodeQueueSize > 6) await waitDequeue(enc);
            if (i >= WARM) { done++; bg += q1 - q0; draw += q2 - q1; if (performance.now() - t0 > 1500) break; }
          }
          await guard(enc.flush(), 15000, 'enc'); if (encErr) throw encErr;
          // abrir e achar o ponto no vídeo: uma vez por pedaço, ou a cada bloco quando o vídeo volta de trás para a frente
          const extra = lead / (Math.max(reader.chunk || 0, ovr?.chunk || 0) || unit), ms = (performance.now() - t0) / done;
          res.set(k, { ms: ms + extra, draw: draw / done, bg: bg / done + extra, enc: Math.max(0, ms - (draw + bg) / done) });
        } finally { reader?.close(); ovr?.close(); }
        await yieldTask();
      }
    } finally { try { enc.close(); } catch {} }
    return res;
  };
  const mean = (ms, key, ks = [...ms.keys()]) => ks.reduce((a, k) => a + ms.get(k)[key], 0) / ks.length;
  let base = null;
  for (const mode of ['prefer-hardware', 'prefer-software']) {
    let vcfg;
    try { vcfg = await pickVideoConfig(W, H, fps, opts.quality, opts.bitrate, opts.codec, mode); } catch { continue; }
    if (vcfg.config.hardwareAcceleration !== mode) { out.modes[mode] = null; continue; }
    out.codec ||= vcfg.config.codec;
    try {
      if (!base) {
        base = await measure(vcfg, order, true);
        out.modes[mode] = Object.fromEntries(['ms', 'draw', 'bg', 'enc'].map((x) => [x, mean(base, x)]));
        out.spots = base.size;
        const [k, m] = [...base].sort((a, b) => b[1].ms - a[1].ms)[0]; out.peak = { t: at(k), ms: m.ms };
      } else { // o desenho custa o mesmo: o segundo jeito só mede a diferença do codificador nos mesmos pontos
        const ks = [...base.keys()].slice(0, 3), r = await measure(vcfg, ks, false), one = Object.values(out.modes).find(Boolean);
        const d = mean(r, 'ms') - mean(base, 'ms', ks);
        out.modes[mode] = { ...one, ms: Math.max(one.ms * 0.2, one.ms + d), enc: Math.max(0, one.enc + d) };
      }
    } catch (e) {
      if (e?.name === 'AbortError') throw e;
      console.warn('[teste de velocidade]', mode, e); out.modes[mode] = null;
    }
  }
  return out;
}
