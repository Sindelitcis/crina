// Canvas 2D falso para testes de desenho em Node: aceita qualquer chamada, registra contagens
// e falha se algum número passado for NaN/Infinity (sinal de conta quebrada).

export function fakeContext(log = { calls: 0, bad: [] }) {
  const store = {};
  const grad = { addColorStop() {} };
  const ctx = new Proxy(store, {
    get(t, prop) {
      if (prop in t) return t[prop];
      if (prop === 'canvas') return { width: 300, height: 150 };
      if (prop === 'measureText') return (s) => ({ width: String(s).length * 6 });
      if (prop === 'getLineDash') return () => [];
      if (prop === 'createLinearGradient' || prop === 'createRadialGradient' || prop === 'createPattern') return () => grad;
      return (...args) => {
        log.calls++;
        for (const a of args) if (typeof a === 'number' && !Number.isFinite(a)) log.bad.push(`${String(prop)}(${args.join(', ')})`);
      };
    },
    set(t, prop, v) { t[prop] = v; return true; },
  });
  return { ctx, log };
}

/** Elemento DOM/SVG mínimo: atributos, filhos e texto. */
function fakeNode() {
  const attrs = {};
  return {
    children: [], textContent: '',
    setAttribute(k, v) { attrs[k] = String(v); },
    getAttribute(k) { return attrs[k] ?? null; },
    append(...c) { this.children.push(...c); },
  };
}

/** Instala document/Path2D/window mínimos. */
export function installFakeDom() {
  const log = { calls: 0, bad: [] };
  globalThis.window ??= { devicePixelRatio: 1 };
  globalThis.Path2D ??= class { moveTo() {} lineTo() {} bezierCurveTo() {} quadraticCurveTo() {} closePath() {} arc() {} ellipse() {} rect() {} addPath() {} };
  globalThis.document = {
    hidden: false,
    documentElement: { dataset: {} },
    createElement: () => ({ width: 0, height: 0, getContext: () => fakeContext(log).ctx }),
    createElementNS: () => fakeNode(),
  };
  return log;
}
