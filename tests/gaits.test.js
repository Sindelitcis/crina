import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GAITS, GAIT_ORDER, LEGS, countBeats, hasSuspension, supportProfile, supportAt } from '../js/engine/gaits.js';

test('toda andadura listada existe e tem os 4 membros', () => {
  for (const id of GAIT_ORDER) {
    const g = GAITS[id];
    assert.ok(g, id);
    assert.equal(g.id, id);
    for (const leg of LEGS) assert.ok(g.offsets[leg] >= 0 && g.offsets[leg] < 1, `${id}.${leg}`);
    assert.ok(g.duty > 0 && g.duty < 1);
  }
});

test('número de tempos bate com a biomecânica', () => {
  const esperado = { passo: 4, trote: 2, canter: 3, galope: 4, tolt: 4, batida: 4, picada: 4, andadura: 2 };
  for (const [id, n] of Object.entries(esperado)) {
    assert.equal(countBeats(GAITS[id]), n, id);
    assert.equal(GAITS[id].tempos, n, `${id}: campo "tempos" coerente`);
  }
});

test('fase de suspensão só onde deve existir', () => {
  const comSuspensao = new Set(['trote', 'canter', 'galope', 'andadura']);
  for (const id of GAIT_ORDER) assert.equal(hasSuspension(GAITS[id]), comSuspensao.has(id), id);
});

test('marcha batida predomina diagonal; picada predomina lateral', () => {
  const b = supportProfile(GAITS.batida);
  const p = supportProfile(GAITS.picada);
  assert.ok((b.diagonal || 0) > (b.lateral || 0));
  assert.ok((p.lateral || 0) > (p.diagonal || 0));
  assert.ok((b.tripedal || 0) > 0 && (p.tripedal || 0) > 0, 'ambas têm tríplice apoio');
});

test('passo é sequência lateral: após PE pousa o AE', () => {
  const o = GAITS.passo.offsets;
  const ordem = LEGS.slice().sort((a, b) => o[a] - o[b]);
  assert.deepEqual(ordem, ['LH', 'LF', 'RH', 'RF']);
});

test('galope à direita: anterior direito é o último antes da suspensão', () => {
  const g = GAITS.galope;
  const ultimo = LEGS.slice().sort((a, b) => g.offsets[b] - g.offsets[a])[0];
  assert.equal(ultimo, 'RF');
  // logo antes da fase 1 (= novo pouso do PE) ninguém está apoiado
  assert.equal(supportAt(g, 0.99).length, 0);
});
