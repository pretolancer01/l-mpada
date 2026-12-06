#!/usr/bin/env python3
"""Converte uma Bíblia em USFM (66 arquivos, ordem canônica) para o formato do Lâmpada.

Uso: python3 scripts/usfm-to-lampada.py <pasta-usfm> <ID> "<Nome>" "<licença>"
Ex.:  python3 scripts/usfm-to-lampada.py ReinaValera1909/spa/usfm RV1909 "Reina-Valera 1909" "Domínio público (CC0)"
Saída: data/bible/<id>.json + data/bible/<id>/01..66.json
"""
import glob, json, os, re, sys
src, vid, name, lic = sys.argv[1:5]
ABBR = 'Gn Êx Lv Nm Dt Js Jz Rt 1Sm 2Sm 1Rs 2Rs 1Cr 2Cr Ed Ne Et Jó Sl Pv Ec Ct Is Jr Lm Ez Dn Os Jl Am Ob Jn Mq Na Hc Sf Ag Zc Ml Mt Mc Lc Jo At Rm 1Co 2Co Gl Ef Fp Cl 1Ts 2Ts 1Tm 2Tm Tt Fm Hb Tg 1Pe 2Pe 1Jo 2Jo 3Jo Jd Ap'.split()
files = sorted(glob.glob(os.path.join(src, '*.SFM')) + glob.glob(os.path.join(src, '*.usfm')))
files = [f for f in files if re.match(r'^\d\d', os.path.basename(f))][:66]
assert len(files) == 66, f'esperava 66 livros, achei {len(files)}'
books = []
for i, f in enumerate(files):
    text = open(f, encoding='utf-8-sig').read()
    title = (re.search(r'^\\h\s+(.+)$', text, re.M) or re.search(r'^\\toc1\s+(.+)$', text, re.M)).group(1).strip()
    text = re.sub(r'\\f\s.*?\\f\*', '', text, flags=re.S)                  # notas de rodapé
    text = re.sub(r'\\x\s.*?\\x\*', '', text, flags=re.S)                  # referências cruzadas
    text = re.sub(r'\|[^\\]*?(?=\\w\*)', '', text)                          # |strong="..."
    text = re.sub(r'\\\+?w\*', '', text)                                  # fim de palavra \w*
    text = re.sub(r'\\\+?w\s', '', text)                                   # início de palavra \w
    chapters, cur, v = [], None, None
    for line in text.split('\n'):
        m = re.match(r'\\c\s+(\d+)', line)
        if m: cur = []; chapters.append(cur); v = None; continue
        m = re.match(r'\\v\s+(\d+)\s*(.*)', line)
        if m and cur is not None:
            n = int(m.group(1))
            while len(cur) < n - 1: cur.append('')
            cur.append(m.group(2)); v = n - 1; continue
        if v is not None and cur is not None and line and not re.match(r'\\(c|s\d?|ms|mt|h|toc|id|ide|rem|d)\b', line):
            extra = re.sub(r'^\\(p|m|q\d?|pi\d?|nb|li\d?)\s*', '', line).strip()
            if extra and not extra.startswith('\\'): cur[v] += ' ' + extra
    clean = lambda s: re.sub(r'\s+([,.;:!?])', r'\1', re.sub(r'\\[a-z]+\d?\*?', '', re.sub(r'\s+', ' ', s))).strip()
    books.append({'n': title, 'a': ABBR[i], 'c': [[clean(x) for x in ch] for ch in chapters]})
verses = sum(len(ch) for b in books for ch in b['c'])
os.makedirs(f'data/bible/{vid.lower()}', exist_ok=True)
json.dump({'id': vid, 'name': name, 'license': lic, 'books': books}, open(f'data/bible/{vid.lower()}.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
for i, b in enumerate(books):
    json.dump({'c': b['c']}, open(f'data/bible/{vid.lower()}/{i + 1:02d}.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(f'OK: {vid} · 66 livros · {verses} versículos')
