#!/usr/bin/env python3
"""Seleciona, corta e converte amostras CC0 (VCSL, VSCO 2 CE, FreePats) para o Brisa Lab Studio.
Uso: python3 -I build_samples.py <raiz_fontes> <pasta_saida_samples>
Gera MP3 mono curtos + manifest.json com notas, licença e origem de cada arquivo."""
import json, os, re, subprocess, sys
import numpy as np

SRC, OUT = sys.argv[1], sys.argv[2]
SR = 44100
NOTE_RE = re.compile(r'(?<![A-Za-z0-9])([A-G])(#|b)?(-?\d)(?=[_.\s-])')
PC = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}

VCSL = ('VCSL — Versilian Community Sample Library (Versilian Studios / Sam Gossner)', 'https://github.com/sgossner/VCSL')
VSCO = ('VSCO 2 Community Edition (Versilian Studios / Sam Gossner)', 'https://github.com/sgossner/VSCO-2-CE')
FPG = ('FreePats — FSBS Electric Guitar Clean #2 (Jazz)', 'https://github.com/freepats/electric-guitar-FSBS-jazz')
FPB = ('FreePats — Finger Bass YR (Andrea Biasior)', 'https://github.com/freepats/electric-bass-YR')

# id, nome, família, fonte, pasta, filtro (regex no caminho), preferências, passo (semitons), faixa, duração, modo, kbps
INST = [
  # meditação / mantras
  ('rTacas', 'Taças de cristal (real)', 'Meditação', VCSL, 'vcsl/Idiophones/Friction Idiophones/Wine Glasses/Sustains/Slow', r'', [], 1, (0, 127), 7, 'sus', 64),
  ('rSinosMao', 'Sinos de mão (real)', 'Meditação', VCSL, 'vcsl/Idiophones/Struck Idiophones/Hand Chimes', r'_main', [], 2, (0, 127), 5, 'hold', 64),
  ('rSinosTub', 'Sinos tubulares (real)', 'Meditação', VCSL, 'vcsl/Idiophones/Struck Idiophones/Tubular Bells 1', r'', ['_p_', '_f_', '_pp_', '_ff_'], 2, (0, 127), 7, 'hold', 64),
  ('rVibArco', 'Vibrafone com arco (etéreo, real)', 'Meditação', VCSL, 'vcsl/Idiophones/Struck Idiophones/Vibraphone/Bowed', r'', [], 1, (0, 127), 6, 'sus', 64),
  ('rSalterio', 'Saltério com arco (real)', 'Meditação', VCSL, 'vcsl/Chordophones/Zithers/Psaltery, Bowed and Plucked/LongBow', r'', ['rr1'], 3, (0, 127), 5, 'sus', 64),
  ('rKalimba', 'Kalimba (real)', 'Meditação', VCSL, 'vcsl/Idiophones/Plucked Idiophones/Kalimba, Kenya', r'', [], 2, (0, 127), 3.5, 'hold', 64),
  ('rHarpa', 'Harpa de concerto (real)', 'Clássica', VSCO, 'vsco-2-ce/Strings/Harp', r'_mf', [], 3, (36, 96), 4, 'hold', 64),
  ('rOcarina', 'Ocarina (real)', 'Meditação', VCSL, 'vcsl/Aerophones/Edge-blown Aerophones/Ocarina, Typical', r'^(?!.*Releases).*SusVib', [], 3, (0, 127), 3, 'sus', 64),
  ('rFlauta', 'Flauta transversal (real)', 'Clássica', VSCO, 'vsco-2-ce/Woodwinds/Flute/susvib', r'', ['_1.wav'], 2, (0, 127), 3.5, 'sus', 64),
  # jazz / blues / reggae
  ('rPiano', 'Piano de cauda (real)', 'Teclas', VCSL, 'vcsl/Chordophones/Zithers/Grand Piano, Steinway B/Sus', r'_vl3_', ['rr1'], 4, (28, 100), 5, 'hold', 64),
  ('rVibra', 'Vibrafone (real)', 'Jazz', VCSL, 'vcsl/Idiophones/Struck Idiophones/Vibraphone/Soft Mallets', r'_v1_', [], 3, (0, 127), 4, 'hold', 64),
  ('rSax', 'Sax tenor (real)', 'Jazz', VCSL, 'vcsl/Aerophones/Reed Aerophones/Tenor Saxophone/Vibrato', r'', [], 2, (0, 127), 3, 'sus', 64),
  ('rTrompeteSurdina', 'Trompete com surdina harmon (real)', 'Jazz', VSCO, 'vsco-2-ce/Brass/Trumpet/harmonM-sus', r'_v1_', [], 3, (0, 127), 3, 'sus', 64),
  ('rGuitarraJazz', 'Guitarra jazz/reggae (real)', 'Jazz', FPG, 'dl/gtr', r'', [], 2, (0, 127), 3, 'hold', 64),
  ('rBaixo', 'Baixo elétrico (real)', 'Baixos', FPB, 'dl/bass', r'', [], 3, (0, 127), 2.5, 'hold', 64),
  ('rContrabaixo', 'Contrabaixo pizzicato (real)', 'Baixos', VSCO, 'vsco-2-ce/Strings/Solo Contrabass/Pizz', r'_v1_rr1', [], 3, (0, 127), 2.5, 'hold', 64),
  ('rGaita', 'Gaita de blues (real)', 'Blues', VCSL, 'vcsl/Aerophones/Free Aerophones/Harmonica-Hohner-Special20-C', r'^(?!.*Releases)(?!.*Soft)', [], 2, (0, 127), 2.5, 'sus', 64),
  ('rTrombone', 'Trombone (real)', 'Jazz', VSCO, 'vsco-2-ce/Brass/Tenor Trombone/sus', r'_v2_', [], 3, (0, 127), 3, 'sus', 64),
  # clássica / orquestra
  ('rViolino', 'Violino solo (real)', 'Clássica', VSCO, 'vsco-2-ce/Strings/Solo Violin/Arco Vib', r'_p\.wav', [], 2, (0, 127), 3.5, 'sus', 64),
  ('rCordas', 'Naipe de violinos (real)', 'Clássica', VSCO, 'vsco-2-ce/Strings/Violin Section/susVib', r'_v1', [], 2, (0, 127), 4, 'sus', 64),
  ('rCello', 'Violoncelos (real)', 'Clássica', VSCO, 'vsco-2-ce/Strings/Cello Section/susvib', r'_v1_', [], 2, (0, 127), 4, 'sus', 64),
  ('rPizz', 'Cordas pizzicato (real)', 'Clássica', VSCO, 'vsco-2-ce/Strings/Violin Section/Pizz', r'_v1_rr1', [], 2, (0, 127), 1.5, 'hold', 64),
  ('rClarinete', 'Clarinete (real)', 'Clássica', VSCO, 'vsco-2-ce/Woodwinds/Clarinet/susLong', r'_v2_', [], 3, (0, 127), 3, 'sus', 64),
  ('rOboe', 'Oboé (real)', 'Clássica', VSCO, 'vsco-2-ce/Woodwinds/Oboe/Vib', r'_v1_', [], 2, (0, 127), 3, 'sus', 64),
  ('rTrompa', 'Trompa (real)', 'Clássica', VSCO, 'vsco-2-ce/Brass/F Horn/sus', r'_v2_', [], 3, (0, 127), 3.5, 'sus', 64),
  ('rMarimba', 'Marimba (real)', 'Percussão afinada', VCSL, 'vcsl/Idiophones/Struck Idiophones/Marimba', r'_med_', [], 3, (0, 127), 2, 'hold', 64),
  ('rGlock', 'Glockenspiel (real)', 'Percussão afinada', VCSL, 'vcsl/Idiophones/Struck Idiophones/Glockenspiel', r'_loud_', [], 2, (0, 127), 3, 'hold', 64),
  ('rCravo', 'Cravo (real)', 'Clássica', VCSL, 'vcsl/Chordophones/Zithers/Harpsichord, English', r'^Sustains', ['rr1', 'v1', '8'], 4, (36, 90), 3, 'hold', 64),
]

# efeitos pontuais (one-shots): id, nome, ícone, grupo, fonte, arquivo, duração máx.
FX = [
  ('sGongo', 'Gongo real', '🔔', 'Meditação', VCSL, 'vcsl/Idiophones/Struck Idiophones/Gong 1/gong_mf.wav', 14),
  ('sGongoSuave', 'Gongo real (suave)', '🔔', 'Meditação', VCSL, 'vcsl/Idiophones/Struck Idiophones/Gong 1/gong_p.wav', 12),
  ('sGongoRolo', 'Gongo em rufo (crescendo)', '🌀', 'Meditação', VSCO, 'vsco-2-ce/VSCO 1 Percussion/varMetal/Gong/gong_roll_long_f.wav', 14),
  ('sSinoNepal1', 'Sino nepalês 1', '🛎️', 'Meditação', VCSL, 'vcsl/Idiophones/Struck Idiophones/Hand Bells, Nepalese/HB_1.wav', 8),
  ('sSinoNepal2', 'Sino nepalês 2', '🛎️', 'Meditação', VCSL, 'vcsl/Idiophones/Struck Idiophones/Hand Bells, Nepalese/HB_2.wav', 8),
  ('sSinoNepal3', 'Sino nepalês 3', '🛎️', 'Meditação', VCSL, 'vcsl/Idiophones/Struck Idiophones/Hand Bells, Nepalese/HB_3.wav', 8),
  ('sSinosNepalLongo', 'Sinos nepaleses (sequência)', '🛎️', 'Meditação', VSCO, 'vsco-2-ce/Miscellania Raw/Misc 2/NepaleseBells/fx_long_1_main.wav', 12),
  ('sTingsha', 'Tingsha / címbalos de dedo', '🎶', 'Meditação', VCSL, 'vcsl/Idiophones/Struck Idiophones/Finger Cymbals/Fing_Cymb.wav', 8),
  ('sSinoTubular', 'Sino tubular grave', '🛕', 'Meditação', VCSL, 'vcsl/Idiophones/Struck Idiophones/Tubular Bells 1/chimes_C3_f_rr1.wav', 10),
  ('sTaca', 'Taça de cristal (friccionada)', '🥂', 'Meditação', VCSL, 'vcsl/Idiophones/Friction Idiophones/Wine Glasses/Sustains/Slow/glass1_D#4_Slow_1_Main.wav', 10),
  ('sVibArco', 'Vibrafone com arco (nota longa)', '✨', 'Meditação', VCSL, 'vcsl/Idiophones/Struck Idiophones/Vibraphone/Bowed/Vibes_bowed_D4_rr1_Main.wav', 10),
  ('sDidgDrone', 'Didgeridoo (drone)', '🪵', 'Meditação', VCSL, 'vcsl/Aerophones/Lip Aerophones/Didgeridoo/Didgeridoo1_Sus2_Main.wav', 10),
  ('sDidgFrase', 'Didgeridoo (frase rítmica)', '🪵', 'Meditação', VCSL, 'vcsl/Aerophones/Lip Aerophones/Didgeridoo/Didgeridoo1_Phrase1_Main.wav', 10),
  ('sCarrilhao', 'Carrilhão de vento (mark tree)', '🎐', 'Meditação', VCSL, 'vcsl/Idiophones/Struck Idiophones/Mark Trees/Legacy/windchimes_slowAsc1.wav', 8),
  ('sBellTree', 'Árvore de sinos', '🎐', 'Transições', VCSL, 'vcsl/Idiophones/Struck Idiophones/Bell Tree/Stroke/BellTree_Stroke_1_Mid.wav', 6),
  ('sGlockGliss', 'Glissando de glockenspiel', '🌟', 'Transições', VSCO, 'vsco-2-ce/Miscellania Raw/Misc 2/glock_glisses/glock_fx_up_pentatonic_med_01.wav', 6),
  ('sPratoSwell', 'Prato em crescendo (swell)', '📈', 'Transições', VCSL, 'vcsl/Idiophones/Struck Idiophones/Suspended Cymbal 1/susCymb1_cresc_4s.wav', 8),
  ('sPratoArco', 'Prato com arco (etéreo)', '🌫️', 'Transições', VCSL, 'vcsl/Idiophones/Struck Idiophones/Suspended Cymbal 1/susCymb1_bow_13.wav', 10),
  ('sTimpRolo', 'Rufo de tímpano', '🥁', 'Transições', VSCO, 'vsco-2-ce/Percussion/Timpani/Rolls/Timpani1_Roll_v3_rr1_Sum.wav', 8),
  ('sBumboRolo', 'Rufo de bumbo sinfônico', '🌩️', 'Transições', VCSL, 'vcsl/Membranophones/Struck Membranophones/Bass Drum 2/bassdrum_cresc_med.wav', 8),
  ('sOceanDrum', 'Ocean drum (ondas)', '🌊', 'Natureza', VCSL, 'vcsl/Membranophones/Other Membranophones/Ocean Drum/OceanDrum_Sus_1_Mid.wav', 12),
]

# peças de percussão real: nome → lista de arquivos (variações)
KIT = {
  'rKick': ['vcsl/Membranophones/Struck Membranophones/Bass Drum 1/BDrumNew_hit_v5_rr1_Sum.wav', 'vcsl/Membranophones/Struck Membranophones/Bass Drum 1/BDrumNew_hit_v5_rr2_Sum.wav'],
  'rSnare': ['vcsl/Membranophones/Struck Membranophones/Snare Drum, Modern 1/Snare2_HitSN_v5_rr1_Mid.wav', 'vcsl/Membranophones/Struck Membranophones/Snare Drum, Modern 1/Snare2_HitSN_v5_rr2_Mid.wav'],
  'rRim': ['vcsl/Membranophones/Struck Membranophones/Snare Drum, Modern 1/Snare2_stick_v1_rr1_Mid.wav', 'vcsl/Membranophones/Struck Membranophones/Snare Drum, Modern 1/Snare2_stick_v1_rr2_Mid.wav'],
  'rHat': ['vcsl/Idiophones/Struck Idiophones/Hi-Hat Cymbal/HiHat_HitC_v2_rr1_Mid.wav', 'vcsl/Idiophones/Struck Idiophones/Hi-Hat Cymbal/HiHat_HitC_v2_rr2_Mid.wav'],
  'rHatO': ['vcsl/Idiophones/Struck Idiophones/Hi-Hat Cymbal/HiHat_HitO_rr1_Mid.wav'],
  'rRide': ['vcsl/Idiophones/Struck Idiophones/Suspended Cymbal 1/susCymb1_hit_stick_mp1.wav'],
  'rConga': ['vcsl/Membranophones/Struck Membranophones/Conga/Conga_HitN_v2_rr1_Sum.wav', 'vcsl/Membranophones/Struck Membranophones/Conga/Conga_HitN_v2_rr2_Sum.wav'],
  'rCongaG': ['vcsl/Membranophones/Struck Membranophones/Conga/Tumba_HitN_v2_rr1_Sum.wav', 'vcsl/Membranophones/Struck Membranophones/Conga/Tumba_HitN_v2_rr2_Sum.wav'],
  'rBongo': ['vcsl/Membranophones/Struck Membranophones/Bongos/BongoH_Hit1_v2_rr1_Mid.wav', 'vcsl/Membranophones/Struck Membranophones/Bongos/BongoH_Hit1_v2_rr2_Mid.wav'],
  'rBongoG': ['vcsl/Membranophones/Struck Membranophones/Bongos/BongoL_Hit1_v2_rr1_Mid.wav', 'vcsl/Membranophones/Struck Membranophones/Bongos/BongoL_Hit1_v2_rr2_Mid.wav'],
  'rDarbDum': ['vcsl/Membranophones/Struck Membranophones/Darbuka/Darbuka_1_hit_vl2_rr1.wav', 'vcsl/Membranophones/Struck Membranophones/Darbuka/Darbuka_1_hit_vl2_rr2.wav'],
  'rDarbTek': ['vcsl/Membranophones/Struck Membranophones/Darbuka/Darbuka_3_hit_vl2_rr1.wav', 'vcsl/Membranophones/Struck Membranophones/Darbuka/Darbuka_3_hit_vl2_rr2.wav'],
  'rFrame': ['vcsl/Membranophones/Struck Membranophones/Frame Drum/HDrumL_Hit_v3_rr1_Sum.wav', 'vcsl/Membranophones/Struck Membranophones/Frame Drum/HDrumL_Hit_v3_rr2_Sum.wav'],
  'rFrameM': ['vcsl/Membranophones/Struck Membranophones/Frame Drum/HDrumS_HitMuted_v2_rr1_Sum.wav', 'vcsl/Membranophones/Struck Membranophones/Frame Drum/HDrumS_HitMuted_v2_rr2_Sum.wav'],
  'rCajon': ['vcsl/Idiophones/Struck Idiophones/Cajon/Cajon_hit1_f_rr1.wav', 'vcsl/Idiophones/Struck Idiophones/Cajon/Cajon_hit1_f_rr2.wav'],
  'rCajonS': ['vcsl/Idiophones/Struck Idiophones/Cajon/Cajon_hit3_f_rr1.wav', 'vcsl/Idiophones/Struck Idiophones/Cajon/Cajon_hit3_f_rr2.wav'],
  'rShaker': ['vcsl/Idiophones/Struck Idiophones/Shaker, Small/Mid_ShakerDouble_Down_rr1.wav', 'vcsl/Idiophones/Struck Idiophones/Shaker, Small/Mid_ShakerDouble_Up_rr1.wav'],
  'rTamb': ['vcsl/Idiophones/Struck Idiophones/Tambourine 1/Tamb1_Hit_v1_rr1_Mid.wav', 'vcsl/Idiophones/Struck Idiophones/Tambourine 1/Tamb1_Hit_v2_rr1_Mid.wav'],
  'rTriang': ['vcsl/Idiophones/Struck Idiophones/Triangles/Legacy/3/triangle3_hit_mp.wav'],
  'rClaves': ['vcsl/Idiophones/Struck Idiophones/Claves/Claves1_Hit_v2_rr1_Mid.wav'],
  'rCowbell': ['vcsl/Idiophones/Struck Idiophones/Cowbells/Cowbell1_Normal_v2_rr1_Mid.wav'],
  'rWood': ['vcsl/Idiophones/Struck Idiophones/Woodblock/wood_click_f_rr1.wav', 'vcsl/Idiophones/Struck Idiophones/Woodblock/wood_click_f_rr2.wav'],
  'rLog': ['vcsl/Idiophones/Struck Idiophones/Slit Drum/LogDrumLo_MedM_v2_rr1_Sum.wav'],
  'rLogH': ['vcsl/Idiophones/Struck Idiophones/Slit Drum/LogDrumHi_MedM_v2_rr1_Sum.wav'],
}


def decode(path):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32).copy()


def trim(x, dur, mode):
    pk = np.max(np.abs(x)) or 1
    idx = np.nonzero(np.abs(x) > pk * 0.01)[0]
    start = max(0, (idx[0] if len(idx) else 0) - int(0.004 * SR))
    x = x[start:start + int(dur * SR)]
    # corta silêncio final
    env = np.abs(x)
    idx = np.nonzero(env > pk * 0.0015)[0]
    if len(idx): x = x[: idx[-1] + int(0.05 * SR)]
    n = len(x)
    fade = int(min(n * 0.35 if mode == 'hold' else 0.25 * SR, n * 0.5))
    if fade > 8: x[-fade:] *= np.linspace(1, 0, fade) ** 2
    x[: int(0.002 * SR)] *= np.linspace(0, 1, int(0.002 * SR))
    return x


def pitch(x):
    seg = x[int(0.12 * SR): int(0.52 * SR)]
    if len(seg) < 4096: seg = x[: 16384]
    seg = seg - seg.mean()
    if np.max(np.abs(seg)) < 1e-4: return None
    n = 1 << int(np.ceil(np.log2(len(seg) * 2)))
    f = np.fft.rfft(seg * np.hanning(len(seg)), n)
    ac = np.fft.irfft(np.abs(f) ** 2)[: len(seg)]
    ac /= ac[0] or 1
    lo, hi = int(SR / 2000), int(SR / 30)
    a = ac[lo:hi]
    if not len(a): return None
    best = np.max(a)
    if best < 0.3: return None
    k = np.nonzero(a > best * 0.88)[0][0]
    # refina até o pico local
    while k + 1 < len(a) and a[k + 1] > a[k]: k += 1
    lag = k + lo
    return 69 + 12 * np.log2(SR / lag / 440)


def enc(x, out, kbps, gain):
    os.makedirs(os.path.dirname(out), exist_ok=True)
    y = np.clip(x * gain, -1, 1).astype(np.float32)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', f'{kbps}k', out], input=y.tobytes(), check=True)


def rms_gain(x, target=0.16):
    seg = x[: int(0.8 * SR)]
    r = float(np.sqrt(np.mean(seg ** 2))) or 1e-6
    g = target / r
    pk = float(np.max(np.abs(x))) or 1e-6
    return min(g, 0.95 / pk)


def note_of(path):
    m = list(NOTE_RE.finditer(os.path.basename(path)))
    if not m: return None
    m = m[-1] if len(m) == 1 else m[0]
    n = PC[m.group(1)] + (1 if m.group(2) == '#' else -1 if m.group(2) == 'b' else 0)
    return n + 12 * (int(m.group(3)) + 1)  # C4 = 60


manifest = {'inst': {}, 'fx': {}, 'kit': {}, 'files': []}
for (iid, name, fam, src, d, flt, prefs, step, rng_, dur, mode, kbps) in INST:
    root = os.path.join(SRC, d)
    files = []
    for dp, _, fs in os.walk(root):
        for f in fs:
            if not f.lower().endswith(('.wav', '.flac')): continue
            p = os.path.join(dp, f)
            if flt and not re.search(flt, os.path.relpath(p, root)): continue
            n = note_of(p)
            if n is None: continue
            files.append((n, p))
    if iid == 'rBaixo':  # nomes só com a classe da nota: E (28) até D# (39)
        files = []
        for f in os.listdir(os.path.join(root, 'FingerBassYR SFZ+FLAC-20190930/samples/finger')):
            nm = f[:-5]; pc = PC[nm[0]] + (1 if '#' in nm else 0)
            files.append((28 + (pc - 4) % 12, os.path.join(root, 'FingerBassYR SFZ+FLAC-20190930/samples/finger', f)))
    by = {}
    for n, p in sorted(files):
        score = sum((10 - i) for i, s in enumerate(prefs) if s in os.path.basename(p))
        if n not in by or score > by[n][0]: by[n] = (score, p)
    # decodifica e vota a convenção de oitava com detecção de altura
    votes = []
    cand = {}
    for n, (_, p) in by.items():
        x = decode(p)
        cand[n] = (p, x)
        est = pitch(x)
        if est is not None:
            off = round((est - n) / 12) * 12
            if abs(est - n - off) < 0.7: votes.append(off)
    off = max(set(votes), key=votes.count) if votes else 0
    if iid == 'rBaixo': off = 0
    notes = sorted(cand)
    chosen, last = [], -99
    for n in notes:
        rn = n + off
        if not (rng_[0] <= rn <= rng_[1]): continue
        if rn - last >= step: chosen.append(n); last = rn
    entry = {'name': name, 'fam': fam, 'mode': mode, 'notes': [], 'off': off, 'votes': len(votes), 'of': len(by)}
    for n in chosen:
        p, x = cand[n]
        y = trim(x, dur, mode)
        rn = n + off
        out = os.path.join(OUT, iid, f'{rn}.mp3')
        enc(y, out, kbps, rms_gain(y))
        entry['notes'].append(rn)
        manifest['files'].append({'file': f'samples/{iid}/{rn}.mp3', 'src': src[0], 'url': src[1], 'orig': os.path.relpath(p, SRC)})
    manifest['inst'][iid] = entry
    print(iid, 'oitava', off, f'votos {votes.count(off)}/{len(votes)}', 'notas', entry['notes'], flush=True)

for (fid, name, icon, grp, src, rel, dur) in FX:
    x = decode(os.path.join(SRC, rel))
    y = trim(x, dur, 'hold')
    out = os.path.join(OUT, 'fx', fid + '.mp3')
    pk = float(np.max(np.abs(y))) or 1
    enc(y, out, 80, 0.89 / pk)
    manifest['fx'][fid] = {'name': name, 'icon': icon, 'group': grp, 'dur': round(len(y) / SR, 2)}
    manifest['files'].append({'file': f'samples/fx/{fid}.mp3', 'src': src[0], 'url': src[1], 'orig': rel})
    print(fid, round(len(y) / SR, 1), 's', flush=True)

for kid, rels in KIT.items():
    manifest['kit'][kid] = len(rels)
    for i, rel in enumerate(rels):
        x = decode(os.path.join(SRC, rel))
        y = trim(x, 1.6 if kid not in ('rRide', 'rTriang', 'rHatO', 'rCowbell') else 3, 'hold')
        out = os.path.join(OUT, 'kit', f'{kid}_{i}.mp3')
        pk = float(np.max(np.abs(y))) or 1
        enc(y, out, 64, 0.89 / pk)
        manifest['files'].append({'file': f'samples/kit/{kid}_{i}.mp3', 'src': VCSL[0], 'url': VCSL[1], 'orig': rel})
    print(kid, len(rels), flush=True)

with open(os.path.join(OUT, 'manifest.json'), 'w') as f:
    json.dump(manifest, f, ensure_ascii=False, indent=1)
