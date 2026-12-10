import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BREEDS, TIPOS } from '../js/data/breeds.js';
import { GENERA, EPOCHS } from '../js/data/evolution.js';
import { HISTORY } from '../js/data/history.js';
import { FACTS, FACT_CATS } from '../js/data/facts.js';
import { GLOSSARY } from '../js/data/glossary.js';
import { POINTS } from '../js/data/anatomy.js';
import { LOCUS, genotypesOf, genoKey } from '../js/genetics/genetics.js';

test('raças: campos completos, alturas coerentes, genótipos válidos', () => {
  const ids = new Set();
  for (const b of BREEDS) {
    assert.ok(!ids.has(b.id), b.id); ids.add(b.id);
    assert.ok(TIPOS[b.tipo], `${b.id} tipo`);
    assert.ok(b.altura[0] < b.altura[1], `${b.id} altura`);
    assert.ok(b.fatos.length >= 3, `${b.id} fatos`);
    for (const [locus, pair] of Object.entries(b.geno)) {
      assert.ok(LOCUS[locus], `${b.id}: locus ${locus}`);
      const valid = genotypesOf(locus).map((p) => genoKey(locus, p));
      assert.ok(valid.includes(genoKey(locus, pair.split('/'))), `${b.id}: ${locus} ${pair}`);
    }
    if (b.morph.height) assert.ok(b.morph.height >= b.altura[0] - 2 && b.morph.height <= b.altura[1] + 2, `${b.id}: altura do desenho fora da faixa`);
  }
  assert.ok(BREEDS.length >= 40);
});

test('evolução: intervalos em ordem e dentro das épocas', () => {
  for (const g of GENERA) {
    assert.ok(g.ma[0] >= g.ma[1], g.id);
    assert.ok(g.ma[0] <= EPOCHS[0].de, g.id);
    assert.ok(g.toes[0] >= g.toes[1] || g.toes[0] === g.toes[1], g.id);
  }
});

test('história ordenada cronologicamente', () => {
  for (let i = 1; i < HISTORY.length; i++) assert.ok(HISTORY[i].ano >= HISTORY[i - 1].ano, HISTORY[i].titulo);
});

test('almanaque, glossário e anatomia sem duplicatas', () => {
  for (const f of FACTS) assert.ok(FACT_CATS[f.cat], f.t);
  const terms = GLOSSARY.map(([t]) => t);
  assert.equal(new Set(terms).size, terms.length);
  const ids = POINTS.map((p) => p.id);
  assert.equal(new Set(ids).size, ids.length);
});

import { EXTRA, STATUS, influenced } from '../js/data/breeds-extra.js';

test('toda raça tem ficha técnica completa e influências válidas', () => {
  const ids = new Set(BREEDS.map((b) => b.id));
  for (const b of BREEDS) {
    const e = EXTRA[b.id];
    assert.ok(e, `${b.id}: sem ficha`);
    assert.ok(e.peso[0] < e.peso[1], `${b.id}: peso`);
    assert.ok(STATUS[e.status], `${b.id}: status`);
    assert.ok(e.pelagens.length && e.andaduras.length && e.temperamento, `${b.id}: campos`);
    for (const i of e.influencias) {
      assert.ok(ids.has(i), `${b.id}: influência desconhecida ${i}`);
      assert.notEqual(i, b.id, `${b.id}: influencia a si mesma`);
    }
  }
  for (const k of Object.keys(EXTRA)) assert.ok(ids.has(k), `ficha órfã ${k}`);
  assert.ok(influenced('arabe').includes('psi'));
});
