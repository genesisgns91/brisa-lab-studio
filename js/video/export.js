// Exportação MP4 (WebCodecs + Mediabunny).
// Estratégia: o bloco de loop (L segundos, ou K variações) é desenhado e
// codificado UMA vez; depois os pacotes de vídeo já codificados são repetidos
// com novos tempos. Isso permite vídeos de 1–10 h rapidamente, com o loop
// perfeito (cada bloco começa num quadro-chave).
import * as MB from '../../vendor/mediabunny.min.mjs';
import { analyze, frameAt } from './analysis.js';
import { drawScene } from './visuals.js';

export const FORMATS = {
  '16:9': { name: '16:9 (YouTube)', sizes: { '720p': [1280, 720], '1080p': [1920, 1080], '1440p': [2560, 1440], '4K': [3840, 2160] } },
  '9:16': { name: '9:16 (Shorts / Reels)', sizes: { '720p': [720, 1280], '1080p': [1080, 1920] } },
  '1:1': { name: '1:1 (quadrado)', sizes: { '720p': [720, 720], '1080p': [1080, 1080], '1440p': [1440, 1440] } },
};

// Bitrates próximos das recomendações do YouTube para upload (SDR).
function bitrateFor(w, h, fps) {
  const px = w * h;
  const base = px <= 921600 ? 6.5e6 : px <= 2073600 ? 10e6 : px <= 3686400 ? 18e6 : 42e6;
  return Math.round(base * (fps > 30 ? 1.5 : 1));
}

function avcCodecs(w, h, fps) {
  const px = w * h;
  if (px <= 2073600 && fps <= 30) return ['avc1.640028', 'avc1.4d0028', 'avc1.42e028'];
  if (px <= 2228224) return ['avc1.64002a', 'avc1.4d002a', 'avc1.640032'];
  return fps > 30 ? ['avc1.640034', 'avc1.640033'] : ['avc1.640033', 'avc1.640034'];
}

export async function pickVideoConfig(w, h, fps) {
  const bitrate = bitrateFor(w, h, fps);
  const tries = [
    ...avcCodecs(w, h, fps).map((codec) => ({ mb: 'avc', codec, avc: { format: 'avc' } })),
    { mb: 'vp9', codec: w * h > 2228224 ? 'vp09.00.51.08' : 'vp09.00.41.08' },
    { mb: 'av1', codec: w * h > 2228224 ? 'av01.0.12M.08' : 'av01.0.08M.08' },
  ];
  if (!('VideoEncoder' in globalThis)) throw new Error('Este navegador não tem WebCodecs. Use Chrome, Edge ou Safari recentes.');
  for (const tr of tries) {
    for (const hw of ['prefer-hardware', 'no-preference', 'prefer-software']) {
      const config = { codec: tr.codec, width: w, height: h, bitrate, framerate: fps, bitrateMode: 'variable', latencyMode: 'quality', hardwareAcceleration: hw };
      if (tr.avc) config.avc = tr.avc;
      try {
        const sup = await VideoEncoder.isConfigSupported(config);
        if (sup.supported) return { mbCodec: tr.mb, config };
      } catch { /* tenta o próximo */ }
    }
  }
  throw new Error(`Este aparelho não consegue codificar vídeo ${w}×${h}. Tente uma resolução menor.`);
}

export async function pickAudioCodec() {
  for (const [codec, bitrate] of [['aac', 320000], ['aac', 256000], ['aac', 192000], ['opus', 256000]]) {
    try { if (await MB.canEncodeAudio(codec, { numberOfChannels: 2, sampleRate: 48000, bitrate })) return { codec, bitrate }; } catch {}
  }
  throw new Error('Este navegador não consegue codificar áudio AAC/Opus.');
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
  const vcfg = await pickVideoConfig(W, H, fps);
  const acfg = await pickAudioCodec();
  const check = () => { if (signal?.aborted) throw new DOMException('Cancelado', 'AbortError'); };

  const useStream = !!opts.writable;
  const target = useStream ? new MB.StreamTarget(opts.writable, { chunked: true }) : new MB.BufferTarget();
  const output = new MB.Output({ format: new MB.Mp4OutputFormat({ fastStart: useStream ? false : 'in-memory' }), target });
  const vsrc = new MB.EncodedVideoPacketSource(vcfg.mbCodec);
  output.addVideoTrack(vsrc, { frameRate: fps });
  const asrc = new MB.AudioBufferSource({ codec: acfg.codec, bitrate: acfg.bitrate });
  output.addAudioTrack(asrc);
  output.setMetadataTags?.({ title: opts.title || 'Brisa Lab Studio', comment: 'Criado com Brisa Lab Studio — áudio e visual gerados por código' });
  await output.start();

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
  let curBlock = 0;
  const encoder = new VideoEncoder({
    output: (chunk, meta) => {
      const pkt = MB.EncodedPacket.fromEncodedChunk(chunk);
      if (meta?.decoderConfig && !firstMeta) firstMeta = meta;
      pending.push({ pkt, block: curBlock });
    },
    error: (e) => { encErr = e; },
  });
  encoder.configure(vcfg.config);

  // áudio do bloco em pedaços de 10 s (com fades no início/fim do vídeo inteiro)
  const addAudio = async (b, rep) => {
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
    for (const { pkt, block } of list) {
      if (keep) stored[block].push(pkt);
      const out = offsetSec ? pkt.clone({ timestamp: pkt.timestamp + offsetSec }) : pkt;
      const meta = !sentMeta ? firstMeta : undefined;
      sentMeta = true;
      await vsrc.add(out, meta);
    }
  };

  const t0 = performance.now();
  const totalWork = K * F + (totalBlocks - K) * (keep ? 0.02 : 1) * F;
  let work = 0;
  const report = (phase) => {
    const p = Math.min(0.999, work / totalWork);
    const el = (performance.now() - t0) / 1000;
    onProgress({ p, phase, eta: p > 0.02 ? el / p - el : null });
  };

  try {
    const encodeBlock = async (b, rep) => {
      curBlock = b;
      const label = repeats > 1 ? ` (repetição ${rep + 1}/${repeats})` : '';
      report(`Analisando o áudio do bloco ${b + 1}/${K}…`);
      await new Promise((r) => setTimeout(r, 0));
      const an = analyze(blocks[b].audio, sr, F / L);
      const times = Array.from({ length: F }, (_, i) => i * frameDur);
      const reader = await background.exportReader(MB, L, times, { w: W, h: H });
      const base = (rep * K + b) * L;
      try {
        for (let i = 0; i < F; i++) {
          check();
          if (encErr) throw encErr;
          const t = times[i];
          const bgLayers = await reader.next(i);
          drawScene(ctx, W, H, t, L, frameAt(an, t), scene, bgLayers);
          const frame = new VideoFrame(canvas, { timestamp: Math.round((base + t) * 1e6), duration: Math.round(frameDur * 1e6) });
          encoder.encode(frame, { keyFrame: i === 0 || i % Math.round(fps * 2) === 0 });
          frame.close();
          while (encoder.encodeQueueSize > 6) await new Promise((r) => setTimeout(r, 2));
          if (pending.length > 30 && firstMeta) await flushPending(0);
          work++;
          if (i % 10 === 0) report(`Desenhando quadros (bloco ${b + 1}/${K})${label}…`);
        }
      } finally { reader.close(); }
      await encoder.flush();
      if (encErr) throw encErr;
      await flushPending(0);
      await addAudio(b, rep);
    };

    // 1) Desenha e codifica cada bloco uma vez
    for (let b = 0; b < K; b++) { check(); await encodeBlock(b, 0); }

    // 2) Repete os blocos (copiando pacotes já codificados, ou redesenhando se não couber na memória)
    for (let rep = 1; rep < repeats; rep++) {
      for (let b = 0; b < K; b++) {
        check();
        if (keep) {
          const off = (rep * K) * L;
          for (const pkt of stored[b]) await vsrc.add(pkt.clone({ timestamp: pkt.timestamp + off }));
          await addAudio(b, rep);
          work += 0.02 * F;
          report(`Montando a repetição ${rep + 1}/${repeats}…`);
        } else {
          await encodeBlock(b, rep);
        }
      }
    }
    encoder.close();
    report('Finalizando o arquivo…');
    await output.finalize();
  } catch (e) {
    try { encoder.state !== 'closed' && encoder.close(); } catch {}
    try { await output.cancel(); } catch {}
    throw e;
  }
  onProgress({ p: 1, phase: 'Pronto!' });
  return {
    blob: useStream ? null : new Blob([target.buffer], { type: 'video/mp4' }),
    codec: vcfg.config.codec, audio: acfg.codec, duration: totalBlocks * L,
  };
}
