// Atlas de raças: cartões, tabela, régua de alturas, ficha completa e jogo "Qual é a raça?".
import { BREEDS, TIPOS, REGIOES } from '../data/breeds.js';
import { EXTRA, STATUS, influenced } from '../data/breeds-extra.js';
import { lookFor, defaultGenotype, phenotype } from '../genetics/genetics.js';
import { Horse, headPoint } from '../engine/horse.js';
import { drawStill } from './still.js';
import { setupCanvas, loop, cssVar } from './canvas.js';
import { genBreed } from '../quiz/engine.js';
import { mulberry32 } from '../engine/horse.js';
import { $, $$, h, fmt, segmented, transition } from './dom.js';

const BY_ID = Object.fromEntries(BREEDS.map((b) => [b.id, b]));
const genoOf = (b) => ({ ...defaultGenotype(), ...Object.fromEntries(Object.entries(b.geno).map(([k, v]) => [k, v.split('/')])) });
export const breedLook = (b) => {
  const look = lookFor(genoOf(b), { grayLevel: b.grayLevel ?? 0.55, markings: b.markings || {} });
  if (b.flaxen) { look.mane = '#e8d2a0'; look.tail = '#e3cb98'; }
  return look;
};
export const breedMorph = (b) => ({ ...b.morph, height: b.morph.height ?? Math.round((b.altura[0] + b.altura[1]) / 2) });

/** cm → notação em palmos (15.2 hh). */
export function toHands(cm) {
  let inches = Math.round(cm / 2.54);
  const hands = Math.floor(inches / 4);
  return `${hands}.${inches - hands * 4} hh`;
}

/**
 * Escala única (px/cm) da régua: cabe na altura (cavalo ≈ 1,38 × cernelha com a cabeça; pessoa 1,75 m)
 * e na largura, deixando cada cavalo sobrepor o vizinho (comprimento ≈ 1,62 × cernelha) até `overlap` vagas.
 */
export function compareScale({ ground, slot, heights, overlap = 1.8 }) {
  const tall = Math.max(185, ...heights.map((x) => x * 1.38));
  const byHeight = (ground - 14) / tall;
  const byWidth = heights.length ? Math.min(...heights.map((x) => (slot * overlap) / (x * 1.62))) : Infinity;
  return Math.min(byHeight, byWidth);
}

/** Passo da grade (cm) para que as linhas fiquem a pelo menos `minPx` de distância. */
export function gridStep(k, minPx = 14) {
  return [25, 50, 100, 200, 500].find((s) => s * k >= minPx) ?? 1000;
}

/** Geometria da régua; tela estreita: margem menor, mais sobreposição e rótulos em duas linhas. */
export function compareLayout(w, n) {
  const narrow = w < 600;
  const left = narrow ? 64 : 120;
  return { narrow, left, person: left - (narrow ? 34 : 50), overlap: narrow ? 2.8 : 1.8, slot: (w - left) / Math.max(1, n) };
}

/**
 * Centro (px) de cada cavalo da régua. Se o último (o mais alto, à direita) passaria da borda
 * com a cabeça, a fila inteira recua (bug: cabeça do Shire cortada).
 */
export function compareCenters({ w, left, slot, k }, sel) {
  const cx = sel.map((_, i) => left + slot * (i + 0.5));
  if (!sel.length) return cx;
  const m = breedMorph(sel[sel.length - 1]);
  const pose = new Horse({ morph: m, gait: null }).pose();
  const reach = Math.max(headPoint(pose, m, 60, -5).x, headPoint(pose, m, 0, 22).x) * k * (m.height / 158);
  const over = cx[cx.length - 1] - 10 * k + reach + 6 - w;
  return over > 0 ? cx.map((x) => x - over) : cx;
}

const gaitFor = (b) => {
  if (b.id === 'islandes') return 'tolt';
  if (['mangalarga-marchador', 'campolina'].includes(b.id)) return 'batida';
  if (['paso-fino', 'paso-peruano', 'rocky-mountain', 'saddlebred'].includes(b.id)) return 'picada';
  if (b.id === 'standardbred' || b.id === 'orlov') return 'trote';
  if (b.id === 'przewalski' || b.tipo === 'feral') return 'trote';
  return 'passo';
};

const RULER_FONT = { name: '600 11px "Instrument Sans", sans-serif', sub: '10px "JetBrains Mono", monospace', short: '600 10px "Instrument Sans", sans-serif' };
const rulerName = (b) => b.nome.replace(/ \(.*\)/, '');
const rulerShort = (b) => `${rulerName(b).split(' ')[0]} ${breedMorph(b).height}`;
const rulerSub = (b) => `${breedMorph(b).height} cm · ${toHands(breedMorph(b).height)}`;

/**
 * Como escrever os nomes sob a régua sem encavalar, medindo o texto de verdade:
 * nome completo + altura numa linha só se couber; senão nome curto em 1, 2 ou 3 linhas alternadas.
 */
export function rulerLabels(ctx, sel, slot) {
  const fits = (ws, r) => ws.every((wd, i) => i + r >= ws.length || (wd + ws[i + r]) / 2 + 8 <= r * slot);
  const measure = (font, text) => { ctx.font = font; return sel.map((b) => ctx.measureText(text(b)).width); };
  const name = measure(RULER_FONT.name, rulerName), sub = measure(RULER_FONT.sub, rulerSub);
  if (fits(name.map((x, i) => Math.max(x, sub[i])), 1)) return { full: true, rows: 1 };
  const short = measure(RULER_FONT.short, rulerShort);
  return { full: false, rows: [1, 2].find((r) => fits(short, r)) ?? 3 };
}

/** Desenha a régua de alturas (todas as raças na mesma escala). color(nomeVarCSS) → cor. */
export function paintCompare(ctx, { w, h: H, dpr }, breeds, color) {
  ctx.clearRect(0, 0, w, H);
  const sel = breeds.slice().sort((a, b) => breedMorph(a).height - breedMorph(b).height);
  const n = sel.length;
  const { narrow, left, person: px, overlap, slot } = compareLayout(w, n);
  const labels = rulerLabels(ctx, sel, slot);
  const ground = H - (labels.rows === 3 ? 46 : 34);
  const k = compareScale({ ground, slot, overlap, heights: sel.map((b) => breedMorph(b).height) }); // px por cm, igual para todos
  // grade
  ctx.strokeStyle = color('--line');
  ctx.fillStyle = color('--ink-3');
  ctx.font = '10px "JetBrains Mono", monospace';
  ctx.lineWidth = 1;
  const step = gridStep(k);
  const topCm = Math.max(200, ...sel.map((b) => breedMorph(b).height * 1.45)); // grade só até um pouco acima do mais alto
  for (let cm = 0; cm * k <= ground - 8 && cm <= topCm; cm += step) {
    const y = ground - cm * k;
    ctx.beginPath(); ctx.moveTo(narrow ? 26 : 40, y); ctx.lineTo(w, y); ctx.stroke();
    if (cm % (step * 2) === 0) ctx.fillText(`${cm}`, 2, y + 3);
  }
  // pessoa
  ctx.fillStyle = color('--ink-2');
  const ph = 175 * k;
  ctx.beginPath(); ctx.arc(px, ground - ph + 11 * k, 11 * k, 0, Math.PI * 2); ctx.fill();
  ctx.fillRect(px - 9 * k, ground - ph + 23 * k, 18 * k, 70 * k);
  ctx.fillRect(px - 8 * k, ground - 84 * k, 7 * k, 84 * k);
  ctx.fillRect(px + 1 * k, ground - 84 * k, 7 * k, 84 * k);
  ctx.textAlign = 'center';
  ctx.fillText('1,75 m', px, ground + (labels.rows > 1 ? 27 : 14)); // com linhas alternadas, a de cima é do 1º cavalo
  ctx.textAlign = 'left';
  // cavalos: todos na mesma escala; em fila, os da direita (mais altos) ao fundo
  if (!n) return;
  const centers = compareCenters({ w, left, slot, k }, sel);
  for (let i = n - 1; i >= 0; i--) {
    const b = sel[i];
    const horse = new Horse({ look: breedLook(b), morph: breedMorph(b), gait: null, seed: i * 3 + 2 });
    const cx = centers[i];
    horse.draw(ctx, { x: cx - 10 * k, y: ground, pxPerCm: k, dpr });
  }
  sel.forEach((b, i) => {
    const m = breedMorph(b);
    const cx = centers[i];
    // linha da cernelha
    const wy = ground - m.height * k;
    ctx.strokeStyle = color('--rust');
    ctx.setLineDash([3, 3]);
    ctx.beginPath(); ctx.moveTo(cx - slot * 0.4, wy); ctx.lineTo(cx + slot * 0.35, wy); ctx.stroke();
    ctx.setLineDash([]);
    ctx.textAlign = 'center';
    ctx.fillStyle = color('--ink');
    if (!labels.full) {
      ctx.font = RULER_FONT.short;
      ctx.fillText(rulerShort(b), cx, ground + 14 + (i % labels.rows) * 13);
    } else {
      ctx.font = RULER_FONT.name;
      ctx.fillText(rulerName(b), cx, ground + 14);
      ctx.font = RULER_FONT.sub;
      ctx.fillStyle = color('--ink-3');
      ctx.fillText(rulerSub(b), cx, ground + 27);
    }
    ctx.textAlign = 'left';
  });
}

export function initBreeds() {
  const list = $('#breeds');
  if (!list) return;
  const state = { q: '', tipos: new Set(), regioes: new Set(), br: false, sort: 'nome', view: 'cards', cmp: ['falabella', 'shetland', 'crioulo', 'mangalarga-marchador', 'psi', 'shire'] };

  // ——— barra de filtros ———
  const tiposEl = $('#breed-tipos');
  const chip = (label, onToggle) => {
    const b = h('button.chip', { 'aria-pressed': 'false', onclick: () => { const on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', String(on)); onToggle(on); render(); } }, label);
    return b;
  };
  tiposEl.append(chip('🇧🇷 Brasileiras', (on) => { state.br = on; }));
  for (const [k, v] of Object.entries(TIPOS)) tiposEl.append(chip(v, (on) => (on ? state.tipos.add(k) : state.tipos.delete(k))));
  const regEl = h('div.chips', { 'aria-label': 'Filtrar por região' }, REGIOES.map((r) => chip(r, (on) => (on ? state.regioes.add(r) : state.regioes.delete(r)))));
  tiposEl.after(regEl);
  const sortEl = $('#breed-sort');
  sortEl.append(h('button', { role: 'radio', 'data-v': 'peso-', 'aria-checked': 'false' }, 'Mais pesados'));
  segmented(sortEl, { value: 'nome', onChange: (v) => { state.sort = v; render(); } });
  const viewEl = h('div.seg', { role: 'radiogroup', 'aria-label': 'Visualização' }, [
    h('button', { role: 'radio', 'data-v': 'cards' }, 'Cartões'), h('button', { role: 'radio', 'data-v': 'tabela' }, 'Tabela'),
  ]);
  sortEl.after(viewEl);
  segmented(viewEl, { value: 'cards', onChange: (v) => { state.view = v; render(); } });
  const count = h('span.mono.muted', { style: { fontSize: '.78rem' } });
  viewEl.after(count);
  const qIn = $('#breed-q');
  qIn.addEventListener('input', () => { state.q = qIn.value.trim().toLowerCase(); render(); });

  const tableHost = h('div.btable', { hidden: true });
  list.after(tableHost);

  // ——— cartões ———
  const io = new IntersectionObserver((es) => {
    for (const e of es) if (e.isIntersecting) { paintCard(e.target); io.unobserve(e.target); }
  }, { rootMargin: '300px' });
  const cards = {};
  for (const b of BREEDS) {
    const cv = h('canvas', { 'aria-hidden': 'true' });
    const cmpBtn = h('button.btn', { 'aria-pressed': String(state.cmp.includes(b.id)), onclick: () => toggleCmp(b.id) }, 'Comparar');
    const ex = EXTRA[b.id];
    const li = h('li.breed.card', { 'data-id': b.id }, [
      h('div.breed__pic', {}, [cv, h('span.tag', {}, TIPOS[b.tipo])]),
      h('div.breed__body', {}, [
        h('h3', {}, b.nome),
        h('p.orig', {}, b.origem),
        h('p.sig', {}, b.assinatura),
        h('div.breed__meta', {}, [
          h('span.mono', {}, `${b.altura[0]}–${b.altura[1]} cm · ${ex.peso[0]}–${ex.peso[1]} kg`),
          h('div.breed__actions', {}, [cmpBtn, h('button.btn.btn--solid', { onclick: () => openDialog(b.id) }, 'Ficha')]),
        ]),
      ]),
    ]);
    cards[b.id] = { li, cv, cmpBtn };
    io.observe(li);
  }
  function paintCard(li) {
    const b = BY_ID[li.dataset.id];
    drawStill(cards[b.id].cv, breedLook(b), breedMorph(b), { seed: b.id.length * 7 });
  }

  const matches = (b) => {
    const ex = EXTRA[b.id];
    if (state.br && !b.origem.includes('Brasil')) return false;
    if (state.tipos.size && !state.tipos.has(b.tipo)) return false;
    if (state.regioes.size && !state.regioes.has(b.regiao)) return false;
    if (!state.q) return true;
    const hay = [b.nome, b.origem, b.regiao, b.assinatura, b.registro, ...b.aptidoes, ...b.fatos, ...ex.pelagens, ex.temperamento, ...ex.andaduras].join(' ').toLowerCase();
    return state.q.split(/\s+/).every((w) => hay.includes(w));
  };
  const sorters = {
    nome: (a, b) => a.nome.localeCompare(b.nome, 'pt'),
    'alt-': (a, b) => b.altura[1] - a.altura[1],
    'alt+': (a, b) => a.altura[0] - b.altura[0],
    'peso-': (a, b) => EXTRA[b.id].peso[1] - EXTRA[a.id].peso[1],
  };

  let tableSort = { key: 'nome', dir: 1 };
  const COLS = [
    ['nome', 'Raça', (b) => b.nome],
    ['origem', 'Origem', (b) => b.origem],
    ['tipo', 'Tipo', (b) => TIPOS[b.tipo]],
    ['alt', 'Altura (cm)', (b) => b.altura[0], (b) => `${b.altura[0]}–${b.altura[1]}`],
    ['hh', 'Palmos', (b) => b.altura[0], (b) => `${toHands(b.altura[0])} – ${toHands(b.altura[1])}`],
    ['peso', 'Peso (kg)', (b) => EXTRA[b.id].peso[0], (b) => `${EXTRA[b.id].peso[0]}–${EXTRA[b.id].peso[1]}`],
    ['registro', 'Registro', (b) => b.registro],
    ['and', 'Andaduras', (b) => EXTRA[b.id].andaduras.length, (b) => EXTRA[b.id].andaduras.join(', ')],
    ['status', 'Status', (b) => EXTRA[b.id].status, (b) => STATUS[EXTRA[b.id].status]],
  ];

  function renderTable(items) {
    const col = COLS.find((c) => c[0] === tableSort.key);
    const sorted = items.slice().sort((a, b) => {
      const va = col[2](a), vb = col[2](b);
      return (typeof va === 'number' ? va - vb : String(va).localeCompare(String(vb), 'pt')) * tableSort.dir;
    });
    const table = h('table', {}, [
      h('caption.visually-hidden', {}, 'Tabela comparativa de raças'),
      h('thead', {}, h('tr', {}, COLS.map(([k, label]) => h('th', { scope: 'col', 'aria-sort': tableSort.key === k ? (tableSort.dir > 0 ? 'ascending' : 'descending') : 'none' },
        h('button', { onclick: () => { tableSort = { key: k, dir: tableSort.key === k ? -tableSort.dir : 1 }; render(); } }, [label, tableSort.key === k ? (tableSort.dir > 0 ? ' ↑' : ' ↓') : ''])))))
      ,
      h('tbody', {}, sorted.map((b) => h('tr', {}, COLS.map(([k, , get, show], i) => {
        const v = (show || get)(b);
        if (i === 0) return h('th', { scope: 'row' }, h('button.linkish', { onclick: () => openDialog(b.id) }, v));
        return h('td', { 'data-k': k, class: k === 'status' ? `st-${EXTRA[b.id].status}` : '' }, v);
      })))),
    ]);
    tableHost.replaceChildren(h('div.btable__scroll', {}, table));
  }

  function render() {
    const items = BREEDS.filter(matches).sort(sorters[state.sort]);
    count.textContent = `${items.length} de ${BREEDS.length} raças`;
    $('#breeds-empty').hidden = items.length > 0;
    const tableMode = state.view === 'tabela';
    list.hidden = tableMode;
    tableHost.hidden = !tableMode;
    sortEl.hidden = tableMode;
    if (tableMode) { renderTable(items); return; }
    transition(() => list.replaceChildren(...items.map((b) => cards[b.id].li)));
  }

  // ——— régua de alturas ———
  const cmpCanvas = $('#compare-canvas');
  const cmpHint = $('#compare-hint');
  const cst = setupCanvas(cmpCanvas, () => drawCompare());
  function toggleCmp(id) {
    const i = state.cmp.indexOf(id);
    if (i >= 0) state.cmp.splice(i, 1);
    else { state.cmp.push(id); if (state.cmp.length > 6) state.cmp.shift(); }
    for (const [bid, c] of Object.entries(cards)) c.cmpBtn.setAttribute('aria-pressed', String(state.cmp.includes(bid)));
    drawCompare();
  }
  function drawCompare() {
    const { ctx, w, h: H, dpr } = cst;
    if (!w) return;
    const sel = state.cmp.map((id) => BY_ID[id]);
    cmpHint.textContent = sel.length ? `${sel.length}/6 · em escala real · pessoa de 1,75 m` : 'Marque “Comparar” nos cartões.';
    paintCompare(ctx, { w, h: H, dpr }, sel, cssVar);
  }
  document.addEventListener('crina:theme', drawCompare);

  // ——— ficha completa ———
  const dlg = $('#breed-dlg');
  let dlgHorse = null, dlgAnim = null, dlgId = null;
  const dlgCanvas = h('canvas', { role: 'img' });
  let dst = null;
  function openDialog(id) {
    dlgId = id;
    const b = BY_ID[id];
    const ex = EXTRA[id];
    const ph = phenotype(genoOf(b));
    const inflBy = ex.influencias.map((i) => BY_ID[i]);
    const inflTo = influenced(id).map((i) => BY_ID[i]);
    const linkChips = (arr) => (arr.length ? h('div.chips', {}, arr.map((x) => h('button.chip', { onclick: () => openDialog(x.id) }, x.nome))) : h('p.muted', { style: { margin: 0 } }, 'nenhuma no atlas'));
    const idx = BREEDS.indexOf(b);
    const prev = BREEDS[(idx - 1 + BREEDS.length) % BREEDS.length], next = BREEDS[(idx + 1) % BREEDS.length];
    dlg.replaceChildren(
      h('button.btn.dlg__close', { onclick: () => dlg.close(), 'aria-label': 'Fechar' }, '✕'),
      h('div.dlg__in', {}, [
        h('div.dlg__pic', {}, [dlgCanvas, h('p.mono.muted.dlg__cap', {}, `Exemplar desenhado: ${ph.display.toLowerCase()} · andadura: ${gaitFor(b)}`)]),
        h('div.dlg__txt', {}, [
          h('p.kicker', {}, `${TIPOS[b.tipo]} · ${b.regiao}`),
          h('h3', {}, b.nome),
          h('p.muted', {}, b.origem),
          h('p', { style: { fontSize: '1.05rem' } }, b.assinatura),
          h('dl.facts-table', {}, [
            h('dt', {}, 'Altura'), h('dd', {}, `${b.altura[0]}–${b.altura[1]} cm (${toHands(b.altura[0])} a ${toHands(b.altura[1])})`),
            h('dt', {}, 'Peso'), h('dd', {}, `${ex.peso[0]}–${ex.peso[1]} kg`),
            h('dt', {}, 'Registro'), h('dd', {}, b.registro),
            h('dt', {}, 'Temperamento'), h('dd', {}, ex.temperamento),
            h('dt', {}, 'Aptidões'), h('dd', {}, b.aptidoes.join(', ')),
            h('dt', {}, 'Andaduras'), h('dd', {}, ex.andaduras.join(' · ')),
            h('dt', {}, 'Pelagens'), h('dd', {}, ex.pelagens.join(', ')),
            h('dt', {}, 'Situação'), h('dd', {}, h('span', { class: `st st-${ex.status}` }, STATUS[ex.status])),
          ]),
          h('h4.dlg__h', {}, 'Fatos'),
          h('ul.bullets', {}, b.fatos.map((f) => h('li', {}, f))),
          ex.famosos.length ? h('h4.dlg__h', {}, 'Nomes que marcaram') : null,
          ex.famosos.length ? h('ul.bullets', {}, ex.famosos.map(([n, d]) => h('li', {}, [h('strong', {}, n), ` — ${d}`]))) : null,
          h('h4.dlg__h', {}, 'Recebeu influência de'), linkChips(inflBy),
          h('h4.dlg__h', {}, 'Influenciou'), linkChips(inflTo),
          h('div.dlg__actions', {}, [
            h('button.btn', { onclick: () => { toggleCmp(id); openDialog(id); } }, state.cmp.includes(id) ? 'Tirar da régua' : 'Pôr na régua'),
            h('button.btn', { onclick: () => { document.dispatchEvent(new CustomEvent('crina:load-geno', { detail: { geno: genoOf(b), nome: b.nome } })); dlg.close(); document.getElementById('pelagens').scrollIntoView(); } }, 'Abrir pelagem no laboratório'),
          ]),
          h('div.dlg__nav', {}, [
            h('button.btn.btn--ghost', { onclick: () => openDialog(prev.id) }, `← ${prev.nome}`),
            h('button.btn.btn--ghost', { onclick: () => openDialog(next.id) }, `${next.nome} →`),
          ]),
        ]),
      ]),
    );
    dlgCanvas.setAttribute('aria-label', `${b.nome} em movimento`);
    if (!dlg.open) dlg.showModal();
    dlgHorse = new Horse({ look: breedLook(b), morph: breedMorph(b), gait: gaitFor(b), seed: 5 });
    if (!dst) {
      dst = setupCanvas(dlgCanvas, () => drawDlg(0));
      dlgAnim = loop(dlgCanvas, drawDlg);
    }
    dlgAnim.start();
    drawDlg(0);
    dlg.querySelector('.dlg__txt').scrollTop = 0;
  }
  function drawDlg(dt) {
    if (!dst || !dlgHorse || !dlg.open) return;
    const { ctx, w, h: H, dpr } = dst;
    if (!w) return;
    dlgHorse.update(dt, 0.45);
    ctx.clearRect(0, 0, w, H);
    const m = dlgHorse.morph;
    const k = Math.min((H * 0.8) / (190 * 1.38), (w * 0.9) / (190 * 1.62)); // escala comum (190 cm de referência)
    dlgHorse.draw(ctx, { x: w * 0.47, y: H * 0.8, pxPerCm: k, dpr });
    ctx.strokeStyle = cssVar('--line-2');
    ctx.beginPath(); ctx.moveTo(0, H * 0.8 + 1); ctx.lineTo(w, H * 0.8 + 1); ctx.stroke();
    ctx.fillStyle = cssVar('--ink-3');
    ctx.font = '10px "JetBrains Mono", monospace';
    ctx.fillText(`escala comum: ${m.height} cm na cernelha`, 12, H * 0.8 + 16);
  }
  dlg.addEventListener('keydown', (e) => {
    if (!dlgId) return;
    const i = BREEDS.findIndex((b) => b.id === dlgId);
    if (e.key === 'ArrowRight') openDialog(BREEDS[(i + 1) % BREEDS.length].id);
    if (e.key === 'ArrowLeft') openDialog(BREEDS[(i - 1 + BREEDS.length) % BREEDS.length].id);
  });
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });

  // ——— jogo: qual é a raça? ———
  initGuessGame(openDialog);

  render();
  drawCompare();
}

function initGuessGame(openDialog) {
  const host = h('div.guess.card');
  $('#compare').after(host);
  const rnd = mulberry32(Date.now() % 1e9);
  const stats = JSON.parse(localStorage.getItem('crina:guess') || '{"pts":0,"jogos":0,"seq":0,"melhor":0}');
  let q = null, shown = 1, done = false;
  const cv = h('canvas', { role: 'img', 'aria-label': 'Exemplar misterioso' });
  const save = () => { try { localStorage.setItem('crina:guess', JSON.stringify(stats)); } catch (e) { /* ok */ } };

  function next() {
    q = genBreed(rnd);
    q.order = q.opts.map((_, i) => i).sort(() => rnd() - 0.5);
    shown = 1; done = false;
    paint();
  }
  function paint() {
    const b = BREEDS.find((x) => x.nome === q.opts[q.ans]);
    host.replaceChildren(
      h('div.guess__head', {}, [
        h('div', {}, [h('p.kicker', {}, 'Desafio'), h('h3', {}, 'Qual é a raça?')]),
        h('p.mono.muted', {}, `pontos ${stats.pts} · sequência ${stats.seq} · melhor ${stats.melhor}`),
      ]),
      h('div.guess__body', {}, [
        h('div.guess__pic', {}, cv),
        h('div', {}, [
          h('ol.guess__clues', {}, q.clues.slice(0, shown).map((c, i) => h('li', {}, [h('span.mono', {}, `pista ${i + 1}`), c]))),
          !done && shown < q.clues.length ? h('button.btn.btn--ghost', { onclick: () => { shown++; paint(); } }, `Mais uma pista (vale ${3 - shown} pt)`) : null,
          h('div.guess__opts', {}, q.order.map((i) => {
            const right = i === q.ans;
            return h(`button.opt${done ? (right ? '.right' : '') : ''}`, { disabled: done, onclick: () => answer(i) }, q.opts[i]);
          })),
          done ? h('div.q__actions', {}, [h('button.btn.btn--solid', { onclick: next }, 'Próxima raça'), h('button.btn', { onclick: () => openDialog(b.id) }, `Ver ficha: ${b.nome}`)]) : null,
        ]),
      ]),
    );
    requestAnimationFrame(() => drawStill(cv, breedLook(b), breedMorph(b), { seed: 13, fitHeight: 185 }));
  }
  function answer(i) {
    done = true;
    stats.jogos++;
    if (i === q.ans) { stats.pts += 4 - shown; stats.seq++; stats.melhor = Math.max(stats.melhor, stats.seq); }
    else stats.seq = 0;
    save();
    paint();
    const btns = $$('.guess__opts button', host);
    const chosen = btns[q.order.indexOf(i)];
    if (i !== q.ans) chosen.classList.add('wrong');
  }
  next();
}
