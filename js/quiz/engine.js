// Motor do quiz: perguntas fixas + geradas (genética, diagramas de apoio, palmos).
// Puro (sem DOM); usa RNG com semente para ser testável.

import { BANK, CATS } from './bank.js';
import { GAITS, GAIT_ORDER } from '../engine/gaits.js';
import { defaultGenotype, colorName, probability, asFraction, genoKey } from '../genetics/genetics.js';
import { mulberry32 } from '../engine/horse.js';
import { BREEDS } from '../data/breeds.js';
import { EXTRA } from '../data/breeds-extra.js';

export { CATS };

const shuffle = (arr, rnd) => {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const pick = (arr, rnd) => arr[Math.floor(rnd() * arr.length)];

// ---------- geradores ----------

const PARENT_TEMPLATES = [
  { E: ['E/e', 'e/e', 'E/E'], A: ['A/a', 'a/a', 'A/A'], Cr: ['Cr/n', 'n/n'] },
  { E: ['E/e'], A: ['A/a', 'a/a'], D: ['D/nd', 'nd/nd'] },
  { E: ['E/e', 'e/e'], A: ['A/a'], Cr: ['Cr/n', 'n/n', 'Cr/Cr'] },
  { E: ['E/e', 'E/E'], A: ['A/a', 'a/a'], Z: ['Z/n', 'n/n'] },
  { E: ['E/e', 'e/e'], A: ['A/a', 'a/a'], G: ['G/n', 'n/n'] },
  { E: ['E/e'], A: ['a/a', 'A/a'], Cr: ['Cr/n', 'prl/n', 'Cr/prl'] },
  { E: ['E/e', 'e/e'], A: ['A/a'], Ch: ['Ch/n', 'n/n'], Cr: ['Cr/n', 'n/n'] },
];

function randomParent(tpl, rnd) {
  const g = defaultGenotype();
  for (const [locus, opts] of Object.entries(tpl)) g[locus] = pick(opts, rnd).split('/');
  return g;
}

function describeParent(g, loci) {
  const name = colorName(g).pt;
  const geno = loci.map((l) => genoKey(l, g[l])).join(' ');
  const gray = g.G.includes('G') ? ' tordilho' : '';
  return `${name}${gray} (${geno})`;
}

const FRACTIONS = [0, 1 / 16, 1 / 8, 3 / 16, 1 / 4, 3 / 8, 1 / 2, 9 / 16, 5 / 8, 3 / 4, 7 / 8, 1];

/** Pergunta de cruzamento: probabilidade de uma cor no potro. */
export function genGenetics(rnd) {
  for (let tries = 0; tries < 50; tries++) {
    const tpl = pick(PARENT_TEMPLATES, rnd);
    const loci = Object.keys(tpl);
    const m = randomParent(tpl, rnd);
    const f = randomParent(tpl, rnd);
    // alvo: uma cor possível do potro
    const outcomes = new Map();
    const walk = (i, geno) => {
      if (i === loci.length) { const n = colorName({ ...m, ...geno }).pt; outcomes.set(n, true); return; }
      const id = loci[i];
      for (const a of m[id]) for (const b of f[id]) walk(i + 1, { ...geno, [id]: [a, b] });
    };
    walk(0, {});
    const names = [...outcomes.keys()];
    const useGray = loci.includes('G') && rnd() < 0.5;
    let target, p;
    if (useGray) {
      target = 'tordilho';
      p = probability(m, f, (g) => g.G.includes('G'), ['G']);
    } else {
      target = pick(names, rnd);
      p = probability(m, f, (g) => colorName(g).pt === target, loci);
    }
    if (p === 1 && rnd() < 0.6) continue; // evita perguntas triviais demais
    const correct = asFraction(p);
    const dist = shuffle(FRACTIONS.filter((x) => Math.abs(x - p) > 1e-9), rnd).slice(0, 3).map(asFraction);
    const opts = [correct, ...dist];
    return {
      id: `gen-${loci.join('')}-${Math.round(rnd() * 1e6)}`, cat: 'genetica', nivel: 3, tipo: 'mcq', gerada: true,
      q: `Égua ${describeParent(m, loci)} × garanhão ${describeParent(f, loci)}. Probabilidade de o potro ser ${target}?`,
      opts, ans: 0,
      exp: `Cruzando locus a locus e multiplicando as chances, a probabilidade é ${correct} (${(p * 100).toFixed(1).replace('.', ',')}%).`,
    };
  }
  return null;
}

/** Pergunta visual: qual andadura gera este diagrama de apoios? */
export function genFootfall(rnd) {
  const id = pick(GAIT_ORDER, rnd);
  const g = GAITS[id];
  const others = shuffle(GAIT_ORDER.filter((x) => x !== id), rnd).slice(0, 3);
  return {
    id: `foot-${id}-${Math.round(rnd() * 1e6)}`, cat: 'andaduras', nivel: 3, tipo: 'mcq', gerada: true,
    q: 'Qual andadura produz este diagrama de apoios? (barras = membro no chão; dois ciclos)',
    diagram: id,
    opts: [g.nome, ...others.map((o) => GAITS[o].nome)], ans: 0,
    exp: `${g.nome}: ${g.sequencia}. Fator de carga ${g.duty.toFixed(2).replace('.', ',')}.`,
  };
}

/** Conversão de palmos (hands) para cm. */
export function genHands(rnd) {
  const hands = 13 + Math.floor(rnd() * 5);
  const inch = Math.floor(rnd() * 4);
  const cm = (hands * 4 + inch) * 2.54;
  const toHands = rnd() < 0.5;
  if (toHands) {
    return {
      id: `hands-${hands}-${inch}`, cat: 'numeros', nivel: 2, tipo: 'mcq', gerada: true,
      q: `Um cavalo mede ${cm.toFixed(1).replace('.', ',')} cm na cernelha. Como se escreve em palmos (hh)?`,
      opts: [`${hands}.${inch} hh`, `${hands}.${(inch + 2) % 4} hh`, `${(cm / 10.16).toFixed(1)} hh`, `${hands + 1}.${inch} hh`].filter((v, i, a) => a.indexOf(v) === i),
      ans: 0,
      exp: `${hands * 4 + inch} polegadas = ${hands} palmos e ${inch} pol. O decimal ${(cm / 10.16).toFixed(1)} é a armadilha: depois do ponto vêm polegadas (0–3).`,
    };
  }
  return {
    id: `hands-cm-${hands}-${inch}`, cat: 'numeros', nivel: 2, tipo: 'numeric', gerada: true,
    q: `Quantos cm tem um cavalo de ${hands}.${inch} hh?`, ans: Math.round(cm * 10) / 10, tol: 1.2, unidade: 'cm',
    exp: `(${hands} × 4 + ${inch}) × 2,54 = ${cm.toFixed(1).replace('.', ',')} cm.`,
  };
}

/** Esconde o nome da raça (e variações) num texto de pista. */
export function maskBreed(text, b) {
  const names = [b.nome, ...b.nome.split(/[()]/).map((x) => x.trim()).filter((x) => x.length > 3)];
  let t = text;
  for (const n of names.sort((a, c) => c.length - a.length)) t = t.split(n).join('▒▒▒');
  return t;
}

/** "Qual é a raça?" — pistas da ficha, alternativas do mesmo tipo/região quando possível. */
export function genBreed(rnd, { visual = true } = {}) {
  const b = pick(BREEDS, rnd);
  const ex = EXTRA[b.id];
  const sameKind = shuffle(BREEDS.filter((x) => x.id !== b.id && (x.tipo === b.tipo || x.regiao === b.regiao)), rnd);
  const rest = shuffle(BREEDS.filter((x) => x.id !== b.id && !sameKind.includes(x)), rnd);
  const others = [...sameKind, ...rest].slice(0, 3);
  const fact = pick(b.fatos, rnd);
  const clues = [
    `Origem: ${b.origem}.`,
    `Altura típica: ${b.altura[0]}–${b.altura[1]} cm; peso ${ex.peso[0]}–${ex.peso[1]} kg.`,
    fact,
  ].map((c) => maskBreed(c, b));
  return {
    id: `breed-${b.id}-${Math.round(rnd() * 1e6)}`, cat: 'racas', nivel: 3, tipo: 'mcq', gerada: true,
    q: 'Qual é a raça?', clues, breedPic: visual ? b.id : null,
    opts: [b.nome, ...others.map((o) => o.nome)], ans: 0,
    exp: `${b.nome} — ${b.assinatura} Registro: ${b.registro}.`,
  };
}

// ---------- rodada ----------

/**
 * Monta uma rodada.
 * @param {{n?:number, cats?:string[], nivel?:number, seed?:number}} o
 */
export function buildRound({ n = 12, cats = Object.keys(CATS), nivel = 2, seed = Date.now() } = {}) {
  const rnd = mulberry32(seed);
  const pool = BANK.filter((q) => cats.includes(q.cat) && q.nivel >= nivel);
  const fixed = shuffle(pool, rnd);
  const gen = [];
  if (cats.includes('genetica')) for (let i = 0; i < 2; i++) { const q = genGenetics(rnd); if (q) gen.push(q); }
  if (cats.includes('andaduras')) gen.push(genFootfall(rnd));
  if (cats.includes('numeros')) gen.push(genHands(rnd));
  if (cats.includes('racas')) for (let i = 0; i < 2; i++) gen.push(genBreed(rnd));
  const nGen = Math.min(gen.length, Math.max(1, Math.round(n * 0.3)));
  const chosen = [...fixed.slice(0, n - nGen), ...gen.slice(0, nGen)];
  // completa com geradas se o banco filtrado for pequeno
  const gens = [];
  if (cats.includes('genetica')) gens.push(genGenetics);
  if (cats.includes('andaduras')) gens.push(genFootfall);
  if (cats.includes('racas')) gens.push(genBreed);
  if (cats.includes('numeros')) gens.push(genHands);
  while (chosen.length < n && gens.length) {
    const q = pick(gens, rnd)(rnd);
    if (q) chosen.push(q);
  }
  return shuffle(chosen, rnd).map((q) => prepare(q, rnd));
}

/** Embaralha opções mantendo o gabarito. */
export function prepare(q, rnd) {
  if (q.tipo === 'numeric') return { ...q };
  const idx = q.opts.map((_, i) => i);
  const order = shuffle(idx, rnd);
  const opts = order.map((i) => q.opts[i]);
  if (q.tipo === 'mcq') return { ...q, opts, ans: order.indexOf(q.ans) };
  if (q.tipo === 'multi') return { ...q, opts, ans: q.ans.map((a) => order.indexOf(a)).sort((a, b) => a - b) };
  if (q.tipo === 'order') {
    // garante que a ordem inicial não seja a correta
    let o = order;
    if (o.every((v, i) => v === i)) o = [...o.slice(1), o[0]];
    return { ...q, opts: o.map((i) => q.opts[i]), correct: q.opts.slice() };
  }
  return { ...q };
}

/** Corrige uma resposta. */
export function check(q, answer) {
  switch (q.tipo) {
    case 'mcq': return answer === q.ans;
    case 'multi': {
      const a = [...(answer || [])].sort((x, y) => x - y);
      return a.length === q.ans.length && a.every((v, i) => v === q.ans[i]);
    }
    case 'order': return Array.isArray(answer) && answer.length === q.correct.length && answer.every((v, i) => v === q.correct[i]);
    case 'numeric': {
      const v = typeof answer === 'string' ? parseFloat(answer.replace(',', '.')) : answer;
      return Number.isFinite(v) && Math.abs(v - q.ans) <= (q.tol ?? 0) + 1e-9;
    }
    default: return false;
  }
}

/** Classificação final pela taxa de acerto. */
export function rank(pct) {
  if (pct >= 0.95) return { titulo: 'Hipólogo', texto: 'Nível de quem lê artigo de genética equina por diversão.' };
  if (pct >= 0.8) return { titulo: 'Juiz de raça', texto: 'Conhecimento técnico de verdade, com poucos tropeços.' };
  if (pct >= 0.6) return { titulo: 'Tratador experiente', texto: 'Base sólida; os detalhes finos estão no Almanaque.' };
  if (pct >= 0.4) return { titulo: 'Cavaleiro', texto: 'Este quiz é deliberadamente cruel. Tente de novo outra categoria.' };
  return { titulo: 'Potro', texto: 'Todo especialista começou aqui. As respostas comentadas são o melhor material de estudo.' };
}
