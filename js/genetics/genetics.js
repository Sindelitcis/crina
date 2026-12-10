// Genética de pelagens equinas — lógica pura (sem DOM).
// Modelo: pigmentos (feomelanina "vermelha" e eumelanina "preta") + áreas do corpo.

export const LOCI = [
  {
    id: 'E', nome: 'Extension', gene: 'MC1R', alleles: ['E', 'e'],
    papel: 'Liga ou desliga a produção de pigmento preto (eumelanina) no pelo. e/e = só pigmento vermelho: alazão.',
  },
  {
    id: 'A', nome: 'Agouti', gene: 'ASIP', alleles: ['A', 'At', 'a'],
    papel: 'Restringe o preto às extremidades (crina, cauda, canelas). Só tem efeito visível se houver E. At (castanho-escuro) é um alelo cujo teste comercial é contestado.',
  },
  {
    id: 'Cr', nome: 'Creme / Pérola', gene: 'SLC45A2', alleles: ['Cr', 'prl', 'n'],
    papel: 'Creme é incompletamente dominante: uma cópia dilui o vermelho, duas diluem tudo e deixam olhos azuis. Pérola (prl) é recessivo no mesmo gene; Cr/prl age quase como dupla diluição.',
  },
  {
    id: 'D', nome: 'Dun', gene: 'TBX3', alleles: ['D', 'nd'],
    papel: 'Dominante. Clareia o corpo mas poupa cabeça, extremidades e a listra dorsal (“marcas primitivas”). nd1 e nd2 são as formas não-dun; nd1 ainda pode dar listra fraca.',
  },
  {
    id: 'Ch', nome: 'Champagne', gene: 'SLC36A1', alleles: ['Ch', 'n'],
    papel: 'Dominante; uma ou duas cópias têm o mesmo efeito. Dilui vermelho e preto, deixa pele rosada sardenta e olhos âmbar.',
  },
  {
    id: 'Z', nome: 'Silver', gene: 'PMEL', alleles: ['Z', 'n'],
    papel: 'Dilui apenas o pigmento preto — crina e cauda ficam prateadas. Em alazão não aparece. Associado a anomalias oculares (MCOA).',
  },
  {
    id: 'G', nome: 'Tordilho', gene: 'STX17', alleles: ['G', 'n'],
    papel: 'Duplicação de 4,6 kb no íntron 6 do STX17. Dominante: o potro nasce com a cor de base e embranquece com a idade.',
  },
  {
    id: 'Rn', nome: 'Rosilho', gene: 'KIT (região)', alleles: ['Rn', 'n'],
    papel: 'Pelos brancos misturados no tronco, cabeça e extremidades escuras. Homozigotos são viáveis (estudo em islandeses, 2020).',
  },
  {
    id: 'TO', nome: 'Tobiano', gene: 'KIT (inversão)', alleles: ['TO', 'n'],
    papel: 'Inversão cromossômica perto do KIT. Manchas brancas que cruzam a linha do dorso, membros brancos, cabeça geralmente escura.',
  },
  {
    id: 'O', nome: 'Overo frame', gene: 'EDNRB', alleles: ['O', 'n'],
    papel: 'Manchas horizontais que não cruzam o dorso. O/O causa a síndrome do potro branco letal (LWOS).',
  },
  {
    id: 'LP', nome: 'Complexo leopardo', gene: 'TRPM1', alleles: ['LP', 'n'],
    papel: 'Base do padrão appaloosa. Incompletamente dominante; LP/LP associa-se à cegueira noturna congênita (CSNB).',
  },
  {
    id: 'PATN1', nome: 'Pattern-1', gene: 'RFWD3', alleles: ['PATN1', 'n'],
    papel: 'Modificador que amplia o branco do LP até o padrão leopardo completo. Sem LP, não tem efeito visível.',
  },
];

export const LOCUS = Object.fromEntries(LOCI.map((l) => [l.id, l]));

const count = (pair, allele) => pair.filter((a) => a === allele).length;
const has = (pair, allele) => pair.includes(allele);

/** Ordena alelos de um par segundo a ordem do locus (dominante primeiro). */
export function canon(locusId, pair) {
  const order = LOCUS[locusId].alleles;
  return [...pair].sort((a, b) => order.indexOf(a) - order.indexOf(b));
}

export function genoKey(locusId, pair) {
  return canon(locusId, pair).join('/');
}

/** Genótipo padrão: castanho sem diluições. */
export function defaultGenotype() {
  return {
    E: ['E', 'e'], A: ['A', 'a'], Cr: ['n', 'n'], D: ['nd', 'nd'], Ch: ['n', 'n'], Z: ['n', 'n'],
    G: ['n', 'n'], Rn: ['n', 'n'], TO: ['n', 'n'], O: ['n', 'n'], LP: ['n', 'n'], PATN1: ['n', 'n'],
  };
}

/** Todos os genótipos possíveis de um locus (pares não ordenados). */
export function genotypesOf(locusId) {
  const al = LOCUS[locusId].alleles;
  const out = [];
  for (let i = 0; i < al.length; i++) for (let j = i; j < al.length; j++) out.push([al[i], al[j]]);
  return out;
}

export function baseOf(g) {
  if (count(g.E, 'e') === 2) return 'chestnut';
  if (has(g.A, 'A')) return 'bay';
  if (has(g.A, 'At')) return 'seal';
  return 'black';
}

function creamState(g) {
  const cr = count(g.Cr, 'Cr');
  const prl = count(g.Cr, 'prl');
  if (cr === 2) return 'double';
  if (cr === 1 && prl === 1) return 'crprl';
  if (cr === 1) return 'single';
  if (prl === 2) return 'pearl';
  return 'none';
}

const BASE_PT = { chestnut: 'Alazão', bay: 'Castanho', seal: 'Castanho-escuro', black: 'Preto' };
const BASE_EN = { chestnut: 'Chestnut', bay: 'Bay', seal: 'Seal brown', black: 'Black' };

// Nomes da cor "núcleo" (base + creme/pérola), sem champagne/dun/silver
const CREAM_NAMES = {
  chestnut: { single: ['Palomino', 'Palomino'], double: ['Cremelo', 'Cremello'], crprl: ['Palomino pérola', 'Palomino pearl'], pearl: ['Alazão pérola', 'Apricot (pearl)'] },
  bay: { single: ['Baio', 'Buckskin'], double: ['Perlino', 'Perlino'], crprl: ['Baio pérola', 'Buckskin pearl'], pearl: ['Castanho pérola', 'Bay pearl'] },
  seal: { single: ['Baio-escuro', 'Brown buckskin'], double: ['Perlino (base castanho-escuro)', 'Brown perlino'], crprl: ['Baio-escuro pérola', 'Brown buckskin pearl'], pearl: ['Castanho-escuro pérola', 'Seal brown pearl'] },
  black: { single: ['Preto-fumaça', 'Smoky black'], double: ['Smoky cream', 'Smoky cream'], crprl: ['Preto-fumaça pérola', 'Smoky black pearl'], pearl: ['Preto pérola', 'Black pearl'] },
};
const CHAMP = {
  chestnut: ['Champagne dourado', 'Gold champagne'], bay: ['Champagne âmbar', 'Amber champagne'],
  seal: ['Champagne sable', 'Sable champagne'], black: ['Champagne clássico', 'Classic champagne'],
};
const DUN = {
  chestnut: ['Alazão dun', 'Red dun'], bay: ['Gateado', 'Bay dun'],
  seal: ['Gateado-escuro', 'Brown dun'], black: ['Lobuno', 'Grullo'],
};
const DUN_CREAM = {
  chestnut: ['Dunalino', 'Dunalino'], bay: ['Dunskin', 'Dunskin'], seal: ['Dunskin escuro', 'Brown dunskin'], black: ['Lobuno fumaça', 'Smoky grullo'],
};

/** Nome da cor de base + diluições (sem tordilho/rosilho/padrões brancos). */
export function colorName(g) {
  const base = baseOf(g);
  const cream = creamState(g);
  const ch = has(g.Ch, 'Ch');
  const dun = has(g.D, 'D');
  const silver = has(g.Z, 'Z') && base !== 'chestnut';
  let pt, en;
  if (ch) {
    [pt, en] = CHAMP[base];
    if (cream === 'single') { pt += ' marfim'; en = `Ivory ${en.toLowerCase()}`; }
    else if (cream !== 'none') { pt += ` + ${cream === 'pearl' ? 'pérola' : 'creme/pérola'}`; en += ` + ${cream}`; }
    if (dun) { pt += ' dun'; en += ' dun'; }
  } else if (dun) {
    if (cream === 'single') [pt, en] = DUN_CREAM[base];
    else if (cream === 'none') [pt, en] = DUN[base];
    else { [pt, en] = CREAM_NAMES[base][cream]; pt += ' dun'; en += ' dun'; }
  } else if (cream !== 'none') {
    [pt, en] = CREAM_NAMES[base][cream];
  } else {
    pt = BASE_PT[base]; en = BASE_EN[base];
  }
  if (silver) {
    if (base === 'black' && cream === 'none' && !ch && !dun) { pt = 'Preto prateado'; en = 'Silver black (silver dapple)'; }
    else if (base === 'bay' && cream === 'none' && !ch && !dun) { pt = 'Castanho prateado'; en = 'Silver bay'; }
    else { pt += ' prateado'; en += ' silver'; }
  }
  return { pt, en, base, cream, ch, dun, silver };
}

function lpState(g) {
  const lp = count(g.LP, 'LP');
  if (!lp) return null;
  const patn = has(g.PATN1, 'PATN1');
  if (lp === 1) return patn ? 'leopard' : 'blanket';
  return patn ? 'fewspot' : 'snowcap';
}

const LP_NAMES = {
  leopard: 'appaloosa leopardo', fewspot: 'appaloosa few-spot (quase branco)',
  blanket: 'appaloosa manta com pintas', snowcap: 'appaloosa manta sem pintas (snowcap)',
};

/** Fenótipo completo. */
export function phenotype(g) {
  const col = colorName(g);
  const mods = [];
  const notes = [];
  const warnings = [];
  const gray = has(g.G, 'G');
  const roan = has(g.Rn, 'Rn');
  const tob = has(g.TO, 'TO');
  const frame = has(g.O, 'O');
  const lethal = count(g.O, 'O') === 2;
  const lp = lpState(g);

  if (roan) mods.push('rosilho');
  if (tob && frame) mods.push('pampa tovero (tobiano + frame)');
  else if (tob) mods.push('pampa tobiano');
  else if (frame) mods.push('overo frame');
  if (lp) mods.push(LP_NAMES[lp]);

  let display = col.pt;
  if (mods.length) display += ' ' + mods.join(', ');
  if (gray) {
    notes.push(`Nasce ${col.pt.toLowerCase()} e embranquece progressivamente (tordilho).`);
    display = `Tordilho (nascido ${col.pt.toLowerCase()}${mods.length ? ', ' + mods.join(', ') : ''})`;
  }
  if (col.silver === false && has(g.Z, 'Z')) notes.push('Carrega Silver, mas o alazão não tem pigmento preto para ele agir — fica invisível.');
  if (baseOf(g) === 'chestnut' && !has(g.A, 'a')) notes.push('O agouti está “escondido”: sem pigmento preto, não há o que restringir.');
  if (count(g.Cr, 'prl') === 1 && count(g.Cr, 'Cr') === 0) notes.push('Uma cópia de pérola sozinha não altera a cor.');
  if (has(g.PATN1, 'PATN1') && !lp) notes.push('PATN1 sem LP não produz manchas: é um portador silencioso.');

  if (lethal) warnings.push({ nivel: 'letal', texto: 'O/O: síndrome do potro branco letal (LWOS) — falta de neurônios no intestino; o potro não sobrevive.' });
  if (count(g.LP, 'LP') === 2) warnings.push({ nivel: 'saude', texto: 'LP/LP: cegueira noturna estacionária congênita (CSNB).' });
  if (has(g.Z, 'Z')) warnings.push({ nivel: 'saude', texto: count(g.Z, 'Z') === 2 ? 'Z/Z: anomalias oculares congênitas múltiplas (MCOA) costumam ser mais severas.' : 'Z/n: risco de cistos oculares (forma leve associada ao Silver).' });
  if (gray) warnings.push({ nivel: 'saude', texto: 'Tordilhos têm risco alto de melanoma com a idade — estimativas chegam a ~80% acima dos 15 anos.' });
  if (count(g.Cr, 'Cr') === 2) warnings.push({ nivel: 'info', texto: 'Dupla diluição creme: olhos azuis e pele rosada — mais sensível ao sol.' });

  return { color: col, display, mods, gray, roan, tobiano: tob, frame, lethal, lp, notes, warnings };
}

// ---------- Cores para o renderizador ----------

const RED = '#9a4a22';
const BAY_RED = '#7c3a1b';
const BLACK = '#17120f';

function hexToRgb(h) {
  const c = h.replace('#', '');
  return [0, 2, 4].map((i) => parseInt(c.slice(i, i + 2), 16));
}
function rgbToHex(r) {
  return '#' + r.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
}
export function mix(a, b, t) {
  const A = hexToRgb(a), B = hexToRgb(b);
  return rgbToHex(A.map((v, i) => v + (B[i] - v) * t));
}

/** Converte genótipo em "look" para o renderizador. grayLevel: 0–1 (idade do tordilho). */
export function lookFor(g, { grayLevel = 0.55, markings = {} } = {}) {
  const ph = phenotype(g);
  const { base, cream, ch, dun, silver } = ph.color;

  // pigmentos
  let red = base === 'bay' ? BAY_RED : RED;
  let blk = BLACK;
  if (cream === 'single') { red = '#d6a65a'; blk = mix(BLACK, '#3a2f27', 0.35); }
  if (cream === 'double') { red = '#efe3c8'; blk = '#c9ae8c'; }
  if (cream === 'crprl') { red = '#e6cdaa'; blk = '#8c7460'; }
  if (cream === 'pearl') { red = '#d29a72'; blk = '#5e4c40'; }
  if (ch) {
    red = cream === 'single' ? '#ead8b4' : '#d8a964';
    blk = cream === 'single' ? '#a68d70' : '#7f6853';
  }

  let body, points, mane;
  if (base === 'chestnut') { body = red; points = red; mane = mix(red, '#000000', 0.12); }
  else if (base === 'bay') { body = red; points = blk; mane = blk; }
  else if (base === 'seal') { body = mix(red, blk, 0.72); points = blk; mane = blk; }
  else { body = blk === BLACK ? '#1d1713' : blk; points = blk; mane = blk; }

  let dorsal = null;
  if (dun) {
    const target = { chestnut: '#d6a47c', bay: '#cfb07c', seal: '#b39873', black: '#8f8878' }[base];
    const amt = { chestnut: 0.5, bay: 0.6, seal: 0.55, black: 0.62 }[base];
    dorsal = base === 'chestnut' ? mix(red, '#000000', 0.25) : points;
    body = mix(body, target, cream === 'single' ? amt * 0.6 : amt);
  }
  let tail = mane;
  if (silver) {
    mane = '#d9d0c1'; tail = '#cfc6b6';
    if (base === 'black') { body = '#5c4234'; points = '#4a3428'; }
    else points = '#4a3428';
    if (dorsal) dorsal = points;
  }

  let eye = '#1a120d';
  if (cream === 'double') eye = '#86a9c6';
  else if (cream === 'crprl' || cream === 'pearl') eye = '#9a8a5a';
  if (ch) eye = '#b4822f';

  let muzzle = null;
  if (base === 'seal') muzzle = mix(red, '#c08050', 0.3);
  if (ch) muzzle = '#c39c8c';
  if (cream === 'double') muzzle = '#e3b9a6';

  const socks = markings.socks || { LF: 0, RF: 0, LH: 0, RH: 0 };
  let face = markings.face || 'none';
  if (ph.frame && face === 'none') face = 'malacara';

  return {
    body, mane, tail, legs: points, pointsLevel: base === 'chestnut' ? 0 : (dun ? 3.4 : 3.2),
    dorsal, muzzle, eye, hoof: '#3a3230',
    gray: ph.gray ? grayLevel : 0, roan: ph.roan, tobiano: ph.tobiano, frame: ph.frame, lp: ph.lp,
    spot: base === 'chestnut' ? mix(red, '#000', 0.1) : points,
    face, socks,
  };
}

// ---------- Cruzamentos ----------

/** Distribuição de genótipos de um locus para o potro. */
export function crossLocus(locusId, p1, p2) {
  const out = new Map();
  for (const a of p1) for (const b of p2) {
    const k = genoKey(locusId, [a, b]);
    out.set(k, (out.get(k) || 0) + 0.25);
  }
  return out;
}

const COLOR_LOCI = ['E', 'A', 'Cr', 'D', 'Ch', 'Z'];

/** Distribuição de cores (base + diluições) do potro. */
export function colorDistribution(g1, g2) {
  const maps = COLOR_LOCI.map((id) => [id, [...crossLocus(id, g1[id], g2[id]).entries()]]);
  const acc = new Map();
  const walk = (i, geno, p) => {
    if (i === maps.length) {
      const name = colorName(geno);
      const prev = acc.get(name.pt);
      if (prev) prev.p += p;
      else acc.set(name.pt, { pt: name.pt, en: name.en, p, example: { ...geno } });
      return;
    }
    const [id, entries] = maps[i];
    for (const [k, q] of entries) walk(i + 1, { ...geno, [id]: k.split('/') }, p * q);
  };
  walk(0, {}, 1);
  return [...acc.values()].sort((a, b) => b.p - a.p);
}

const pHas = (map, allele) => [...map.entries()].filter(([k]) => k.split('/').includes(allele)).reduce((s, [, p]) => s + p, 0);
const pHom = (map, allele) => map.get(`${allele}/${allele}`) || 0;

/** Probabilidades de padrões/modificadores e riscos. */
export function patternOdds(g1, g2) {
  const m = (id) => crossLocus(id, g1[id], g2[id]);
  const G = m('G'), Rn = m('Rn'), TO = m('TO'), O = m('O'), LP = m('LP'), P1 = m('PATN1');
  const lpAny = pHas(LP, 'LP');
  const lpHom = pHom(LP, 'LP');
  const patn = pHas(P1, 'PATN1');
  return [
    { id: 'gray', rotulo: 'Tordilho', p: pHas(G, 'G') },
    { id: 'roan', rotulo: 'Rosilho', p: pHas(Rn, 'Rn') },
    { id: 'tobiano', rotulo: 'Tobiano', p: pHas(TO, 'TO') },
    { id: 'frame', rotulo: 'Overo frame (vivo)', p: O.get('O/n') || 0 },
    { id: 'lwos', rotulo: 'LWOS — potro branco letal', p: pHom(O, 'O'), risco: true },
    { id: 'leopard', rotulo: 'Appaloosa leopardo', p: (lpAny - lpHom) * patn },
    { id: 'fewspot', rotulo: 'Appaloosa few-spot', p: lpHom * patn },
    { id: 'blanket', rotulo: 'Appaloosa manta', p: lpAny * (1 - patn) },
    { id: 'csnb', rotulo: 'CSNB (LP/LP)', p: lpHom, risco: true },
  ];
}

/** Probabilidade de um evento qualquer: enumera todos os locos relevantes. */
export function probability(g1, g2, predicate, loci = LOCI.map((l) => l.id)) {
  const maps = loci.map((id) => [id, [...crossLocus(id, g1[id], g2[id]).entries()]]);
  let total = 0;
  const walk = (i, geno, p) => {
    if (i === maps.length) { if (predicate({ ...g1, ...geno })) total += p; return; }
    const [id, entries] = maps[i];
    for (const [k, q] of entries) walk(i + 1, { ...geno, [id]: k.split('/') }, p * q);
  };
  walk(0, {}, 1);
  return total;
}

/** Formata genótipo compacto: "E/e A/a Cr/n". Omite locos homozigotos para n/nd. */
export function genoString(g, { full = false } = {}) {
  return LOCI.filter((l) => full || !g[l.id].every((a) => a === 'n' || a === 'nd'))
    .map((l) => genoKey(l.id, g[l.id]))
    .join('  ');
}

/** Frações bonitas para probabilidades (múltiplos de 1/64). */
export function asFraction(p) {
  if (p === 0) return '0';
  if (Math.abs(p - 1) < 1e-9) return '1';
  for (const d of [2, 4, 8, 16, 32, 64, 3, 6, 9, 12]) {
    const n = Math.round(p * d);
    if (Math.abs(n / d - p) < 1e-9) {
      const gcd = (a, b) => (b ? gcd(b, a % b) : a);
      const k = gcd(n, d);
      return `${n / k}/${d / k}`;
    }
  }
  return `${(p * 100).toFixed(1)}%`;
}
