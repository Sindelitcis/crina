// Utilitários de DOM pequenos.
export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

/** Cria elemento: h('div.card', { onclick }, [filhos]) */
export function h(tag, props = {}, children = []) {
  const [name, ...classes] = tag.split('.');
  const el = document.createElement(name || 'div');
  if (classes.length) el.className = classes.join(' ');
  for (const [k, v] of Object.entries(props || {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'html') el.innerHTML = v;
    else if (k === 'text') el.textContent = v;
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else if (k in el && typeof v !== 'string') el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of [].concat(children)) if (c !== null && c !== undefined && c !== false) el.append(c.nodeType ? c : document.createTextNode(String(c)));
  return el;
}

export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const fmt = (n, d = 0) => n.toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d });

/** Grupo de botões exclusivo (radio/seg). */
export function segmented(container, { value, onChange, attr = 'aria-checked' }) {
  const btns = $$('button', container);
  const set = (v) => btns.forEach((b) => b.setAttribute(attr, String(b.dataset.v === v || b.dataset.mode === v || b.dataset.tab === v)));
  btns.forEach((b) => b.addEventListener('click', () => { const v = b.dataset.v ?? b.dataset.mode ?? b.dataset.tab; set(v); onChange(v); }));
  // navegação por setas
  container.addEventListener('keydown', (e) => {
    if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
    const i = btns.indexOf(document.activeElement);
    if (i < 0) return;
    const n = btns[(i + (e.key === 'ArrowRight' ? 1 : btns.length - 1)) % btns.length];
    n.focus(); n.click(); e.preventDefault();
  });
  if (value !== undefined) set(value);
  return { set };
}

/** Executa uma troca de DOM com View Transition quando disponível e permitido. */
export function transition(fn) {
  // aba oculta: a transição seria abortada (InvalidStateError) — troca direto
  if (!document.startViewTransition || document.hidden || document.documentElement.dataset.motion === 'reduced') { fn(); return; }
  const vt = document.startViewTransition(fn);
  // abortos (ex.: aba escondida no meio) não devem virar erro não tratado
  for (const p of [vt.ready, vt.finished, vt.updateCallbackDone]) p?.catch(() => {});
}

/** replaceChildren que ignora null/undefined/false (replaceChildren puro escreveria "null" na página). */
export function mount(el, ...kids) {
  el.replaceChildren(...kids.flat().filter((k) => k !== null && k !== undefined && k !== false));
  return el;
}

/**
 * Distância do topo para um painel sticky: o normal é logo abaixo da barra do topo; se o painel for
 * mais alto que a tela, o topo fica negativo para que a parte de baixo também chegue a aparecer.
 */
export function stickyTop(viewH, elH, top = 80, gap = 16) {
  return Math.min(top, viewH - elH - gap);
}

/** Mantém o `top` de um painel sticky certo quando ele ou a janela mudam de tamanho. */
export function fitSticky(el, top = 80) {
  if (!el) return;
  const upd = () => { el.style.top = `${stickyTop(innerHeight, el.offsetHeight, top)}px`; };
  new ResizeObserver(upd).observe(el);
  addEventListener('resize', upd);
  upd();
}

/**
 * Mostra um item dentro de uma barra com rolagem horizontal mexendo SÓ na barra.
 * (scrollIntoView rolaria a página inteira junto e brigaria com a rolagem da pessoa.)
 */
export function revealInStrip(strip, item, pad = 16) {
  const s = strip.getBoundingClientRect(), r = item.getBoundingClientRect();
  const left = r.left - s.left + strip.scrollLeft;
  const right = left + r.width;
  if (left - pad < strip.scrollLeft) strip.scrollTo({ left: Math.max(0, left - pad), behavior: 'auto' });
  else if (right + pad > strip.scrollLeft + strip.clientWidth) strip.scrollTo({ left: right + pad - strip.clientWidth, behavior: 'auto' });
}
