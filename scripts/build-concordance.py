#!/usr/bin/env python3
"""Concordância do original: para cada número de Strong, todos os versículos onde a palavra aparece.

Uso: python3 scripts/build-concordance.py   (lê data/original/NN.json, gerado por build-original.py)
Saída: data/original/conc/G00.json …  {"G4100": "43.3.16,43.3.18,…"}  (livro 0–65 . capítulo . versículo)
"""
import json, os, collections
conc = collections.defaultdict(lambda: collections.defaultdict(list))
for b in range(66):
    d = json.load(open(f'data/original/{b + 1:02d}.json', encoding='utf-8'))
    for cv, words in d.items():
        c, v = cv.split(':')
        for w in words:
            s = w[2]; chunk = s[0] + f'{int(s[1:5]) // 100:02d}'
            lst = conc[chunk][s]; ref = f'{b}.{c}.{v}'
            if not lst or lst[-1] != ref: lst.append(ref)
os.makedirs('data/original/conc', exist_ok=True)
n = 0
for chunk, d in conc.items():
    json.dump({k: ','.join(v) for k, v in d.items()}, open(f'data/original/conc/{chunk}.json', 'w', encoding='utf-8'), separators=(',', ':'))
    n += sum(len(v) for v in d.values())
print(f'OK: {n} ocorrências em {len(conc)} arquivos')
