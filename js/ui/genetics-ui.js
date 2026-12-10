// Laboratório de genética de pelagens: editor de dois animais + cruzamento.
import {
  LOCI, defaultGenotype, genotypesOf, genoKey, phenotype, lookFor, colorDistribution, patternOdds, asFraction, genoString,
} from '../genetics/genetics.js';
import { drawStill } from './still.js';
import { $, $$, h, fmt, transition } from './dom.js';

const G = (o) => ({ ...defaultGenotype(), ...Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v.split('/')])) });

export const PRESETS = [
  ['Alazão', { E: 'e/e', A: 'A/a' }],
  ['Castanho', { E: 'E/e', A: 'A/a' }],
  ['Castanho-escuro', { E: 'E/e', A: 'At/a' }],
  ['Preto', { E: 'E/E', A: 'a/a' }],
  ['Palomino', { E: 'e/e', A: 'a/a', Cr: 'Cr/n' }],
  ['Baio', { E: 'E/e', A: 'A/a', Cr: 'Cr/n' }],
  ['Preto-fumaça', { E: 'E/e', A: 'a/a', Cr: 'Cr/n' }],
  ['Cremelo', { E: 'e/e', A: 'A/a', Cr: 'Cr/Cr' }],
  ['Perlino', { E: 'E/e', A: 'A/A', Cr: 'Cr/Cr' }],
  ['Gateado', { E: 'E/e', A: 'A/a', D: 'D/nd' }],
  ['Lobuno', { E: 'E/E', A: 'a/a', D: 'D/nd' }],
  ['Champagne dourado', { E: 'e/e', A: 'A/a', Ch: 'Ch/n' }],
  ['Preto prateado', { E: 'E/E', A: 'a/a', Z: 'Z/n' }],
  ['Tordilho', { E: 'E/e', A: 'A/a', G: 'G/n' }],
  ['Rosilho', { E: 'E/e', A: 'a/a', Rn: 'Rn/n' }],
  ['Pampa tobiano', { E: 'E/e', A: 'A/a', TO: 'TO/n' }],
  ['Overo frame', { E: 'e/e', A: 'A/a', O: 'O/n' }],
  ['Appaloosa leopardo', { E: 'E/e', A: 'A/a', LP: 'LP/n', PATN1: 'PATN1/n' }],
];

export function initGenetics() {
  const lociEl = $('#gen-loci');
  if (!lociEl) return;
  const slots = {
    mae: G({ E: 'e/e', A: 'A/a', Cr: 'Cr/n', O: 'O/n' }),
    pai: G({ E: 'E/e', A: 'a/a', D: 'D/nd', O: 'O/n' }),
  };
  let cur = 'mae';
  let grayLevel = 0.55;
  const canvas = $('#gen-canvas');
  const grayCtl = $('#gen-gray-ctl'), grayIn = $('#gen-gray'), grayOut = $('#gen-gray-out');
  const tabs = $$('#gen-tabs button');
  const markings = { mae: { face: 'estrela' }, pai: { face: 'malacara', socks: { LH: 2, RH: 2 } } };

  // presets
  const presetsEl = $('#gen-presets');
  for (const [nome, o] of PRESETS) {
    presetsEl.append(h('button.chip', { onclick: () => { slots[cur] = G(o); refresh(); } }, nome));
  }
  presetsEl.append(h('button.chip', { onclick: () => { slots[cur] = randomGeno(); refresh(); } }, '🎲 Aleatório'));

  // editor de locos
  const rows = {};
  for (const L of LOCI) {
    const seg = h('div.seg.seg--mono', { role: 'radiogroup', 'aria-label': `${L.nome} (${L.gene})` });
    for (const pair of genotypesOf(L.id)) {
      const key = genoKey(L.id, pair);
      seg.append(h('button', { role: 'radio', 'data-v': key, 'aria-checked': 'false', onclick: () => { slots[cur][L.id] = key.split('/'); refresh(); } }, key));
    }
    rows[L.id] = seg;
    lociEl.append(h('div.locus', {}, [
      h('div.locus__name', {}, [h('strong', {}, L.nome), h('span', {}, `${L.id} · ${L.gene}`)]),
      seg,
      h('details', {}, [h('summary', {}, 'o que faz'), h('p', { style: { margin: '.3rem 0 0' } }, L.papel)]),
    ]));
  }

  tabs.forEach((b) => b.addEventListener('click', () => {
    cur = b.dataset.slot;
    tabs.forEach((x) => { const on = x === b; x.setAttribute('aria-selected', String(on)); x.setAttribute('aria-pressed', String(on)); });
    transition(refresh);
  }));

  // a ficha de raça pode mandar um genótipo para cá
  document.addEventListener('crina:load-geno', (e) => {
    slots[cur] = G(Object.fromEntries(Object.entries(e.detail.geno).map(([k, v]) => [k, v.join('/')])));
    refresh();
  });

  grayIn.addEventListener('input',() => { grayLevel = +grayIn.value; drawCurrent(); grayLabel(); });
  const grayLabel = () => { grayOut.textContent = grayLevel < 0.2 ? 'potro' : grayLevel < 0.45 ? '~3–5 anos' : grayLevel < 0.75 ? '~6–9 anos (rodado)' : 'idoso, quase branco'; };
  grayLabel();

  function randomGeno() {
    const g = defaultGenotype();
    const pickW = (arr, wts) => { let r = Math.random() * wts.reduce((a, b) => a + b, 0); for (let i = 0; i < arr.length; i++) { r -= wts[i]; if (r <= 0) return arr[i]; } return arr[0]; };
    for (const L of LOCI) {
      const opts = genotypesOf(L.id);
      const neutral = opts.findIndex((p) => p.every((a) => a === 'n' || a === 'nd'));
      const wts = opts.map((_, i) => (neutral < 0 ? 1 : i === neutral ? 6 : 1));
      g[L.id] = pickW(opts, wts);
    }
    return g;
  }

  function drawCurrent() {
    const g = slots[cur];
    const look = lookFor(g, { grayLevel, markings: markings[cur] });
    drawStill(canvas, look, { build: 0.35, maneLen: 0.6, tailLen: 0.7 }, { seed: cur === 'mae' ? 3 : 8 });
  }

  function refresh() {
    const g = slots[cur];
    for (const L of LOCI) {
      const k = genoKey(L.id, g[L.id]);
      for (const b of rows[L.id].children) b.setAttribute('aria-checked', String(b.dataset.v === k));
    }
    const ph = phenotype(g);
    $('#gen-slot-label').textContent = cur === 'mae' ? 'Égua' : 'Garanhão';
    $('#gen-name').textContent = ph.display;
    $('#gen-en').textContent = ph.color.en + (ph.gray ? ' → gray' : '') + (ph.mods.length ? ` · ${ph.mods.join(', ')}` : '');
    $('#gen-geno').textContent = genoString(g) || 'tudo selvagem/neutro';
    grayCtl.hidden = !ph.gray;
    const notes = $('#gen-notes');
    notes.replaceChildren(
      ...ph.warnings.map((w) => h(`li.w-${w.nivel}`, {}, w.texto)),
      ...ph.notes.map((n) => h('li', {}, n)),
    );
    drawCurrent();
    renderCross();
  }

  function renderCross() {
    const m = slots.mae, p = slots.pai;
    $('#cross-sub').textContent = `Égua ${phenotype(m).display.toLowerCase()} × garanhão ${phenotype(p).display.toLowerCase()}`;
    const colors = colorDistribution(m, p);
    const list = $('#cross-colors');
    list.replaceChildren();
    for (const c of colors.slice(0, 12)) {
      const cv = h('canvas', { width: 54, height: 40, 'aria-hidden': 'true' });
      const li = h('li', {}, [cv, h('div', {}, [h('span', {}, c.pt), h('span.mono.muted', { style: { fontSize: '.72rem' } }, ` ${c.en}`), h('div.bar', {}, h('span', { style: { width: `${c.p * 100}%` } }))]), h('span.p', {}, [asFraction(c.p), h('small', {}, `${fmt(c.p * 100, 1)}%`)])]);
      list.append(li);
      requestAnimationFrame(() => drawStill(cv, lookFor({ ...defaultGenotype(), ...c.example }), { build: 0.3 }, { shadow: false }));
    }
    if (colors.length > 12) list.append(h('li.nopic', {}, [h('span.muted', {}, `+ ${colors.length - 12} combinações raras`), h('span')]));
    const pats = patternOdds(m, p).filter((x) => x.p > 0);
    const pl = $('#cross-patterns');
    pl.replaceChildren(...(pats.length ? pats : [{ rotulo: 'Nenhum padrão branco, tordilho ou rosilho possível', p: 0, none: true }]).map((x) => h(`li.nopic${x.risco ? '.risk' : ''}`, {}, [
      h('div', {}, [h('span', {}, x.rotulo), x.none ? null : h('div.bar', {}, h('span', { style: { width: `${x.p * 100}%` } }))]),
      x.none ? h('span') : h('span.p', {}, [asFraction(x.p), h('small', {}, `${fmt(x.p * 100, 1)}%`)]),
    ])));
    const warn = $('#cross-warn');
    const lw = pats.find((x) => x.id === 'lwos');
    const cs = pats.find((x) => x.id === 'csnb');
    warn.replaceChildren(
      ...(lw ? [h('p.warn', {}, [h('strong', {}, 'Atenção: cruzamento frame × frame. '), `${asFraction(lw.p)} dos potros (${fmt(lw.p * 100)}%) nasceriam com síndrome do potro branco letal. Por isso se testa o gene O antes de acasalar dois overos.`])] : []),
      ...(cs ? [h('p.warn', {}, [h('strong', {}, 'LP × LP. '), `${asFraction(cs.p)} dos potros seriam LP/LP, com cegueira noturna congênita.`])] : []),
    );
  }

  refresh();
  new ResizeObserver(() => drawCurrent()).observe(canvas);
}
