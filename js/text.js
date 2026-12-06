// Texto bíblico sem dependências de tela: livros, referências e normalização.
// Usado tanto pela interface quanto pelo processo paralelo (js/engine.js).

// Remove acentos e baixa a caixa (para busca)
export const norm = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

// Ordem canônica protestante (66 livros)
export const BOOKS = [
  ['Gênesis', 'Gn'], ['Êxodo', 'Êx'], ['Levítico', 'Lv'], ['Números', 'Nm'], ['Deuteronômio', 'Dt'], ['Josué', 'Js'], ['Juízes', 'Jz'], ['Rute', 'Rt'],
  ['1 Samuel', '1Sm'], ['2 Samuel', '2Sm'], ['1 Reis', '1Rs'], ['2 Reis', '2Rs'], ['1 Crônicas', '1Cr'], ['2 Crônicas', '2Cr'], ['Esdras', 'Ed'], ['Neemias', 'Ne'],
  ['Ester', 'Et'], ['Jó', 'Jó'], ['Salmos', 'Sl'], ['Provérbios', 'Pv'], ['Eclesiastes', 'Ec'], ['Cantares', 'Ct'], ['Isaías', 'Is'], ['Jeremias', 'Jr'],
  ['Lamentações', 'Lm'], ['Ezequiel', 'Ez'], ['Daniel', 'Dn'], ['Oseias', 'Os'], ['Joel', 'Jl'], ['Amós', 'Am'], ['Obadias', 'Ob'], ['Jonas', 'Jn'],
  ['Miqueias', 'Mq'], ['Naum', 'Na'], ['Habacuque', 'Hc'], ['Sofonias', 'Sf'], ['Ageu', 'Ag'], ['Zacarias', 'Zc'], ['Malaquias', 'Ml'],
  ['Mateus', 'Mt'], ['Marcos', 'Mc'], ['Lucas', 'Lc'], ['João', 'Jo'], ['Atos', 'At'], ['Romanos', 'Rm'], ['1 Coríntios', '1Co'], ['2 Coríntios', '2Co'],
  ['Gálatas', 'Gl'], ['Efésios', 'Ef'], ['Filipenses', 'Fp'], ['Colossenses', 'Cl'], ['1 Tessalonicenses', '1Ts'], ['2 Tessalonicenses', '2Ts'],
  ['1 Timóteo', '1Tm'], ['2 Timóteo', '2Tm'], ['Tito', 'Tt'], ['Filemom', 'Fm'], ['Hebreus', 'Hb'], ['Tiago', 'Tg'], ['1 Pedro', '1Pe'], ['2 Pedro', '2Pe'],
  ['1 João', '1Jo'], ['2 João', '2Jo'], ['3 João', '3Jo'], ['Judas', 'Jd'], ['Apocalipse', 'Ap'],
].map(([name, abbr], i) => ({ i, name, abbr, nt: i >= 39 }));

// Capítulos por livro (fixo)
export const CHAPTERS = [50,40,27,36,34,24,21,4,31,24,22,25,29,36,10,13,10,42,150,31,12,8,66,52,5,48,12,14,3,9,1,4,7,3,3,3,2,14,4,28,16,24,21,28,16,16,13,6,6,4,4,5,3,6,4,3,1,13,5,5,3,5,1,1,1,22];
export const chapterCount = (b) => CHAPTERS[b] || 0;

// ---------- Referências ----------
const ALIASES = (() => {
  const m = new Map();
  const add = (k, i) => m.set(norm(k).replace(/[\s.]/g, ''), i);
  BOOKS.forEach((bk, i) => { add(bk.name, i); add(bk.abbr, i); });
  const extra = { gen: 0, ex: 1, exo: 1, lev: 2, num: 3, deu: 4, deut: 4, jos: 5, juizes: 6, jui: 6, rute: 7, '1sam': 8, '2sam': 9, '1rei': 10, '2rei': 11,
    '1cron': 12, '2cron': 13, esd: 14, nee: 15, est: 16, job: 17, sal: 18, salmo: 18, ps: 18, prov: 19, ecl: 20, cant: 21, ctc: 21, cantico: 21, canticos: 21, isa: 22,
    jer: 23, lam: 24, eze: 25, dan: 26, ose: 27, joe: 28, amo: 29, oba: 30, jon: 31, miq: 32, nau: 33, hab: 34, sof: 35, age: 36, zac: 37, mal: 38,
    mat: 39, mar: 40, luc: 41, joao: 42, jo: 42, ato: 43, rom: 44, '1cor': 45, '2cor': 46, gal: 47, efe: 48, fil: 49, col: 50, '1tes': 51, '2tes': 52,
    '1tim': 53, '2tim': 54, tit: 55, flm: 56, filemon: 56, heb: 57, tia: 58, '1ped': 59, '2ped': 60, '1joao': 61, '2joao': 62, '3joao': 63, jud: 64, apoc: 65, apc: 65 };
  for (const [k, i] of Object.entries(extra)) m.set(k, i);
  m.set('jó', 17);
  return m;
})();

function bookIndex(raw) {
  const r = raw.trim();
  if (/^j[óÓ]$/i.test(r)) return 17;
  const k = norm(r.replace(/^(I{1,3})\s+/i, (x, g) => String(g.length))).replace(/[\s.º°ª]/g, '');
  if (ALIASES.has(k)) return ALIASES.get(k);
  // prefixo único (ex.: "apo", "filip")
  const hits = new Set();
  for (const [a, i] of ALIASES) if (a.startsWith(k) && k.length >= 3) hits.add(i);
  return hits.size === 1 ? [...hits][0] : -1;
}

// "Tg 2:19", "Tg 2.19", "tiago 2 19", "1 Jo 4:8", "Jo 3:16-18", "Sl 23", "Rm 8:28,31"
export function parseRef(text) {
  const s = String(text || '').trim();
  const m = s.match(/^([1-3]?\s*[A-Za-zÀ-ÿ.\s]+?)\s*(\d+)(?:\s*[:.\s]\s*(\d+(?:\s*[-–]\s*\d+)?(?:\s*,\s*\d+(?:\s*[-–]\s*\d+)?)*))?\s*$/);
  if (!m) return null;
  const b = bookIndex(m[1]);
  if (b < 0) return null;
  const c = +m[2];
  const max = chapterCount(b);
  if (c < 1 || (max && c > max)) return null;
  const vs = [];
  if (m[3]) for (const part of m[3].split(',')) {
    const [a, z] = part.split(/[-–]/).map((x) => +x.trim());
    if (z && z >= a) for (let n = a; n <= Math.min(z, a + 200); n++) vs.push(n); else vs.push(a);
  }
  return { b, c, vs };
}

export function fmtRef(ref) {
  if (!ref) return '';
  const bk = BOOKS[ref.b].abbr;
  if (!ref.vs || !ref.vs.length) return `${bk} ${ref.c}`;
  // compacta 16,17,18 -> 16-18
  const parts = []; let st = ref.vs[0], pv = st;
  for (const n of ref.vs.slice(1).concat([null])) {
    if (n === pv + 1) { pv = n; continue; }
    parts.push(st === pv ? `${st}` : `${st}-${pv}`); st = pv = n;
  }
  return `${bk} ${ref.c}:${parts.join(',')}`;
}
export const fullName = (ref) => fmtRef(ref).replace(BOOKS[ref.b].abbr, BOOKS[ref.b].name);
export const refKey = (b, c, v) => `${b}.${c}.${v}`;
