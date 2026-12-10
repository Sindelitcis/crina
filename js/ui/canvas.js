// Canvas com DPR, redimensionamento e laço de animação que pausa fora da tela.

export const motionOK = () => document.documentElement.dataset.motion !== 'reduced';

export function setupCanvas(canvas, onResize) {
  const ctx = canvas.getContext('2d');
  const state = { ctx, w: 0, h: 0, dpr: 1 };
  const fit = () => {
    const r = canvas.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.max(1, Math.round(r.width)), hgt = Math.max(1, Math.round(r.height));
    if (w === state.w && hgt === state.h && dpr === state.dpr) return;
    Object.assign(state, { w, h: hgt, dpr });
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(hgt * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    onResize && queueMicrotask(() => onResize(state));
  };
  new ResizeObserver(fit).observe(canvas);
  fit();
  return state;
}

/**
 * Laço de animação: chama tick(dt) só enquanto o canvas está visível.
 * Com movimento reduzido, desenha um quadro estático (dt = 0) quando pedido.
 */
export function loop(canvas, tick, opts = {}) {
  let visible = false, raf = 0, last = 0;
  // force(): animação iniciada explicitamente pela pessoa (ex.: botão Animar) vale mesmo com movimento reduzido
  const allowed = () => motionOK() || (opts.force && opts.force());
  const frame = (t) => {
    const dt = last ? Math.min(0.05, (t - last) / 1000) : 0;
    last = t;
    tick(allowed() ? dt : 0);
    if (visible && allowed()) raf = requestAnimationFrame(frame);
    else raf = 0;
  };
  const start = () => { if (!raf) { last = 0; raf = requestAnimationFrame(frame); } };
  new IntersectionObserver((es) => { visible = es[0].isIntersecting; if (visible) start(); }, { rootMargin: '100px' }).observe(canvas);
  document.addEventListener('crina:motion', () => { if (visible) start(); });
  return { redraw: () => { if (!raf) requestAnimationFrame((t) => { last = t; tick(0); }); }, start };
}

/** Cor de uma variável CSS. */
export const cssVar = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
