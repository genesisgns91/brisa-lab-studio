#!/usr/bin/env python3
"""Instrumentos extras (v1.6) a partir de bancos SFZ CC0. Uso: python3 -I build_extra.py <fontes> <saida_samples>"""
import json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sampler_lib import decode, trim, pitch, enc, rms_gain, PC

SRC, OUT = sys.argv[1], sys.argv[2]
DGM = ('Discord SFZ GM Bank (sfzinstruments)', 'https://github.com/sfzinstruments/Discord-SFZ-GM-Bank')

# id, nome, família, autor, pasta, arquivo sfz, passo, duração, modo
INST = [
  ('rSitar', 'Sitar (real)', 'Indiano', 'Dr. Narayan Bhagawan Raikar', 'Discord-SFZ-GM-Bank/Discord GM/Melodic/105-Sitar', 'Sitar.sfz', 2, 4, 'hold'),
  ('rShehnai', 'Shehnai (real)', 'Indiano', 'Dr. Narayan Bhagawan Raikar', 'Discord-SFZ-GM-Bank/Discord GM/Melodic/112-Shanai', 'Shanai.sfz', 2, 3, 'sus'),
  ('rViolao', 'Violão de aço (real)', 'Acústico', 'Jeff Learman', 'Discord-SFZ-GM-Bank/Discord GM/Melodic/026-Acoustic Guitar (steel)', '_MartinGM2-loop-sw.sfz', 2, 3.5, 'hold'),
]


def key_num(v):
    v = v.strip().lower()
    if re.fullmatch(r'-?\d+', v): return int(v)
    m = re.fullmatch(r'([a-g])(#|b)?(-?\d)', v)
    return PC[m.group(1).upper()] + (1 if m.group(2) == '#' else -1 if m.group(2) == 'b' else 0) + 12 * (int(m.group(3)) + 1)


man = {'inst': {}, 'files': []}
for iid, name, fam, author, d, sfz, step, dur, mode in INST:
    root = os.path.join(SRC, d)
    txt = open(os.path.join(root, sfz), encoding='utf-8', errors='ignore').read()
    regs = {}
    for line in re.findall(r'<region>[^<]*', txt):
        sm = re.search(r'sample=([^\n]+?\.(?:flac|wav))', line, re.I)
        km = re.search(r'pitch_keycenter=(\S+)', line)
        if not sm: continue
        smp = sm.group(1).strip()
        if km: k = key_num(km.group(1))
        else:  # sem pitch_keycenter: usa a nota do nome do arquivo (ex.: MartinGM2_040__E2_1)
            nm = re.search(r'_(\d{3})_', smp); k = int(nm.group(1)) if nm else None
        if k is None or smp in [v for v in regs.values()]: continue
        regs.setdefault(k, smp)
    votes, cand = [], {}
    for k, smp in regs.items():
        x = decode(os.path.join(root, smp)); cand[k] = (smp, x)
        est = pitch(x)
        if est is not None:
            off = round((est - k) / 12) * 12
            if abs(est - k - off) < 0.7: votes.append(off)
    off = max(set(votes), key=votes.count) if votes else 0
    chosen, last = [], -99
    for k in sorted(cand):
        if k + off - last >= step: chosen.append(k); last = k + off
    entry = {'name': name, 'fam': fam, 'mode': mode, 'notes': []}
    for k in chosen:
        smp, x = cand[k]; y = trim(x, dur, mode); rn = k + off
        enc(y, os.path.join(OUT, iid, f'{rn}.mp3'), 64, rms_gain(y))
        entry['notes'].append(rn)
        man['files'].append({'file': f'samples/{iid}/{rn}.mp3', 'src': f'{DGM[0]} — {author}', 'url': DGM[1], 'orig': os.path.join(d, smp)})
    man['inst'][iid] = entry
    print(iid, 'oitava', off, f'votos {votes.count(off)}/{len(votes)}', entry['notes'], flush=True)

json.dump(man, open(os.path.join(OUT, 'manifest-extra.json'), 'w'), ensure_ascii=False, indent=1)
