// Linha do tempo cavalo × humanidade, filtrável por tema.
import { HISTORY } from '../data/history.js';
import { $, h, fmt } from './dom.js';

const TAG_LABEL = {
  arte: 'Arte', domesticação: 'Domesticação', guerra: 'Guerra', equitação: 'Equitação', tecnologia: 'Tecnologia',
  américas: 'Américas', brasil: 'Brasil', raças: 'Raças', ciência: 'Ciência', conservação: 'Conservação',
};

/** "há quanto tempo", relativo ao ano atual. */
export function agoLabel(ano, now = new Date().getFullYear()) {
  const d = now - ano;
  if (d >= 10000) return `há ~${fmt(Math.round(d / 1000))} mil anos`;
  if (d >= 1000) return `há ~${fmt(Math.round(d / 100) * 100)} anos`;
  return `há ${fmt(d)} anos`;
}

export function initHistory() {
  const list = $('#timeline');
  if (!list) return;
  const tagsEl = $('#hist-tags');
  const active = new Set();
  const tags = [...new Set(HISTORY.map((e) => e.tag))];
  const items = HISTORY.map((e) => h('li.tl', { 'data-tag': e.tag }, [
    h('div.tl__when', {}, [e.rotulo, h('span.tl__ago', {}, agoLabel(e.ano))]),
    h('div.tl__what', {}, [h('span.tag', {}, TAG_LABEL[e.tag] || e.tag), h('h3', {}, e.titulo), h('p', {}, e.texto)]),
  ]));
  list.replaceChildren(...items);
  const count = h('span.mono.muted', { style: { fontSize: '.78rem', alignSelf: 'center' } });
  const apply = () => {
    let n = 0;
    items.forEach((li) => { const on = !active.size || active.has(li.dataset.tag); li.hidden = !on; n += on; });
    count.textContent = `${n} de ${items.length} marcos`;
  };
  for (const t of tags) {
    const b = h('button.chip', {
      'aria-pressed': 'false',
      onclick: () => { const on = !active.has(t); on ? active.add(t) : active.delete(t); b.setAttribute('aria-pressed', String(on)); apply(); },
    }, TAG_LABEL[t] || t);
    tagsEl.append(b);
  }
  tagsEl.append(count);
  apply();
}
