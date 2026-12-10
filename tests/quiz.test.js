import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BANK, CATS } from '../js/quiz/bank.js';
import { buildRound, check, prepare, genGenetics, genFootfall, genHands } from '../js/quiz/engine.js';
import { mulberry32 } from '../js/engine/horse.js';

test('banco: ids únicos, categorias válidas, gabaritos coerentes', () => {
  const ids = new Set();
  for (const q of BANK) {
    assert.ok(!ids.has(q.id), `id duplicado ${q.id}`);
    ids.add(q.id);
    assert.ok(CATS[q.cat], `${q.id}: categoria`);
    assert.ok(q.q && q.exp, `${q.id}: enunciado e explicação`);
    assert.ok([2, 3].includes(q.nivel), `${q.id}: nível`);
    if (q.tipo !== 'numeric') {
      assert.equal(new Set(q.opts).size, q.opts.length, `${q.id}: opções repetidas`);
      assert.ok(q.opts.length >= 3, `${q.id}: poucas opções`);
    }
    if (q.tipo === 'mcq') assert.ok(Number.isInteger(q.ans) && q.ans >= 0 && q.ans < q.opts.length, q.id);
    if (q.tipo === 'multi') { assert.ok(q.ans.length >= 2, `${q.id}: multi com 1 resposta`); for (const a of q.ans) assert.ok(a < q.opts.length, q.id); }
    if (q.tipo === 'numeric') assert.ok(Number.isFinite(q.ans), q.id);
    assert.ok(!/\?\s*Não:/.test(q.opts?.join(' ') || ''), `${q.id}: texto de rascunho nas opções`);
  }
  assert.ok(BANK.length >= 60, 'banco robusto');
});

test('prepare embaralha sem perder o gabarito', () => {
  const rnd = mulberry32(42);
  for (const q of BANK) {
    for (let k = 0; k < 5; k++) {
      const p = prepare(q, rnd);
      if (q.tipo === 'mcq') assert.equal(p.opts[p.ans], q.opts[q.ans], q.id);
      if (q.tipo === 'multi') assert.deepEqual(p.ans.map((i) => p.opts[i]).sort(), q.ans.map((i) => q.opts[i]).sort(), q.id);
      if (q.tipo === 'order') {
        assert.deepEqual(p.correct, q.opts, q.id);
        assert.notDeepEqual(p.opts, q.opts, `${q.id}: ordem inicial já correta`);
        assert.ok(check(p, p.correct));
      }
    }
  }
});

test('correção numérica aceita vírgula e tolerância', () => {
  const q = BANK.find((x) => x.id === 'nu1');
  assert.ok(check(q, '165,1'));
  assert.ok(check(q, '166'));
  assert.ok(!check(q, '163'));
  assert.ok(!check(q, 'abc'));
});

test('geradores produzem perguntas válidas e corretas', () => {
  const rnd = mulberry32(7);
  for (let i = 0; i < 200; i++) {
    for (const q of [genGenetics(rnd), genFootfall(rnd), genHands(rnd)]) {
      if (!q) continue;
      const p = prepare(q, rnd);
      if (p.tipo === 'mcq') {
        assert.equal(new Set(p.opts).size, p.opts.length, `${q.id}: opções duplicadas: ${p.opts}`);
        assert.ok(check(p, p.ans));
      } else assert.ok(check(p, p.ans));
    }
  }
});

test('rodada tem o tamanho pedido e respeita categorias', () => {
  const r = buildRound({ n: 12, seed: 1 });
  assert.equal(r.length, 12);
  const g = buildRound({ n: 8, cats: ['genetica'], seed: 3 });
  assert.equal(g.length, 8);
  assert.ok(g.every((q) => q.cat === 'genetica'));
});

import { genBreed, maskBreed } from '../js/quiz/engine.js';
import { BREEDS } from '../js/data/breeds.js';

test('“Qual é a raça?” nunca entrega o nome nas pistas', () => {
  const rnd = mulberry32(99);
  for (let i = 0; i < 400; i++) {
    const q = genBreed(rnd);
    const b = BREEDS.find((x) => x.nome === q.opts[q.ans]);
    for (const c of q.clues) assert.ok(!c.includes(b.nome), `${b.id}: ${c}`);
    assert.equal(new Set(q.opts).size, 4);
  }
  assert.equal(maskBreed('O Crioulo é forte', BREEDS.find((b) => b.id === 'crioulo')), 'O ▒▒▒ é forte');
});

test('rodada só de raças completa com perguntas geradas', () => {
  const r = buildRound({ n: 20, cats: ['racas'], seed: 5 });
  assert.equal(r.length, 20);
});
