#!/usr/bin/env python3
"""Referências cruzadas do Treasury of Scripture Knowledge (CrossReferences.org, CC BY 4.0).

Uso: python3 scripts/build-xref.py crossreferences_kjv.tsv
Fonte: https://github.com/CrossReferences-org/bible-cross-references (tsv/crossreferences_kjv.tsv)
Saída: data/xref/NN.json  →  {"cap:vers": "Pv 8:22-24;Jo 1:1-3;…"}  (versificação KJV = Almeida)
"""
import json, os, sys, collections

EN = ['Gen','Exod','Lev','Num','Deut','Josh','Judg','Ruth','1 Sam','2 Sam','1 Kgs','2 Kgs','1 Chr','2 Chr','Ezra','Neh','Esth','Job','Ps','Prov','Eccl','Song','Isa','Jer','Lam','Ezek','Dan','Hos','Joel','Amos','Obad','Jonah','Mic','Nah','Hab','Zeph','Hag','Zech','Mal','Matt','Mark','Luke','John','Acts','Rom','1 Cor','2 Cor','Gal','Eph','Phil','Col','1 Thess','2 Thess','1 Tim','2 Tim','Titus','Phlm','Heb','Jas','1 Pet','2 Pet','1 John','2 John','3 John','Jude','Rev']
PT = 'Gn Êx Lv Nm Dt Js Jz Rt 1Sm 2Sm 1Rs 2Rs 1Cr 2Cr Ed Ne Et Jó Sl Pv Ec Ct Is Jr Lm Ez Dn Os Jl Am Ob Jn Mq Na Hc Sf Ag Zc Ml Mt Mc Lc Jo At Rm 1Co 2Co Gl Ef Fp Cl 1Ts 2Ts 1Tm 2Tm Tt Fm Hb Tg 1Pe 2Pe 1Jo 2Jo 3Jo Jd Ap'.split()
IDX = {n: i for i, n in enumerate(EN)}

def conv(ref):
    ref = ref.strip()
    for n in sorted(EN, key=len, reverse=True):
        if ref.startswith(n + ' '):
            return PT[IDX[n]] + ' ' + ref[len(n) + 1:]
    return None

books = collections.defaultdict(lambda: collections.OrderedDict())
with open(sys.argv[1], encoding='utf-8') as f:
    next(f)
    for line in f:
        p = line.rstrip('\n').split('\t')
        if len(p) < 5 or p[0] not in IDX: continue
        key = f'{int(p[1])}:{int(p[2])}'
        lst = books[IDX[p[0]]].setdefault(key, [])
        for r in p[4].split('|'):
            c = conv(r)
            if c and c not in lst: lst.append(c)

os.makedirs('data/xref', exist_ok=True)
total = 0
for b in range(66):
    out = {k: ';'.join(v) for k, v in books[b].items()}
    total += sum(len(v) for v in books[b].values())
    with open(f'data/xref/{b + 1:02d}.json', 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, separators=(',', ':'))
print(f'OK: {total} referências em data/xref/01..66.json')
