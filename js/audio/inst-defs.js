// Brisa Lab Studio — definições de instrumentos sintetizados (Tone.js).
// Cada instrumento é uma receita: tipo de síntese + envelope + filtros + efeitos.
// Tudo aqui é gerado por código (as gravações reais CC0 ficam em samples.js).

/** Afinação global usada na renderização (Lá = 440 Hz ou 432 Hz). */
export const TUNING = { a4: 440 };
export const midiHz = (n) => TUNING.a4 * Math.pow(2, (n - 69) / 12);

/** Sons criados pelo usuário (v1.59, "Meus sons"): id 'u_…' -> { name, role, oct, gen, color }. Preenchido por custom-inst.js. */
export const CUSTOM_INST = {};
/** Receita guardada no bloco, usada só durante a renderização dele (tem prioridade sobre CUSTOM_INST). */
export const CUSTOM_RENDER = {};

// osc: tipo de onda ou lista de parciais (harmônicos); env: [ataque, decaimento, sustentação, soltura]
export const GEN_INST = {
  // ---- teclas e percussão afinada
  cravo: { name: 'Cravo', fam: 'Teclas', type: 'synth', osc: [1, 0.85, 0.7, 0.55, 0.45, 0.35, 0.3, 0.22, 0.18, 0.12], env: [0.001, 1.1, 0, 0.35], lp: 5200, vol: -10 },
  celesta: { name: 'Celesta / caixinha de música', fam: 'Teclas', type: 'fm', harm: 7, mod: 1.6, env: [0.001, 1.6, 0, 1.2], menv: [0.001, 0.25, 0, 0.3], vol: -6 },
  kalimba: { name: 'Kalimba', fam: 'Percussão afinada', type: 'fm', harm: 5.07, mod: 1.2, env: [0.001, 1.3, 0, 0.9], menv: [0.001, 0.08, 0, 0.1], vol: -4 },
  marimba: { name: 'Marimba', fam: 'Percussão afinada', type: 'fm', harm: 4, mod: 1.4, env: [0.001, 0.7, 0, 0.5], menv: [0.001, 0.05, 0, 0.1], vol: -4 },
  vibrafone: { name: 'Vibrafone', fam: 'Percussão afinada', type: 'fm', harm: 4, mod: 0.9, env: [0.001, 3.2, 0, 2], menv: [0.001, 0.12, 0, 0.2], trem: [5.2, 0.35], vol: -6 },
  handpan: { name: 'Handpan', fam: 'Percussão afinada', type: 'fm', harm: 2.01, mod: 1.1, env: [0.004, 3.5, 0, 2.5], menv: [0.002, 0.4, 0.05, 1], lp: 3600, vol: -4 },
  tigela: { name: 'Tigela tibetana', fam: 'Percussão afinada', type: 'fm', harm: 2.76, mod: 0.7, env: [0.02, 9, 0, 6], menv: [0.01, 4, 0.2, 4], trem: [3.3, 0.25], vol: -6 },
  sinosTub: { name: 'Sinos tubulares', fam: 'Percussão afinada', type: 'fm', harm: 3.5, mod: 5, env: [0.001, 6, 0, 4], menv: [0.001, 1.2, 0, 1.2], vol: -9 },
  santoor: { name: 'Santoor', fam: 'Cordas dedilhadas', type: 'fm', harm: 1, mod: 3.2, env: [0.001, 2.2, 0, 1.6], menv: [0.001, 0.12, 0, 0.2], chorus: 0.3, vol: -7 },
  // ---- cordas
  harpa: { name: 'Harpa', fam: 'Cordas dedilhadas', type: 'pluck', pluck: [1.1, 5200, 0.985, 6500], vol: 0 },
  koto: { name: 'Koto', fam: 'Cordas dedilhadas', type: 'pluck', pluck: [1.8, 6000, 0.975, 7000], cheby: 0.08, vol: 0 },
  pizzicato: { name: 'Cordas pizzicato', fam: 'Orquestra', type: 'synth', osc: [1, 0.5, 0.3, 0.15], env: [0.002, 0.45, 0, 0.3], lp: 2600, vol: -6 },
  cordas: { name: 'Naipe de cordas', fam: 'Orquestra', type: 'synth', osc: 'fatsawtooth', fat: [5, 26], env: [0.55, 0.6, 0.85, 1.6], lp: 2600, vib: [5.2, 0.04], chorus: 0.3, vol: -16 },
  violino: { name: 'Violino', fam: 'Orquestra', type: 'synth', osc: 'sawtooth', env: [0.14, 0.4, 0.85, 0.6], lp: 3200, peak: [2800, 3], vib: [5.6, 0.12], vol: -14 },
  violoncelo: { name: 'Violoncelo', fam: 'Orquestra', type: 'synth', osc: 'sawtooth', env: [0.18, 0.5, 0.85, 0.8], lp: 1500, peak: [400, 3], vib: [5, 0.1], vol: -12 },
  trompa: { name: 'Trompas', fam: 'Orquestra', type: 'synth', osc: 'fatsawtooth', fat: [3, 12], env: [0.16, 0.5, 0.8, 0.8], lp: 950, vib: [4.8, 0.04], vol: -14 },
  // ---- sopros
  trompete: { name: 'Trompete com surdina', fam: 'Sopros', type: 'synth', osc: [1, 0.9, 0.75, 0.55, 0.4, 0.3, 0.2], env: [0.05, 0.3, 0.75, 0.3], lp: 2400, peak: [1500, 4], vib: [5.8, 0.08], vol: -12 },
  sax: { name: 'Saxofone', fam: 'Sopros', type: 'synth', osc: [1, 0.65, 0.5, 0.38, 0.3, 0.2, 0.12], env: [0.06, 0.3, 0.8, 0.35], lp: 2200, breath: [0.012, 1600], vib: [5, 0.1], vol: -12 },
  clarinete: { name: 'Clarinete', fam: 'Sopros', type: 'synth', osc: [1, 0, 0.45, 0, 0.28, 0, 0.14, 0, 0.07], env: [0.05, 0.2, 0.85, 0.3], lp: 2600, vib: [5, 0.05], vol: -10 },
  flautaNativa: { name: 'Flauta nativa', fam: 'Sopros', type: 'synth', osc: [1, 0.1, 0.04], env: [0.22, 0.4, 0.75, 1], breath: [0.018, 1300], vib: [4.2, 0.13], vol: -8 },
  flautaPa: { name: 'Flauta de pã', fam: 'Sopros', type: 'synth', osc: [1, 0.07, 0.02], env: [0.07, 0.3, 0.7, 0.6], breath: [0.02, 2200], vib: [5.2, 0.05], vol: -8 },
  shakuhachi: { name: 'Shakuhachi', fam: 'Sopros', type: 'synth', osc: [1, 0.22, 0.1, 0.04], env: [0.18, 0.5, 0.7, 0.9], breath: [0.03, 1100], vib: [3.8, 0.16], vol: -8 },
  gaita: { name: 'Gaita (harmônica)', fam: 'Sopros', type: 'synth', osc: [1, 0.75, 0.55, 0.42, 0.3, 0.2], env: [0.04, 0.3, 0.8, 0.25], lp: 2000, peak: [1400, 5], vib: [6, 0.1], trem: [6, 0.15], vol: -12 },
  acordeon: { name: 'Acordeon (musette)', fam: 'Foles', type: 'synth', osc: 'fatsawtooth', fat: [3, 16], env: [0.05, 0.2, 0.9, 0.18], lp: 2600, peak: [1250, 4], vib: [5.5, 0.02], vol: -20 },
  acordeonSuave: { name: 'Acordeon suave', fam: 'Foles', type: 'synth', osc: 'fatsquare', fat: [2, 7], env: [0.09, 0.3, 0.85, 0.3], lp: 1700, peak: [900, 3], vol: -19 },
  bandoneon: { name: 'Bandoneón (tango)', fam: 'Foles', type: 'synth', osc: 'fatsawtooth', fat: [2, 6], env: [0.07, 0.25, 0.85, 0.25], lp: 1900, peak: [700, 4], trem: [5, 0.06], vol: -19 },
  melodica: { name: 'Escaleta (melódica)', fam: 'Foles', type: 'synth', osc: [1, 0.6, 0.45, 0.32, 0.22, 0.14], env: [0.03, 0.2, 0.85, 0.15], lp: 3400, breath: [0.008, 2400], vol: -13 },
  ocarina: { name: 'Ocarina suave', fam: 'Sopros', type: 'synth', osc: [1, 0.03, 0.02], env: [0.05, 0.2, 0.85, 0.3], breath: [0.012, 1500], vib: [5, 0.06], vol: -8 },
  flautaDoce: { name: 'Flauta doce', fam: 'Sopros', type: 'synth', osc: [1, 0.12, 0.18, 0.03, 0.02], env: [0.03, 0.2, 0.85, 0.2], breath: [0.016, 2800], vib: [5.5, 0.04], vol: -9 },
  saxSoprano: { name: 'Sax soprano', fam: 'Sopros', type: 'synth', osc: [1, 0.5, 0.36, 0.25, 0.16, 0.1], env: [0.05, 0.3, 0.8, 0.3], lp: 3200, breath: [0.01, 2200], vib: [5.5, 0.12], vol: -12 },
  harmonium: { name: 'Harmônio', fam: 'Teclas', type: 'synth', osc: [1, 0.8, 0.6, 0.48, 0.38, 0.28, 0.2], env: [0.18, 0.3, 0.9, 0.5], lp: 1900, trem: [4.5, 0.12], chorus: 0.25, vol: -14 },
  orgaoIgreja: { name: 'Órgão de igreja', fam: 'Teclas', type: 'synth', osc: [1, 0.6, 0.85, 0.25, 0.55, 0.1, 0.35, 0.05, 0.3, 0, 0.1, 0.18], env: [0.09, 0.3, 1, 0.9], lp: 4200, vol: -16 },
  // ---- vozes e sintetizadores
  coro: { name: 'Coro "aah"', fam: 'Vozes', type: 'synth', osc: 'fatsawtooth', fat: [4, 18], env: [0.8, 0.6, 0.85, 1.8], lp: 2200, formants: [[800, 6, 8], [1150, 6, 6]], vib: [5, 0.05], vol: -18 },
  coroGrave: { name: 'Coro sombrio "ooh"', fam: 'Vozes', type: 'synth', osc: 'fatsawtooth', fat: [4, 16], env: [1.2, 0.8, 0.85, 2.2], lp: 1100, formants: [[400, 6, 9], [800, 5, 6]], vib: [4.6, 0.05], vol: -16 },
  synth: { name: 'Sintetizador analógico', fam: 'Sintetizadores', type: 'synth', osc: 'fatsawtooth', fat: [3, 14], env: [0.01, 0.4, 0.5, 0.5], lp: 1800, q: 3, vol: -16 },
  padEspacial: { name: 'Pad espacial', fam: 'Sintetizadores', type: 'synth', osc: 'fattriangle', fat: [4, 30], env: [2, 1, 0.8, 4], lp: 3000, chorus: 0.6, vol: -12 },
  padEscuro: { name: 'Pad escuro', fam: 'Sintetizadores', type: 'synth', osc: 'fatsawtooth', fat: [4, 24], env: [2.5, 1, 0.8, 4], lp: 620, chorus: 0.4, vol: -12 },
  didg: { name: 'Didgeridoo', fam: 'Sopros', type: 'synth', osc: 'sawtooth', env: [0.3, 0.3, 0.9, 0.8], lp: 700, formants: [[300, 4, 8], [1100, 5, 4]], trem: [2.2, 0.3], vol: -10 },
  // ---- baixos
  contrabaixo: { name: 'Contrabaixo acústico', fam: 'Baixos', type: 'synth', osc: [1, 0.45, 0.2, 0.08], env: [0.004, 0.9, 0.15, 0.25], lp: 900, vol: -2 },
  baixo808: { name: 'Baixo 808', fam: 'Baixos', type: 'synth', osc: 'sine', env: [0.004, 1.6, 0.3, 0.5], dist: 0.18, vol: 0 },
  baixoEletrico: { name: 'Baixo elétrico', fam: 'Baixos', type: 'synth', osc: [1, 0.55, 0.3, 0.15, 0.08], env: [0.004, 0.7, 0.35, 0.2], lp: 1100, vol: -4 },
  guitarraBlues: { name: 'Guitarra blues', fam: 'Cordas dedilhadas', type: 'pluck', pluck: [0.9, 3000, 0.975, 3600], dist: 0.35, vol: -2 },
  // ---- v1.6: tibetanos, indianos, andinos e meditativos (síntese)
  tigelaHimalaia: { name: 'Tigela do Himalaia', fam: 'Tibetanos', type: 'fm', harm: 2.71, mod: 1.1, env: [0.03, 12, 0, 8], menv: [0.02, 5, 0.25, 5], trem: [1.3, 0.35], vol: -6 },
  tigelaCristal: { name: 'Tigela de cristal', fam: 'Tibetanos', type: 'synth', osc: [1, 0, 0, 0, 0, 0, 0.06], env: [0.6, 8, 0.6, 7], trem: [0.9, 0.3], chorus: 0.4, vol: -10 },
  dungchen: { name: 'Dungchen (trompa tibetana)', fam: 'Tibetanos', type: 'synth', osc: 'sawtooth', env: [0.9, 1, 0.9, 2.2], lp: 480, formants: [[260, 4, 9], [700, 5, 4]], trem: [2.6, 0.18], vol: -8 },
  gyaling: { name: 'Gyaling (oboé tibetano)', fam: 'Tibetanos', type: 'synth', osc: [1, 0.9, 0.8, 0.65, 0.5, 0.4, 0.3, 0.2], env: [0.06, 0.3, 0.85, 0.35], lp: 3200, peak: [1250, 6], vib: [6, 0.18], dist: 0.08, vol: -15 },
  sarangi: { name: 'Sarangi', fam: 'Indianos', type: 'synth', osc: 'sawtooth', env: [0.12, 0.4, 0.85, 0.7], lp: 2600, formants: [[700, 4, 6], [1800, 5, 5]], vib: [5.5, 0.16], chorus: 0.35, vol: -14 },
  sarod: { name: 'Sarod', fam: 'Indianos', type: 'pluck', pluck: [2.2, 4000, 0.982, 5200], cheby: 0.1, vol: 0 },
  rudraVeena: { name: 'Rudra veena', fam: 'Indianos', type: 'pluck', pluck: [1.2, 1800, 0.993, 2600], cheby: 0.14, vol: 3 },
  quena: { name: 'Quena (flauta andina)', fam: 'Andinos', type: 'synth', osc: [1, 0.3, 0.12, 0.05], env: [0.08, 0.3, 0.75, 0.5], breath: [0.03, 1800], vib: [5.5, 0.09], vol: -8 },
  siku: { name: 'Siku / antara (flauta de pã andina)', fam: 'Andinos', type: 'synth', osc: [1, 0.05, 0.12, 0.02], env: [0.05, 0.35, 0.65, 0.5], breath: [0.045, 1500], vib: [4, 0.04], vol: -8 },
  flautaBambu: { name: 'Flauta de bambu indígena', fam: 'Indígenas', type: 'synth', osc: [1, 0.15, 0.05], env: [0.2, 0.4, 0.7, 0.9], breath: [0.035, 1200], vib: [3.5, 0.12], vol: -8 },
  steelTongue: { name: 'Steel tongue drum', fam: 'Meditativos', type: 'fm', harm: 2, mod: 0.6, env: [0.002, 2.6, 0, 1.9], menv: [0.002, 0.15, 0, 0.2], lp: 3000, vol: -4 },
  hang: { name: 'Hang drum', fam: 'Meditativos', type: 'fm', harm: 2.01, mod: 0.8, env: [0.004, 4, 0, 3], menv: [0.003, 0.5, 0.08, 1], lp: 2500, formants: [[900, 3, 3]], vol: -4 },
  caixinhaMusica: { name: 'Caixinha de música', fam: 'Meditativos', type: 'fm', harm: 6, mod: 2.5, env: [0.001, 1.3, 0, 0.9], menv: [0.001, 0.1, 0, 0.1], lp: 7000, vol: -9 },
  monocordio: { name: 'Monocórdio (drone)', fam: 'Meditativos', type: 'synth', osc: [1, 0.7, 0.5, 0.42, 0.36, 0.3, 0.26, 0.22, 0.18, 0.15, 0.12, 0.1], env: [0.6, 2, 0.8, 4], lp: 3600, chorus: 0.5, vol: -16 },
  harpaDrone: { name: 'Harpa drone', fam: 'Meditativos', type: 'pluck', pluck: [0.7, 3500, 0.996, 4500], chorus: 0.4, vol: 0 },
};

/** Lista de nomes para menus (inclui os instrumentos clássicos do gerador musical). */
export const BASE_INST_NAMES = {
  piano: 'Piano', epiano: 'Piano elétrico', violao: 'Violão', pad: 'Pad suave', sinos: 'Sinos / kalimba',
  flauta: 'Flauta suave', orgao: 'Órgão', guitarra: 'Guitarra limpa',
  bansuri: 'Bansuri (flauta indiana)', sitar: 'Sitar', tanpura: 'Tanpura',
};

/** Monta um instrumento genérico. Retorna play(n, t, d, v). */
export function makeGenInst(Tone, def, L, out) {
  const qL = (f) => Math.max(1, Math.round(f * L)) / L; // modulações com ciclos inteiros no loop
  const db = (v) => (v <= 0.001 ? -80 : 20 * Math.log10(v));
  const midi = midiHz;
  const chain = [];
  if (def.formants) for (const [f, q, g] of def.formants) chain.push(new Tone.Filter({ type: 'peaking', frequency: f, Q: q, gain: g }));
  if (def.peak) chain.push(new Tone.Filter({ type: 'peaking', frequency: def.peak[0], Q: 1.2, gain: def.peak[1] }));
  if (def.dist) chain.push(new Tone.Distortion({ distortion: def.dist, wet: 0.6 }));
  if (def.cheby) chain.push(new Tone.Chebyshev({ order: 3, wet: def.cheby }));
  if (def.lp) chain.push(new Tone.Filter({ type: 'lowpass', frequency: def.lp, Q: def.q || 0.7 }));
  if (def.trem) chain.push(new Tone.Tremolo({ frequency: qL(def.trem[0]), depth: def.trem[1], spread: 60 }).start(0));
  if (def.chorus) chain.push(new Tone.Chorus({ frequency: qL(0.4), delayTime: 4, depth: 0.5, wet: def.chorus }).start());
  const vol = new Tone.Volume(def.vol || 0);
  chain.push(vol);
  let src, play;
  if (def.type === 'pluck') {
    const [noise, damp, res] = def.pluck;
    const voices = Array.from({ length: 8 }, () => new Tone.PluckSynth({ attackNoise: noise, dampening: damp, resonance: res }));
    const f = new Tone.Filter(def.pluck[3], 'lowpass');
    const last = voices.map(() => -1);
    voices.forEach((v) => v.connect(f));
    f.chain(...chain, out);
    let rr = 0;
    play = (n, t, d, v) => {
      let k = rr++ % voices.length, tries = 0;
      while (last[k] >= t - 0.002 && tries++ < voices.length) k = rr++ % voices.length;
      if (last[k] >= t - 0.002) return;
      last[k] = t;
      voices[k].volume.setValueAtTime(db(v * 1.2), t);
      voices[k].triggerAttack(midi(n), t);
    };
    return play;
  }
  const env = { attack: def.env[0], decay: def.env[1], sustain: def.env[2], release: def.env[3] };
  if (def.type === 'fm') {
    src = new Tone.PolySynth(Tone.FMSynth, { maxPolyphony: 24, harmonicity: def.harm, modulationIndex: def.mod,
      oscillator: { type: 'sine' }, modulation: { type: 'sine' }, envelope: env,
      modulationEnvelope: def.menv ? { attack: def.menv[0], decay: def.menv[1], sustain: def.menv[2], release: def.menv[3] } : undefined });
  } else {
    const osc = Array.isArray(def.osc) ? { type: 'custom', partials: def.osc }
      : def.fat ? { type: def.osc, count: def.fat[0], spread: def.fat[1] } : { type: def.osc };
    src = new Tone.PolySynth(Tone.Synth, { maxPolyphony: 24, oscillator: osc, envelope: env });
  }
  let first = src;
  if (def.vib) { const vib = new Tone.Vibrato({ frequency: qL(def.vib[0]), depth: def.vib[1] }); src.connect(vib); first = vib; }
  first.chain(...chain, out);
  if (def.breath) {
    const br = new Tone.Noise('pink').start(0);
    const bf = new Tone.Filter({ type: 'bandpass', frequency: def.breath[1], Q: 1.2 });
    const env2 = new Tone.AmplitudeEnvelope({ attack: Math.max(0.05, def.env[0]), decay: 0.3, sustain: 0.6, release: def.env[3] });
    const bg = new Tone.Gain(def.breath[0] * 6);
    br.chain(bf, env2, bg, vol);
    let busyTill = -1;
    play = (n, t, d, v) => {
      src.triggerAttackRelease(midi(n), d, t, v);
      if (t > busyTill) { env2.triggerAttackRelease(d, t, v); busyTill = t + d + def.env[3]; }
    };
  }
  play ||= (n, t, d, v) => src.triggerAttackRelease(midi(n), d, t, v);
  play.hold = { on: (n, t, v) => src.triggerAttack(midi(n), t, v), off: (n, t) => src.triggerRelease(midi(n), t) }; // teclado ao vivo: soa até soltar
  return play;
}
