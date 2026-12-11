#!/usr/bin/env python3
"""Junta samples/manifest-<pacote>.json ao SAMPLE_KIT (js/audio/sample-data.js) e ao LICENCAS.md.
Uso: python3 tools/merge_kit_manifest.py <pacote> "<título da seção>" """
import json, os, re, sys
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
pack, title = sys.argv[1], sys.argv[2]
mp = os.path.join(root, 'samples', f'manifest-{pack}.json')
man = json.load(open(mp))
p = os.path.join(root, 'js/audio/sample-data.js'); s = open(p).read()
m = re.search(r'export const SAMPLE_KIT = (\{.*\});', s)
kit = json.loads(m.group(1)); kit.update(man['kit'])
s = s[:m.start()] + 'export const SAMPLE_KIT = ' + json.dumps(kit, ensure_ascii=False) + ';' + s[m.end():]
open(p, 'w').write(s)
groups = {}
for f in man['files']: groups.setdefault((f['src'], f['url']), []).append(f)
out = ['', f'## {title}', '']
for (src, url), fs in groups.items():
    out.append(f'<details><summary><code>samples/kit/</code> — {len(fs)} arquivo(s) — {src}</summary>\n\n| Arquivo no app | Arquivo original | Licença |\n|---|---|---|')
    for f in fs: out.append(f"| `{f['file']}` | `{f['orig']}` | CC0 1.0 ({url}) |")
    out.append('\n</details>\n')
open(os.path.join(root, 'LICENCAS.md'), 'a').write('\n'.join(out))
os.remove(mp)
print('ok', len(man['kit']), 'peças')
