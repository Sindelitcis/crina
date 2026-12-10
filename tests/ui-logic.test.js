// Lógica pura das interfaces (sem DOM).
import test from 'node:test';
import assert from 'node:assert/strict';
import { toHands, compareScale } from '../js/ui/breeds-ui.js';
import { answerText } from '../js/ui/quiz-ui.js';
import { agoLabel } from '../js/ui/history-ui.js';
import { norm } from '../js/ui/glossary-ui.js';
import { buildRound } from '../js/quiz/engine.js';

test('toHands: polegadas depois do ponto (0–3)', () => {
  assert.equal(toHands(147.32), '14.2 hh');
  assert.equal(toHands(152.4), '15.0 hh');
  assert.equal(toHands(162.56), '16.0 hh');
  for (let cm = 60; cm < 200; cm += 0.7) assert.match(toHands(cm), /^\d+\.[0-3] hh$/);
});

test('régua: uma só escala, sem nada saindo da área (bug: cavalos “reduzidos” individualmente)', () => {
  const heights = [78, 98, 145, 149, 164, 178];
  const ground = 266, slot = (1200 - 120) / heights.length;
  const k = compareScale({ ground, slot, heights });
  assert.ok(k > 0);
  for (const h of heights) {
    assert.ok(h * 1.38 * k <= ground - 14 + 1e-9, 'cabe na altura');
    assert.ok(h * 1.62 * k <= slot * 1.8 + 1e-9, 'sobreposição limitada');
  }
  assert.ok(175 * k <= ground, 'a pessoa cabe');
  // em tela larga a escala é limitada pela altura (escala “cheia”)
  assert.equal(k, (ground - 14) / (178 * 1.38));
});

test('quiz: texto do gabarito para todos os formatos', () => {
  assert.equal(answerText({ tipo: 'mcq', opts: ['a', 'b'], ans: 1 }), 'b');
  assert.equal(answerText({ tipo: 'multi', opts: ['a', 'b', 'c'], ans: [0, 2] }), 'a · c');
  assert.equal(answerText({ tipo: 'order', correct: ['x', 'y'] }), 'x → y');
  assert.match(answerText({ tipo: 'numeric', ans: 147.3, tol: 1.2, unidade: 'cm' }), /147,3 cm \(aceita ± 1,2\)/);
  for (let s = 1; s < 40; s++) for (const q of buildRound({ n: 20, seed: s, nivel: 2 })) assert.ok(answerText(q).length > 0, q.id);
});

test('história: rótulo relativo', () => {
  assert.equal(agoLabel(2016, 2026), 'há 10 anos');
  assert.match(agoLabel(-36000, 2026), /^há ~38 mil anos$/);
  assert.match(agoLabel(-2200, 2026), /^há ~4\.200 anos$/);
});

test('glossário: busca ignora acentos e maiúsculas', () => {
  assert.equal(norm('Ânus Cútis'), 'anus cutis');
});

test('régua em tela estreita: grade legível (bug: rótulos 1300, 1250… amontoados no celular)', async () => {
  const { gridStep, compareLayout } = await import('../js/ui/breeds-ui.js');
  for (const w of [320, 375, 600, 900, 1400]) {
    for (let n = 0; n <= 6; n++) {
      const { slot, overlap } = compareLayout(w, n);
      const k = compareScale({ ground: 266, slot, overlap, heights: Array(n).fill(178) });
      const step = gridStep(k);
      assert.ok(step * k >= 14, `w=${w} n=${n}: linhas a ${(step * k).toFixed(1)} px`);
      assert.ok(266 / (step * k) <= 20, `w=${w} n=${n}: no máximo ~20 linhas`);
    }
  }
  assert.ok(compareLayout(375, 6).overlap > compareLayout(1200, 6).overlap);
});

test('régua: cabeça do cavalo mais alto (à direita) cabe na tela (bug: Shire cortado)', async () => {
  const { compareLayout, compareCenters, breedMorph } = await import('../js/ui/breeds-ui.js');
  const { BREEDS } = await import('../js/data/breeds.js');
  const { Horse, headPoint } = await import('../js/engine/horse.js');
  const ids = ['falabella', 'shetland', 'crioulo', 'mangalarga-marchador', 'psi', 'shire'];
  for (const w of [320, 375, 600, 900, 1100, 1400]) {
    for (let n = 1; n <= ids.length; n++) {
      const sel = ids.slice(ids.length - n).map((id) => BREEDS.find((b) => b.id === id));
      const { left, slot, overlap } = compareLayout(w, n);
      const k = compareScale({ ground: 266, slot, overlap, heights: sel.map((b) => breedMorph(b).height) });
      const cx = compareCenters({ w, left, slot, k }, sel);
      const m = breedMorph(sel[n - 1]);
      const muzzle = cx[n - 1] - 10 * k + headPoint(new Horse({ morph: m }).pose(), m, 60, -5).x * k * (m.height / 158);
      assert.ok(muzzle <= w, `w=${w} n=${n}: focinho em ${muzzle.toFixed(0)} px`);
    }
  }
});
