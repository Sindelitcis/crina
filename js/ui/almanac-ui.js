// Almanaque: fatos com número em destaque, filtro por categoria e sorteio.
import { FACTS, FACT_CATS } from '../data/facts.js';
import { $, h } from './dom.js';

export function initAlmanac() {
  const host = $('#facts');
  if (!host) return;
  const catsEl = $('#alm-cats');
  let cat = null;
  const cards = FACTS.map((f) => h('article.fact.card', { 'data-cat': f.cat }, [
    h('span.fact__n', {}, f.n), h('span.fact__u', {}, f.u), h('p', {}, f.t), h('span.fact__cat', {}, FACT_CATS[f.cat]),
  ]));
  host.replaceChildren(...cards);
  const btns = [];
  const set = (c) => {
    cat = c;
    btns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.c === (c ?? ''))));
    cards.forEach((el) => { el.hidden = !!c && el.dataset.cat !== c; });
  };
  const mk = (label, c) => { const b = h('button.chip', { 'data-c': c ?? '', onclick: () => set(c) }, label); btns.push(b); return b; };
  catsEl.append(mk(`Todos (${FACTS.length})`, null), ...Object.entries(FACT_CATS).map(([k, v]) => mk(v, k)));
  set(null);
  let last = -1;
  $('#alm-random').addEventListener('click', () => {
    const vis = cards.filter((c) => !c.hidden);
    let i;
    do { i = Math.floor(Math.random() * vis.length); } while (vis.length > 1 && vis[i] === cards[last]);
    const el = vis[i];
    last = cards.indexOf(el);
    cards.forEach((c) => c.classList.remove('flash'));
    el.classList.add('flash');
    el.scrollIntoView({ block: 'center' });
    setTimeout(() => el.classList.remove('flash'), 2600);
  });
}
