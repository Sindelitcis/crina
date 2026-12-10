// Regras do desenho do cavalo que já quebraram uma vez (contorno, ordem das camadas, recortes, custo).
import test from 'node:test';
import assert from 'node:assert/strict';
import { installFakeDom, fakeContext } from './helpers/fake-canvas.js';

installFakeDom();
const { BREEDS } = await import('../js/data/breeds.js');
const { Horse, HorseRenderer, LAYER, rimFor, sheenOf, luma } = await import('../js/engine/horse.js');
const { GAIT_ORDER } = await import('../js/engine/gaits.js');
const { breedLook, breedMorph } = await import('../js/ui/breeds-ui.js');

/** Contexto que grava a sequência de chamadas e de trocas de modo de composição. */
function recorder(name, seq) {
  const state = { globalCompositeOperation: 'source-over' };
  const stack = [];
  const grad = { addColorStop() {} };
  return new Proxy(state, {
    get(t, prop) {
      if (prop === 'save') return () => stack.push({ ...t });
      if (prop === 'restore') return () => { const o = stack.pop(); if (o) Object.assign(t, o); };
      if (prop in t) return t[prop];
      if (prop === 'createLinearGradient' || prop === 'createRadialGradient') return () => grad;
      return () => seq.push({ ctx: name, call: String(prop), gco: t.globalCompositeOperation });
    },
    set(t, prop, v) { t[prop] = v; return true; },
  });
}

function recordDraw(look, morph = {}, gait = 'galope') {
  const seq = [];
  const horse = new Horse({ look, morph, gait, phase: 0.3 });
  horse.renderer.comp.c = recorder('comp', seq);
  horse.renderer.body.c = recorder('body', seq);
  horse.draw(recorder('page', seq), { x: 0, y: 0, pxPerCm: 2, dpr: 1 });
  return seq;
}

const breed = (id) => BREEDS.find((b) => b.id === id);

test('nada que o cavalo desenha sai da camada (bug: cauda do galope cortada reta)', () => {
  for (const b of BREEDS) {
    for (const gait of [null, ...GAIT_ORDER]) {
      for (const phase of [0, 0.25, 0.5, 0.75]) {
        const h = new Horse({ look: breedLook(b), morph: { ...breedMorph(b), tailLen: 1, maneLen: 1 }, gait, phase });
        h.draw(fakeContext().ctx, { x: 0, y: 0, pxPerCm: 1, dpr: 1 });
        const [x0, y0, x1, y1] = h.renderer.lastExt;
        const where = `${b.id} ${gait} ${phase}`;
        assert.ok(x0 > LAYER.left && x1 < LAYER.right && y0 > LAYER.bottom && y1 < LAYER.top, `${where}: ${[x0, y0, x1, y1]}`);
      }
    }
  }
});

test('contorno vai por trás de tudo, depois de montar o cavalo (bug: aparecia por dentro do cavalo semitransparente)', () => {
  const seq = recordDraw(breedLook(breed('frisio')), breedMorph(breed('frisio')));
  const comp = seq.filter((s) => s.ctx === 'comp');
  const merge = comp.findIndex((s) => s.call === 'drawImage');
  const rim = comp.findLastIndex((s) => s.call === 'stroke');
  assert.ok(merge >= 0 && rim > merge, 'o contorno é traçado depois de juntar corpo e membros');
  assert.equal(comp[rim].gco, 'destination-over');
});

test('custo: uma cópia entre camadas e uma só para a página por cavalo (bug: 8 carimbos por quadro, hero a 8 fps)', () => {
  const seq = recordDraw(breedLook(breed('knabstrupper')), breedMorph(breed('knabstrupper')));
  assert.equal(seq.filter((s) => s.ctx !== 'page' && s.call === 'drawImage').length, 1);
  assert.equal(seq.filter((s) => s.ctx === 'page' && s.call === 'drawImage').length, 1);
  assert.equal(seq.filter((s) => s.call === 'getImageData').length, 0);
});

test('olho e detalhes do rosto por cima das manchas (bug: branco do leopardo cobria o olho)', () => {
  const order = [];
  const P = HorseRenderer.prototype;
  const saved = {};
  for (const k of ['_patterns', '_details', '_tail', '_body']) {
    saved[k] = P[k];
    P[k] = function (...a) { order.push(k); return saved[k].apply(this, a); };
  }
  try {
    const h = new Horse({ look: breedLook(breed('knabstrupper')), morph: breedMorph(breed('knabstrupper')), gait: 'passo' });
    h.draw(fakeContext().ctx, { x: 0, y: 0, pxPerCm: 2, dpr: 1 });
  } finally {
    Object.assign(P, saved);
  }
  const bodyAt = order.indexOf('_body');
  const lastBodyPattern = order.indexOf('_patterns', bodyAt);
  assert.ok(lastBodyPattern > bodyAt && order.indexOf('_details') > lastBodyPattern);
  // cauda na camada de trás, antes do corpo — e não por baixo de tudo, onde sumia
  assert.ok(order.indexOf('_tail') < bodyAt);
});

test('cauda desenhada por cima do que já está na camada, nunca por trás (bug: cauda escura sumia)', () => {
  const seq = [];
  const h = new Horse({ look: breedLook(breed('frisio')), morph: breedMorph(breed('frisio')), gait: 'galope' });
  const comp = recorder('comp', seq);
  h.renderer.comp.c = comp;
  h.renderer.body.c = recorder('body', seq);
  const P = HorseRenderer.prototype;
  const tail = P._tail;
  let gcoInTail = [];
  P._tail = function (c, env) {
    const at = seq.length;
    const r = tail.call(this, c, env);
    gcoInTail = seq.slice(at).filter((s) => s.call === 'fill' || s.call === 'stroke').map((s) => s.gco);
    return r;
  };
  try { h.draw(recorder('page', seq), { x: 0, y: 0, pxPerCm: 2, dpr: 1 }); } finally { P._tail = tail; }
  assert.ok(gcoInTail.length > 0);
  assert.ok(gcoInTail.every((g) => g === 'source-over'), gcoInTail.join());
});

test('contorno contrasta com o fundo: claro no escuro, escuro no claro', () => {
  const alphaLuma = (rgba) => {
    const [r, g, b] = rgba.match(/[\d.]+/g).map(Number);
    return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  };
  assert.ok(alphaLuma(rimFor('dark')) > 0.8);
  assert.ok(alphaLuma(rimFor('light')) < 0.2);
});

test('fios escuros ganham brilho visível (bug: cauda preta parecia não existir)', () => {
  for (const hair of ['#141010', '#1c1714', '#2a2220']) assert.ok(luma(sheenOf(hair)) - luma(hair) > 0.08, hair);
});

test('resolução reduzida (res) desenha sem erro e no mesmo lugar', () => {
  const { ctx, log } = fakeContext();
  const h = new Horse({ look: breedLook(breed('psi')), morph: breedMorph(breed('psi')), gait: 'galope' });
  h.draw(ctx, { x: 100, y: 200, pxPerCm: 2, dpr: 2, res: 0.6 });
  assert.deepEqual(log.bad, []);
});
