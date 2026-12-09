#!/usr/bin/env python3
"""v1.18 — instrumentos do mundo a partir de bibliotecas CC0 (FreePats, NeoSoundFonts, sfzinstruments, VCSL, euterpea).
Uso: python3 -I build_world.py <pasta_fontes> <saida_samples>
Notas: tiradas do nome do arquivo (C#4, ab4, 072, _p070_) e conferidas por detecção de altura (corrige a oitava)."""
import json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sampler_lib import decode, trim, pitch, enc, rms_gain, PC

SRC, OUT = sys.argv[1], sys.argv[2]
S = {
  'hang': ('FreePats — Hang em ré menor (Mar, gravação de Gonzalo e Roberto)', 'https://github.com/freepats/hang-D-minor'),
  'patt': ('pattingthestar (Freesound, CC0) — conversão de Yingchun Soul / NeoSoundFonts', 'https://github.com/NeoSoundFonts/pattingthestar-instruments'),
  'kora': ('Simone Piervergili — SP Kora (NeoSoundFonts)', 'https://github.com/NeoSoundFonts/SP-Kora'),
  'flute': ('Simone Piervergili — SP Bamboo Flute (NeoSoundFonts)', 'https://github.com/NeoSoundFonts/SP-Bamboo-Flute'),
  'oohs': ('Simone Piervergili — Voice Oohs (NeoSoundFonts)', 'https://github.com/NeoSoundFonts/SimonePiervergili-VoiceOohs'),
  'erhu': ('sfzinstruments — Aliexpress Erhu', 'https://github.com/sfzinstruments/aliexpress-erhu'),
  'cith': ('sfzinstruments — Cithara Barbarica', 'https://github.com/sfzinstruments/cithara-barbarica'),
  'harm': ('donyaquick (Freesound 330410, CC0) — Euterpea Harmonium', 'https://github.com/evanyerburgh/euterpea-harmonium'),
  'bag': ('FreePats — Bagpipe in G (Gilles Sadowski)', 'https://github.com/freepats/bagpipe'),
  'acc': ('FreePats — Button Accordion HN (Jeff Stauffer)', 'https://github.com/freepats/button-accordion-HN'),
  'uke': ('FreePats — Ukulele (Mateusz Dąbrowski)', 'https://github.com/freepats/ukulele1'),
  'nyl': ('FreePats — Spanish Classical Guitar', 'https://github.com/freepats/spanish-classical-guitar'),
  'newage': ('FreePats — New Age', 'https://github.com/freepats/new-age'),
  'bowed': ('FreePats — Synth Pad Bowed', 'https://github.com/freepats/synth-pad-bowed'),
  'choir': ('FreePats — Synth Pad Choir', 'https://github.com/freepats/synth-pad-choir'),
  'rhodes': ('Discord SFZ GM Bank — jRhodes GM (Jeff Learman)', 'https://github.com/sfzinstruments/Discord-SFZ-GM-Bank'),
  'vcsl': ('VCSL — Versilian Community Sample Library (Versilian Studios / Sam Gossner)', 'https://github.com/sgossner/VCSL'),
}
V = 'vcsl/'
# id, nome, família, fonte, pasta, filtro, preferências, passo, faixa, duração, modo
INST = [
  ('rHang', 'Handpan / hang (real)', 'Meditação', 'hang', 'world/freepats_hang-D-minor/samples', r'', ['_03', '_02', '_04'], 1, (0, 127), 5, 'hold'),
  ('rBansuri', 'Bansuri (real)', 'Indiano', 'patt', 'world/sf2x/BansuriRaw', r'L\.wav$', [], 1, (0, 127), 4.5, 'sus'),
  ('rDizi', 'Dizi / qudi — flauta chinesa (real)', 'Chinês', 'patt', 'world/sf2x/QudiRaw', r'L\.wav$', [], 1, (0, 127), 4, 'sus'),
  ('rXiao', 'Xiao — flauta vertical chinesa (real)', 'Chinês', 'patt', 'world/sf2x/Beixiao-Raw', r'L\.wav$', [], 1, (0, 127), 4.5, 'sus'),
  ('rTaisho', 'Taishōgoto — cítara japonesa (real)', 'Japonês', 'patt', 'world/sf2x/TaishoKoto', r'L\.wav$', [], 1, (0, 127), 3, 'hold'),
  ('rKhim', 'Khim — saltério tailandês (real)', 'Asiático', 'patt', 'world/sf2x/Khim', r'L\.wav$', [], 2, (0, 127), 4, 'hold'),
  ('rFlautaPa', 'Flauta de pã (real)', 'Andino', 'patt', 'world/sf2x/PanFlute', r'L\.wav$', [], 1, (0, 127), 4, 'sus'),
  ('rKora', 'Kora (real)', 'Africano', 'kora', 'world/NeoSoundFonts_SP-Kora/samples', r'^Kora (C3|F#2|2 0\d\d\.)', [], 1, (0, 127), 4, 'hold'),
  ('rFlautaBambu', 'Flauta de bambu (real)', 'Meditação', 'flute', 'world/NeoSoundFonts_SP-Bamboo-Flute/samples', r'^BambooFlute \d{3}L', [], 1, (0, 127), 4, 'sus'),
  ('rCoroVoz', 'Coro "ooh" (voz real)', 'Vozes', 'oohs', 'world/NeoSoundFonts_SimonePiervergili-VoiceOohs/samples', r'rr1', [], 1, (0, 127), 4, 'sus'),
  ('rErhu', 'Erhu (real)', 'Chinês', 'erhu', 'world/sfzinstruments_aliexpress-erhu/Samples/sus', r'rr1', [], 2, (0, 127), 3.5, 'sus'),
  ('rLira', 'Lira medieval (real)', 'Celta', 'cith', 'world/sfzinstruments_cithara-barbarica/Samples/finger', r'rr1', [], 1, (0, 127), 4, 'hold'),
  ('rHarmonio', 'Harmônio (real)', 'Indiano', 'harm', 'world/evanyerburgh_euterpea-harmonium/euterpea harmonium/Samples', r'^Harmonium_[A-G]', [], 2, (0, 127), 4.5, 'sus'),
  ('rGaitaFoles', 'Gaita de foles (real)', 'Celta', 'bag', 'world/freepats_bagpipe/samples', r'^[A-G]#?\d_31', [], 1, (0, 127), 3.5, 'sus'),
  ('rSanfona', 'Sanfona / acordeão (real)', 'Brasileiro', 'acc', 'world/freepats_button-accordion-HN', r'^Button Accordion', [], 1, (0, 127), 3.5, 'sus'),
  ('rUkulele', 'Ukulele (real)', 'Acústico', 'uke', 'world/freepats_ukulele1/samples', r'^[A-G]', [], 1, (0, 127), 3, 'hold'),
  ('rViolaoNylon', 'Violão nylon (real)', 'Acústico', 'nyl', 'world/freepats_spanish-classical-guitar/samples', r'', [], 2, (0, 127), 3.5, 'hold'),
  ('rRhodes', 'Piano elétrico Rhodes (real)', 'Teclas', 'rhodes', 'gmb/Discord GM/Melodic/005-Electric Piano 1', r'', [], 1, (0, 127), 5, 'hold'),
  ('rPadNewAge', 'Pad new age (amostrado)', 'Pads', 'newage', 'world/freepats_new-age/samples', r'', [], 1, (0, 127), 6, 'sus'),
  ('rPadArco', 'Pad com arco (amostrado)', 'Pads', 'bowed', 'world/freepats_synth-pad-bowed/samples', r'L\.flac$', [], 2, (0, 127), 6, 'sus'),
  ('rPadCoral', 'Pad coral (amostrado)', 'Pads', 'choir', 'world/freepats_synth-pad-choir/samples', r'', [], 1, (0, 127), 6, 'sus'),
  ('rDanTranh', 'Đàn tranh — cítara vietnamita (real)', 'Asiático', 'vcsl', V + 'Chordophones/Zithers/Dan Tranh/Normal', r'_mf_1', [], 2, (0, 127), 4, 'hold'),
  ('rBalafon', 'Balafon (real)', 'Africano', 'vcsl', V + 'Idiophones/Struck Idiophones/Balafon/Traditional Mallet', r'_vl2_rr1', [], 1, (0, 127), 2, 'hold'),
  ('rHarpaCelta', 'Harpa celta (real)', 'Celta', 'vcsl', V + 'Chordophones/Composite Chordophones/Folk Harp', r'_v2_', [], 2, (0, 127), 4, 'hold'),
  ('rFlautaDoce', 'Flauta doce / tin whistle (real)', 'Celta', 'vcsl', V + 'Aerophones/Edge-blown Aerophones/Baroque Soprano Recorder/Sustain', r'rr1', [], 1, (0, 127), 3, 'sus'),
  ('rOrgaoTubos', 'Órgão de tubos (real)', 'Sacro', 'vcsl', V + 'Aerophones/Edge-blown Aerophones/Pipe Organ/Quiet', r'rr1', [], 2, (0, 127), 4.5, 'sus'),
]
KIT = {  # peças: nome → arquivos (variações)
  'rPandG': ['world/NasreddinHodja_musescore-pandeiro-kit/hits/grave_03.wav', 'world/NasreddinHodja_musescore-pandeiro-kit/hits/grave_04.wav'],
  'rPandA': ['world/NasreddinHodja_musescore-pandeiro-kit/hits/grave_abafado_05.wav', 'world/NasreddinHodja_musescore-pandeiro-kit/hits/grave_seco_05.wav'],
  'rPandP': ['world/NasreddinHodja_musescore-pandeiro-kit/hits/platinela_03.wav', 'world/NasreddinHodja_musescore-pandeiro-kit/hits/platinela_04.wav'],
  'rPandT': ['world/NasreddinHodja_musescore-pandeiro-kit/hits/tapa_03.wav', 'world/NasreddinHodja_musescore-pandeiro-kit/hits/tapa_04.wav'],
}
KIT_SRC = ('NasreddinHodja — pandeiro de couro', 'https://github.com/NasreddinHodja/musescore-pandeiro-kit')

LET = re.compile(r'(?<![A-Za-z])([A-Ga-g])(#|b)?(-?\d)(?!\d)')
def note_of(f):
    m = re.search(r'_p(\d{3})_', f)
    if m: return int(m.group(1))
    m = LET.search(f)
    if m: return PC[m.group(1).upper()] + (1 if m.group(2) == '#' else -1 if m.group(2) == 'b' else 0) + 12 * (int(m.group(3)) + 1)
    m = re.search(r'(?<!\d)(\d{3})(?!\d)', f)
    return int(m.group(1)) if m else None

man = {'inst': {}, 'kit': {}, 'files': []}
only = set(sys.argv[3].split(',')) if len(sys.argv) > 3 else None
for iid, name, fam, sk, d, flt, prefs, step, rng_, dur, mode in INST:
    if only and iid not in only: continue
    root = os.path.join(SRC, d)
    by = {}
    for f in sorted(os.listdir(root)):
        if not f.lower().endswith(('.wav', '.flac')) or (flt and not re.search(flt, f)): continue
        n = note_of(f)
        if n is None: continue
        sc = sum((10 - i) for i, s in enumerate(prefs) if s in f)
        if n not in by or sc > by[n][0]: by[n] = (sc, os.path.join(root, f))
    votes, cand = [], {}
    for n, (_, p) in by.items():
        try: x = decode(p)
        except Exception: print('  ignorado (não decodifica):', os.path.basename(p)); continue
        cand[n] = (p, x); est = pitch(x)
        if est is not None:
            off = round((est - n) / 12) * 12
            if abs(est - n - off) < 0.7: votes.append(off)
    off = max(set(votes), key=votes.count) if votes else 0
    chosen, last = [], -99
    for n in sorted(cand):
        rn = n + off
        if rng_[0] <= rn <= rng_[1] and rn - last >= step: chosen.append(n); last = rn
    entry = {'name': name, 'fam': fam, 'mode': mode, 'notes': []}
    for n in chosen:
        p, x = cand[n]; y = trim(x, dur, mode); rn = n + off
        enc(y, os.path.join(OUT, iid, f'{rn}.mp3'), 64, rms_gain(y))
        entry['notes'].append(rn)
        man['files'].append({'file': f'samples/{iid}/{rn}.mp3', 'src': S[sk][0], 'url': S[sk][1], 'orig': os.path.relpath(p, SRC)})
    man['inst'][iid] = entry
    print(iid, 'oitava', off, f'votos {votes.count(off)}/{len(votes)} de {len(by)}', entry['notes'], flush=True)

if not only:
    import numpy as np
    for kid, rels in KIT.items():
        man['kit'][kid] = len(rels)
        for i, rel in enumerate(rels):
            x = decode(os.path.join(SRC, rel)); y = trim(x, 1.2, 'hold'); pk = float(np.max(np.abs(y))) or 1
            enc(y, os.path.join(OUT, 'kit', f'{kid}_{i}.mp3'), 64, 0.89 / pk)
            man['files'].append({'file': f'samples/kit/{kid}_{i}.mp3', 'src': KIT_SRC[0], 'url': KIT_SRC[1], 'orig': rel})
        print(kid, len(rels))
json.dump(man, open(os.path.join(OUT, 'manifest-world.json' if not only else 'manifest-world-part.json'), 'w'), ensure_ascii=False, indent=1)
