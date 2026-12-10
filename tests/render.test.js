// Desenha de verdade (num canvas falso) para pegar erros de execução e contas com NaN.
import test from 'node:test';
import assert from 'node:assert/strict';
import { installFakeDom, fakeContext } from './helpers/fake-canvas.js';

const domLog = installFakeDom();
const { BREEDS } = await import('../js/data/breeds.js');
const { Horse } = await import('../js/engine/horse.js');
const { GAIT_ORDER } = await import('../js/engine/gaits.js');
const { breedLook, breedMorph, paintCompare } = await import('../js/ui/breeds-ui.js');

test('todas as raças se desenham, paradas e em todas as andaduras, sem NaN', () => {
  for (const b of BREEDS) {
    for (const gait of [null, ...GAIT_ORDER]) {
      const { ctx, log } = fakeContext();
      const horse = new Horse({ look: breedLook(b), morph: breedMorph(b), gait, phase: 0.37 });
      horse.draw(ctx, { x: 200, y: 180, pxPerCm: 0.8, dpr: 1 });
      assert.deepEqual(log.bad, [], `${b.id} ${gait}`);
    }
  }
  assert.deepEqual(domLog.bad, []);
});

test('régua de alturas desenha (bug: variável removida deixava o canvas em branco)', () => {
  const { ctx, log } = fakeContext();
  const sel = ['falabella', 'shetland', 'crioulo', 'mangalarga-marchador', 'psi', 'shire'].map((id) => BREEDS.find((b) => b.id === id));
  assert.ok(sel.every(Boolean));
  paintCompare(ctx, { w: 900, h: 300, dpr: 1 }, sel, () => '#000');
  assert.ok(log.calls > 50);
  assert.deepEqual(log.bad, []);
  // vazio também não quebra
  paintCompare(fakeContext().ctx, { w: 900, h: 300, dpr: 1 }, [], () => '#000');
});
