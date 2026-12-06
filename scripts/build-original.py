#!/usr/bin/env python3
"""Texto original palavra por palavra (hebraico e grego) com números de Strong — dados do STEPBible (CC BY 4.0).

Uso: python3 scripts/build-original.py "<pasta STEPBible-Data>"
Fonte: https://github.com/STEPBible/STEPBible-Data
  - Translators Amalgamated OT+NT/TAHOT*.txt (hebraico) e TAGNT*.txt (grego)
  - Lexicons/TBESH*.txt e TBESG*.txt (léxico breve)
Saída:
  data/original/NN.json      {"cap:vers": [[palavra, transliteração, strong, sentido], …]}  (versificação inglesa = Almeida)
  data/original/lex/G00.json {"G0025": [lema, transliteração, sentido, definição, ocorrências], …}  (100 números por arquivo)
"""
import glob, json, os, re, sys, collections, html

ROOT = sys.argv[1]
STEP = ['Gen','Exo','Lev','Num','Deu','Jos','Jdg','Rut','1Sa','2Sa','1Ki','2Ki','1Ch','2Ch','Ezr','Neh','Est','Job','Psa','Pro','Ecc','Sng','Isa','Jer','Lam','Ezk','Dan','Hos','Jol','Amo','Oba','Jon','Mic','Nam','Hab','Zep','Hag','Zec','Mal','Mat','Mrk','Luk','Jhn','Act','Rom','1Co','2Co','Gal','Eph','Php','Col','1Th','2Th','1Ti','2Ti','Tit','Phm','Heb','Jas','1Pe','2Pe','1Jn','2Jn','3Jn','Jud','Rev']
IDX = {n: i for i, n in enumerate(STEP)}
LINE = re.compile(r'^([1-3A-Za-z]{3})\.(\d+)\.(\d+)(?:\([^)]*\))?#\d+=(\S+)\t')
books = collections.defaultdict(lambda: collections.OrderedDict())
count = collections.Counter()

def add(b, c, v, item):
    if v == 0: v = 1  # títulos dos Salmos entram no versículo 1
    books[b].setdefault(f'{c}:{v}', []).append(item)

# ---- Hebraico (TAHOT) ----
for path in sorted(glob.glob(os.path.join(ROOT, 'Translators Amalgamated OT+NT', 'TAHOT*.txt'))):
    for line in open(path, encoding='utf-8'):
        m = LINE.match(line)
        if not m or m.group(1) not in IDX: continue
        p = line.rstrip('\n').split('\t')
        if len(p) < 5: continue
        strongs = re.findall(r'\{(H\d+[A-Z]?)\}', p[4])
        if not strongs: continue
        s = strongs[0]
        if s.startswith('H90'): continue  # partículas/pontuação
        word = re.sub(r'[/\\]', '', p[1]).replace('׃', '').strip()
        gloss = re.sub(r'\s*/\s*', ' ', p[3]).strip()
        add(IDX[m.group(1)], int(m.group(2)), int(m.group(3)), [word, p[2].replace('/', ''), s, gloss])
        count[s] += 1

# ---- Grego (TAGNT) ----
for path in sorted(glob.glob(os.path.join(ROOT, 'Translators Amalgamated OT+NT', 'TAGNT*.txt'))):
    for line in open(path, encoding='utf-8'):
        m = LINE.match(line)
        if not m or m.group(1) not in IDX: continue
        if not re.search(r'[NK]', m.group(4)): continue  # só o texto principal (NA/TR)
        p = line.rstrip('\n').split('\t')
        if len(p) < 4: continue
        mm = re.match(r'(.+?)\s*\((.+)\)', p[1])
        word, tr = (mm.group(1), mm.group(2)) if mm else (p[1], '')
        word = re.sub(r'[,.;·:᾽’]+$', '', word).strip()
        s = p[3].split('=')[0].strip()
        if not re.match(r'G\d+', s): continue
        if s.startswith('G3588'): continue  # artigo
        add(IDX[m.group(1)], int(m.group(2)), int(m.group(3)), [word, tr, s, p[2].strip().strip(',.;')])
        count[s] += 1

os.makedirs('data/original/lex', exist_ok=True)
words = 0
for b in range(66):
    words += sum(len(v) for v in books[b].values())
    with open(f'data/original/{b + 1:02d}.json', 'w', encoding='utf-8') as f:
        json.dump(books[b], f, ensure_ascii=False, separators=(',', ':'))

# ---- Léxico breve (TBESH / TBESG) ----
def clean(t):
    t = re.sub(r'<ref=[^>]*>|</ref>', '', t)
    t = re.sub(r'<br\s*/?>', ' · ', t, flags=re.I)
    t = re.sub(r'<[^>]+>', '', t)
    t = html.unescape(re.sub(r'\s+', ' ', t)).strip(' ·')
    return t[:700] + ('…' if len(t) > 700 else '')

lex = collections.defaultdict(dict)
for path in glob.glob(os.path.join(ROOT, 'Lexicons', 'TBES*.txt')):
    for line in open(path, encoding='utf-8'):
        p = line.rstrip('\n').split('\t')
        if len(p) < 8 or not re.match(r'^[GH]\d{4}', p[0]): continue
        ext = p[1].split('=')[0].strip()
        if not re.match(r'^[GH]\d{4}[A-Z]?$', ext): continue
        base = ext[:5]
        chunk = f'{ext[0]}{int(base[1:]) // 100:02d}'
        n = count.get(ext, 0) + (0 if ext != base else 0)
        if ext in lex[chunk]: continue
        lex[chunk][ext] = [p[3], p[4], p[6], clean(p[7]), n]
for chunk, d in lex.items():
    with open(f'data/original/lex/{chunk}.json', 'w', encoding='utf-8') as f:
        json.dump(d, f, ensure_ascii=False, separators=(',', ':'))
print(f'OK: {words} palavras em data/original/01..66.json · {sum(len(d) for d in lex.values())} verbetes em {len(lex)} arquivos')
