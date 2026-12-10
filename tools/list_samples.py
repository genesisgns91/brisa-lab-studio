#!/usr/bin/env python3
"""Gera samples/list.json: lista de todas as gravações (para o botão "Baixar todos os sons")."""
import json, os
root = os.path.join(os.path.dirname(__file__), '..', 'samples')
files = []
for d, _, fs in os.walk(root):
    for f in fs:
        if not f.endswith('.mp3'): continue
        p = os.path.join(d, f)
        files.append([os.path.relpath(p, root).replace(os.sep, '/'), os.path.getsize(p)])
files.sort()
json.dump({'files': files, 'bytes': sum(b for _, b in files)}, open(os.path.join(root, 'list.json'), 'w'), separators=(',', ':'))
print(len(files), 'arquivos,', sum(b for _, b in files) // 1048576, 'MB')
