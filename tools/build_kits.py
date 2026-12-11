#!/usr/bin/env python3
"""Pacotes de bateria/percussão por estilo a partir de bibliotecas CC0 (sfzinstruments).
Uso: python3 -I build_kits.py <pacote> <pasta_com_os_repos> <saida_samples>
Pacotes: jazz (v1.31: jazz de café e bossa nova), retro (v1.32: trap/R&B e synthwave), cine (v1.33: ambiente e cinematográfico), reggae (v1.35: reggae e afrobeat), brasil (v1.36: samba, MPB e forró)."""
import glob, json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sampler_lib import decode, trim, enc
import numpy as np

PACK, SRC, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
V = ('Virtuosity Drums (sfzinstruments, CC0 1.0)', 'https://github.com/sfzinstruments/virtuosity_drums')
K = ('Karoryfer Samples — Big Rusty Drums (CC0 1.0)', 'https://github.com/sfzinstruments/karoryfer.big-rusty-drums')
VEL = re.compile(r'_(?:vl|dl|v)(\d+)(?=_|\.)')

def pick(pattern, frac, n=2):
    files = sorted(glob.glob(os.path.join(SRC, pattern)))
    if not files: return []
    vls = sorted({int(m.group(1)) for f in files if (m := VEL.search(os.path.basename(f)))})
    if not vls: return files[:n]
    target = vls[max(0, min(len(vls) - 1, round(frac * (len(vls) - 1))))]
    same = [f for f in files if (m := VEL.search(os.path.basename(f))) and int(m.group(1)) == target]
    if len(same) < n:
        i = vls.index(target)
        same = [next(f for f in files if (m := VEL.search(os.path.basename(f))) and int(m.group(1)) == v) for v in vls[max(0, i - n + 1): i + 1]]
    return same[:n]

vd, kd, pc = 'virtuosity_drums/Samples/', 'karoryfer.big-rusty-drums/Samples/', 'virtuosity_drums/Samples/perc/close/'
PACKS = {
  'jazz': {
    # bateria de jazz limpa (microfones de perto / ambiente)
    'rJKick':   (V, vd + 'kickmic/kick/kickmic_kick_snoff_*', 0.4, 2, 0.8),
    'rJSnare':  (V, vd + 'snaremic/snare/snaremic_snare_center_*', 0.45, 2, 0.7),
    'rJSide':   (V, vd + 'snaremic/snare/snaremic_snare_crossstick_*', 0.6, 2, 0.45),
    'rJRide':   (V, vd + 'oh/ride/oh_ride_ride_*', 0.5, 2, 2.4),
    'rJRideB':  (V, vd + 'oh/ride/oh_ride_bell_*', 0.5, 1, 2.0),
    'rJHatP':   (V, vd + 'oh/hh/oh_hh_pedal_*', 0.7, 2, 0.4),
    'rJHat':    (V, vd + 'oh/hh/oh_hh_closed_*', 0.5, 2, 0.4),
    'rBRideB':  (K, kd + 'ride_22/brush/cl/*', 0.6, 2, 1.8),
    # percussão brasileira e latina
    'rPCabasa': (V, pc + 'cabasa/*', 0.6, 2, 0.4),
    'rPGuiro':  (V, pc + 'guiro/Guiro_Fast_*', 0.5, 2, 0.5),
    'rPAgogoH': (V, pc + 'agogo/Agogo_High_*', 0.6, 1, 0.8),
    'rPAgogoL': (V, pc + 'agogo/Agogo_Low_*', 0.6, 1, 0.8),
    'rPTriM':   (V, pc + 'triangle/Triangle1_HitM_*', 0.6, 2, 0.3),
    'rPGanza':  (V, pc + 'shaker/LShaker_Shake1D_*', 0.5, 2, 0.35),
  },
  'retro': {
    # anos 80 / synthwave: bateria de sala grande (caixa com "gate"), tons enormes, prato de ataque
    'rSWKick':  (V, vd + 'room/kick/room_kick_snoff_*', 0.75, 2, 0.5, 'gate'),
    'rSWSnare': (V, vd + 'room/snare/room_snare_center_*', 0.8, 2, 0.34, 'gate'),
    'rSWTomH':  (V, vd + 'room/htom/room_htom_center_*', 0.75, 1, 0.8),
    'rSWTomL':  (V, vd + 'room/ltom/room_ltom_center_*', 0.75, 1, 1.0),
    'rSWCrash': (V, vd + 'room/crash/room_crash_crash_*', 0.6, 1, 3.0),
    # percussão de R&B / pop
    'rPTamb':   (V, pc + 'tambourine/Tamb1_Shake_*', 0.5, 2, 0.45),
    'rPCowbell':(V, pc + 'cowbell/Cowbell1_Normal_*', 0.6, 1, 0.5),
    'rPClaves': (V, pc + 'claves/Claves1_Hit_*', 0.6, 2, 0.3),
  },
  'reggae': {
    # reggae e afrobeat: caixa "rimshot" seca, chimbal meio aberto/aberto, bongôs, tumbadora e vibraslap
    'rRRim':    (V, vd + 'snaremic/snare/snaremic_snare_rimshot_*', 0.6, 2, 0.5),
    'rRHatH':   (V, vd + 'oh/hh/oh_hh_half_*', 0.55, 2, 0.45),
    'rRHatO':   (V, vd + 'oh/hh/oh_hh_open_*', 0.55, 2, 0.8),
    'rRBongoH': (V, pc + 'bongoh/BongoH_Hit1_*', 0.6, 2, 0.4),
    'rRBongoL': (V, pc + 'bongol/BongoL_Hit1_*', 0.6, 2, 0.45),
    'rRTumba':  (V, pc + 'tumba/Tumba_24_HitN_71_100*', 0.6, 2, 0.7),
    'rRVibra':  (V, pc + 'vibraslap/Vibraslap1_1_Hit_71_127*', 0.6, 1, 1.2),
  },
  'brasil': {
    # samba e forró: surdo (aberto e abafado), repique e zabumba
    'rSSurdo':  (K, kd + 'tom_22/center/oh/*', 0.8, 2, 1.6),
    'rSSurdoM': (K, kd + 'tom_22/center/cl/*', 0.7, 2, 0.35, 'gate'),
    'rSRepique':(K, kd + 'tom_18/rc/oh/*', 0.7, 2, 0.5),
    'rSZabumba':(K, kd + 'tom_22/mallet/cl/*', 0.75, 2, 0.6),
  },
  'rock': {
    # rock / indie: bateria acústica grande (Big Rusty Drums), microfones de perto e prato de ambiente
    'rOKick':   (K, kd + 'kick_24/kick/kick/*', 0.85, 2, 0.6),
    'rOSnare':  (K, kd + 'snare_14/center/top/*', 0.8, 2, 0.6),
    'rORim':    (K, kd + 'snare_14/rimshot/top/*', 0.75, 2, 0.6),
    'rOSide':   (K, kd + 'snare_14/sidestick/top/*', 0.7, 2, 0.35),
    'rOHat':    (K, kd + 'hihat_14/cl/cl/*', 0.6, 2, 0.35),
    'rOHatH':   (K, kd + 'hihat_14/ho/cl/*', 0.6, 2, 0.6),
    'rOHatO':   (K, kd + 'hihat_14/open/oh/*', 0.65, 2, 1.2),
    'rOTomH':   (K, kd + 'tom_14/center/cl/*', 0.75, 2, 0.9),
    'rOTomM':   (K, kd + 'tom_15/center/cl/*', 0.75, 2, 1.0),
    'rOTomF':   (K, kd + 'tom_18/center/cl/*', 0.75, 2, 1.2),
    'rOCrash':  (K, kd + 'crash_17/cr/oh/*', 0.75, 1, 3.0),
    'rORide':   (K, kd + 'ride_22/rd/oh/*', 0.6, 2, 1.8),
    'rORideB':  (K, kd + 'ride_22/bl/oh/*', 0.6, 1, 1.8),
    'rOChina':  (K, kd + 'china_18/cn/oh/*', 0.7, 1, 2.0),
  },
  'cine': {
    # cinema / épico: tambores grandes com baqueta de feltro, bumbo aberto, prato com baqueta e prato invertido (subida)
    'rCBoom':   (K, kd + 'kick_24_nodamp/kick/oh/*', 0.9, 2, 2.4),
    'rCTomG':   (K, kd + 'tom_22/mallet/oh/*', 0.85, 2, 2.0),
    'rCTomM':   (K, kd + 'tom_18/mallet/oh/*', 0.8, 2, 1.6),
    'rCSnare':  (K, kd + 'snare_14/center/oh/*', 0.7, 2, 0.8),
    'rCSnareM': (K, kd + 'snare_14/mallet/oh/*', 0.6, 2, 0.7),
    'rCCrash':  (K, kd + 'crash_17/mallet/oh/*', 0.8, 1, 4.0),
    'rCSwell':  (K, kd + 'crash_17/mallet/oh/*', 0.8, 1, 2.6, 'rev'),
    'rCMetal':  (K, kd + 'stack_3_layer/ed/oh/*', 0.7, 1, 0.7),
    'rPBellTree': (V, pc + 'belltree/*', 0.6, 1, 2.5),
  },
}
man = {'kit': {}, 'files': []}
os.makedirs(os.path.join(OUT, 'kit'), exist_ok=True)
def gate(x, dur):
    pk = np.max(np.abs(x)) or 1
    idx = np.nonzero(np.abs(x) > pk * 0.01)[0]
    st = max(0, (idx[0] if len(idx) else 0) - int(0.003 * 44100))
    y = x[st: st + int(dur * 44100)].copy(); f = int(0.03 * 44100)
    y[-f:] *= np.linspace(1, 0, f) ** 1.5
    return y

for kid, (S, pat, frac, n, dur, *mode) in PACKS[PACK].items():
    files = pick(pat, frac, n)
    if not files: print('SEM ARQUIVOS', kid, pat); continue
    man['kit'][kid] = len(files)
    for i, p in enumerate(files):
        x = decode(p); y = gate(x, dur) if mode and mode[0] == 'gate' else trim(x, dur, 'hold')
        if mode and mode[0] == 'rev':
            # prato invertido: começa baixinho e cresce até o fim (subida de cinema)
            y = y[::-1].copy(); f = int(0.05 * 44100); y[:f] *= np.linspace(0, 1, f)
        pk = float(np.max(np.abs(y))) or 1
        enc(y, os.path.join(OUT, 'kit', f'{kid}_{i}.mp3'), 64, 0.89 / pk)
        man['files'].append({'file': f'samples/kit/{kid}_{i}.mp3', 'src': S[0], 'url': S[1], 'orig': os.path.relpath(p, SRC)})
    print(kid, len(files), [os.path.basename(f) for f in files], flush=True)
json.dump(man, open(os.path.join(OUT, f'manifest-{PACK}.json'), 'w'), ensure_ascii=False, indent=1)
