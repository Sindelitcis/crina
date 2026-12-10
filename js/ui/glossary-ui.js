// Glossário filtrável (ignora acentos e maiúsculas).
import { GLOSSARY } from '../data/glossary.js';
import { $, h } from './dom.js';

export const norm = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export function initGlossary() {
  const host = $('#glo');
  if (!host) return;
  const sorted = GLOSSARY.slice().sort((a, b) => a[0].localeCompare(b[0], 'pt'));
  const rows = sorted.map(([t, d]) => {
    const el = h('div', {}, [h('dt', {}, t), h('dd', {}, d)]);
    el.dataset.hay = norm(`${t} ${d}`);
    return el;
  });
  host.replaceChildren(...rows);
  const q = $('#glo-q');
  const empty = h('p.muted', { hidden: true }, 'Nenhum termo encontrado.');
  host.after(empty);
  q.placeholder = `Filtrar ${rows.length} termos…`;
  q.addEventListener('input', () => {
    const words = norm(q.value.trim()).split(/\s+/).filter(Boolean);
    let n = 0;
    rows.forEach((r) => { const on = words.every((w) => r.dataset.hay.includes(w)); r.hidden = !on; n += on; });
    empty.hidden = n > 0;
  });
}
