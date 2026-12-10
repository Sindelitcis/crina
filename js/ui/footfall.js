// Diagrama de apoios (estilo Hildebrand) em SVG.
import { LEGS, LEG_LABEL, supportAt, legPhase } from '../engine/gaits.js';

const NS = 'http://www.w3.org/2000/svg';
const ORDER = ['LH', 'LF', 'RF', 'RH'];

export function footfallSVG(gait, { cycles = 2, width = 640, cursor = true } = {}) {
  const padL = 34, padR = 8, rowH = 20, gap = 7, top = 6;
  const W = width, plotW = W - padL - padR;
  const H = top + ORDER.length * (rowH + gap) + 18;
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.setAttribute('class', 'footfall');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', `Diagrama de apoios: ${gait.nome}`);
  const el = (tag, attrs) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); svg.append(e); return e; };
  const x = (t) => padL + (t / cycles) * plotW;

  // faixas de suspensão
  const N = 400;
  let start = null;
  for (let i = 0; i <= N * cycles; i++) {
    const t = i / N;
    const susp = i < N * cycles && supportAt(gait, t % 1).length === 0;
    if (susp && start === null) start = t;
    if (!susp && start !== null) { el('rect', { x: x(start), y: top - 3, width: x(t) - x(start), height: ORDER.length * (rowH + gap) + 1, class: 'susp' }); start = null; }
  }
  for (let c = 0; c <= cycles; c++) el('line', { x1: x(c), x2: x(c), y1: top - 4, y2: H - 14, class: 'grid' });
  for (let c = 0; c < cycles * 4; c++) el('line', { x1: x(c / 4), x2: x(c / 4), y1: H - 16, y2: H - 12, class: 'grid' });

  ORDER.forEach((leg, r) => {
    const y = top + r * (rowH + gap);
    const lbl = el('text', { x: 0, y: y + rowH * 0.72 });
    lbl.textContent = LEG_LABEL[leg];
    for (let c = -1; c < cycles; c++) {
      const s = c + gait.offsets[leg];
      const e = s + gait.duty;
      const a = Math.max(0, s), b = Math.min(cycles, e);
      if (b > a) el('rect', { x: x(a), y, width: x(b) - x(a), height: rowH, rx: 3, class: `bar${leg.startsWith('L') ? ' near' : ''}` });
    }
  });
  const t = el('text', { x: padL, y: H - 2 });
  t.textContent = 'ciclo 1';
  const t2 = el('text', { x: x(1) + 2, y: H - 2 });
  t2.textContent = 'ciclo 2';
  let cur = null;
  if (cursor) cur = el('line', { x1: x(0), x2: x(0), y1: top - 5, y2: H - 14, class: 'cursor' });
  return { svg, setPhase: (p) => { if (cur) { const xx = x(p % 1); cur.setAttribute('x1', xx); cur.setAttribute('x2', xx); } } };
}

/** Largura (px) do desenho para um espaço de `hostW` px: o SVG é desenhado no tamanho real, com texto legível. */
export const footfallWidth = (hostW) => Math.round(Math.min(1000, Math.max(260, hostW || 640)));

/**
 * Coloca o diagrama em `host` com a largura real dele e redesenha se ela mudar (girar o celular,
 * redimensionar a janela). Sem isso o viewBox fixo de 640 encolhia o texto para ~5 px no celular.
 */
export function mountFootfall(host, gait, opts = {}) {
  let ff = null, w = 0, phase = 0;
  const build = () => {
    const nw = footfallWidth(host.clientWidth);
    if (ff && Math.abs(nw - w) < 6) return;
    w = nw;
    ff = footfallSVG(gait, { ...opts, width: w });
    if (opts.label) ff.svg.setAttribute('aria-label', opts.label);
    ff.setPhase(phase);
    host.replaceChildren(ff.svg);
  };
  build();
  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(build) : null;
  if (ro) ro.observe(host);
  return {
    get svg() { return ff.svg; },
    setPhase: (p) => { phase = p; ff.setPhase(p); },
    disconnect: () => ro && ro.disconnect(),
  };
}

/** Pontos de apoio vistos de cima (para o HUD). */
export function supportDots(g, gait, phase) {
  const pos = { LF: [16, 14], RF: [44, 14], LH: [16, 76], RH: [44, 76] };
  const down = new Set(gait ? supportAt(gait, phase) : LEGS);
  g.innerHTML = '';
  const NSs = 'http://www.w3.org/2000/svg';
  const body = document.createElementNS(NSs, 'rect');
  Object.entries({ x: 18, y: 10, width: 24, height: 70, rx: 12, fill: 'none', stroke: 'currentColor', 'stroke-opacity': 0.25 }).forEach(([k, v]) => body.setAttribute(k, v));
  g.append(body);
  for (const [leg, [cx, cy]] of Object.entries(pos)) {
    const c = document.createElementNS(NSs, 'circle');
    c.setAttribute('cx', cx); c.setAttribute('cy', cy); c.setAttribute('r', 7);
    c.setAttribute('fill', down.has(leg) ? (leg.startsWith('L') ? 'var(--rust)' : 'var(--ink)') : 'none');
    c.setAttribute('stroke', 'currentColor'); c.setAttribute('stroke-opacity', 0.5);
    g.append(c);
  }
  return [...down];
}

export { legPhase };
