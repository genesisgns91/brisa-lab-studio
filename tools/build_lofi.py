#!/usr/bin/env python3
"""v1.30 — kits de bateria lo-fi / boom bap / jazzhop a partir de bibliotecas CC0.
Fontes (CC0 1.0): sfzinstruments/virtuosity_drums (microfone "lofi" e microfone do bumbo)
e sfzinstruments/karoryfer.big-rusty-drums (Karoryfer Samples).
Uso: python3 -I build_lofi.py <pasta_com_os_dois_repos> <saida_samples>"""
import glob, json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sampler_lib import decode, trim, enc
import numpy as np

SRC, OUT = sys.argv[1], sys.argv[2]
V = ('Virtuosity Drums (sfzinstruments, CC0 1.0)', 'https://github.com/sfzinstruments/virtuosity_drums')
K = ('Karoryfer Samples — Big Rusty Drums (CC0 1.0)', 'https://github.com/sfzinstruments/karoryfer.big-rusty-drums')

def vl_pick(pattern, frac, n=2):
    """Escolhe n arquivos de uma mesma camada de força (fração do máximo)."""
    files = glob.glob(os.path.join(SRC, pattern))
    vls = sorted({int(re.search(r'_[vd]l(\d+)', f).group(1)) for f in files})
    target = vls[max(0, min(len(vls) - 1, round(frac * (len(vls) - 1))))]
    same = sorted(f for f in files if re.search(rf'_[vd]l{target}(_|\.)', f))
    if len(same) < n:  # sem round robin: usa camadas vizinhas
        i = vls.index(target); same = [sorted(f for f in files if re.search(rf'_[vd]l{v}(_|\.)', f))[0] for v in vls[max(0, i - n + 1): i + 1]]
    return same[:n]

vd = 'virtuosity_drums/Samples/'
kd = 'karoryfer.big-rusty-drums/Samples/'
KIT = {
  # Virtuosity, microfone "lofi" (já vem com som abafado de gravação antiga)
  'rLKick':   (V, vd + 'lofi/kick/lofi_kick_snoff_*', 0.8, 2, 0.9),
  'rLKickP':  (V, vd + 'kickmic/kick/kickmic_kick_snoff_*', 0.85, 2, 0.9),
  'rLSnare':  (V, vd + 'lofi/snare/lofi_snare_center_*', 0.72, 2, 0.8),
  'rLSnareM': (V, vd + 'lofi/snare/lofi_snare_muted_*', 0.75, 2, 0.6),
  'rLRim':    (V, vd + 'lofi/snare/lofi_snare_crossstick_*', 0.75, 2, 0.5),
  'rLRimS':   (V, vd + 'lofi/snare/lofi_snare_rimshot_*', 0.6, 1, 0.7),
  'rLHat':    (V, vd + 'lofi/hh/lofi_hh_closed_*', 0.66, 2, 0.4),
  'rLHatH':   (V, vd + 'lofi/hh/lofi_hh_half_*', 0.66, 1, 0.7),
  'rLHatO':   (V, vd + 'lofi/hh/lofi_hh_open_*', 0.66, 1, 1.4),
  'rLHatP':   (V, vd + 'lofi/hh/lofi_hh_pedal_*', 0.7, 1, 0.4),
  'rLRide':   (V, vd + 'lofi/ride/lofi_ride_ride_*', 0.6, 1, 2.0),
  'rLTom':    (V, vd + 'lofi/ltom/lofi_ltom_center_*', 0.7, 1, 1.0),
  'rLTomH':   (V, vd + 'lofi/htom/lofi_htom_center_*', 0.7, 1, 0.9),
  # Karoryfer Big Rusty Drums (bumbo 24", caixa 14", escovinhas)
  'rBKick':   (K, kd + 'kick_24/kick/kick/k_vl*', 0.75, 2, 0.9),
  'rBSnare':  (K, kd + 'snare_14/center/top/sn_center_*', 0.75, 2, 0.8),
  'rBSide':   (K, kd + 'snare_14/sidestick/top/*', 0.75, 2, 0.5),
  'rBBrush':  (K, kd + 'snare_14/brush/top/sn_b_*', 0.75, 2, 0.7),
  'rBStir':   (K, kd + 'snare_14/bstir/top/*', 0.5, 1, 1.6),
  'rBHat':    (K, kd + 'hihat_14/cl/cl/*', 0.7, 2, 0.4),
  'rBHatB':   (K, kd + 'hihat_14/cl_brush/cl/*', 0.7, 1, 0.4),
}
man = {'kit': {}, 'files': []}
os.makedirs(os.path.join(OUT, 'kit'), exist_ok=True)
for kid, (S, pat, frac, n, dur) in KIT.items():
    files = vl_pick(pat, frac, n)
    if not files: print('SEM ARQUIVOS', kid, pat); continue
    man['kit'][kid] = len(files)
    for i, p in enumerate(files):
        x = decode(p); y = trim(x, dur, 'hold'); pk = float(np.max(np.abs(y))) or 1
        enc(y, os.path.join(OUT, 'kit', f'{kid}_{i}.mp3'), 64, 0.89 / pk)
        man['files'].append({'file': f'samples/kit/{kid}_{i}.mp3', 'src': S[0], 'url': S[1], 'orig': os.path.relpath(p, SRC)})
    print(kid, len(files), [os.path.basename(f) for f in files], flush=True)
json.dump(man, open(os.path.join(OUT, 'manifest-lofi.json'), 'w'), ensure_ascii=False, indent=1)
