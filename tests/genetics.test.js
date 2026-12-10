import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  defaultGenotype, phenotype, colorName, colorDistribution, patternOdds, probability, asFraction, lookFor, LOCI, genotypesOf,
} from '../js/genetics/genetics.js';

const G = (over) => ({ ...defaultGenotype(), ...Object.fromEntries(Object.entries(over).map(([k, v]) => [k, v.split('/')])) });

test('cores de base', () => {
  assert.equal(colorName(G({ E: 'e/e' })).pt, 'Alazão');
  assert.equal(colorName(G({ E: 'E/e', A: 'A/a' })).pt, 'Castanho');
  assert.equal(colorName(G({ E: 'E/E', A: 'a/a' })).pt, 'Preto');
  assert.equal(colorName(G({ E: 'E/e', A: 'At/a' })).pt, 'Castanho-escuro');
});

test('diluições creme e combinações clássicas', () => {
  assert.equal(colorName(G({ E: 'e/e', Cr: 'Cr/n' })).en, 'Palomino');
  assert.equal(colorName(G({ E: 'e/e', Cr: 'Cr/Cr' })).en, 'Cremello');
  assert.equal(colorName(G({ E: 'E/e', A: 'A/A', Cr: 'Cr/n' })).en, 'Buckskin');
  assert.equal(colorName(G({ E: 'E/e', A: 'A/A', Cr: 'Cr/Cr' })).en, 'Perlino');
  assert.equal(colorName(G({ E: 'E/E', A: 'a/a', Cr: 'Cr/n' })).en, 'Smoky black');
  assert.equal(colorName(G({ E: 'E/E', A: 'a/a', D: 'D/nd' })).en, 'Grullo');
  assert.equal(colorName(G({ E: 'E/E', A: 'A/a', D: 'D/D', Cr: 'Cr/n' })).en, 'Dunskin');
  assert.equal(colorName(G({ E: 'e/e', Ch: 'Ch/n' })).en, 'Gold champagne');
});

test('pérola: uma cópia sozinha não muda nada; Cr/prl conta como quase dupla', () => {
  assert.equal(colorName(G({ E: 'e/e', Cr: 'prl/n' })).pt, 'Alazão');
  assert.equal(colorName(G({ E: 'e/e', Cr: 'Cr/prl' })).cream, 'crprl');
});

test('silver não aparece em alazão', () => {
  const ph = phenotype(G({ E: 'e/e', Z: 'Z/n' }));
  assert.equal(ph.color.pt, 'Alazão');
  assert.ok(ph.notes.some((n) => n.includes('Silver')));
  assert.equal(colorName(G({ E: 'E/E', A: 'a/a', Z: 'Z/n' })).pt, 'Preto prateado');
});

test('tordilho domina o nome e LWOS é letal', () => {
  assert.match(phenotype(G({ G: 'G/n' })).display, /^Tordilho/);
  const ph = phenotype(G({ O: 'O/O' }));
  assert.equal(ph.lethal, true);
  assert.ok(ph.warnings.some((w) => w.nivel === 'letal'));
});

test('cremelo × alazão → 100% palomino', () => {
  const d = colorDistribution(G({ E: 'e/e', A: 'A/a', Cr: 'Cr/Cr' }), G({ E: 'e/e', A: 'a/a' }));
  assert.equal(d.length, 1);
  assert.equal(d[0].pt, 'Palomino');
  assert.equal(d[0].p, 1);
});

test('distribuições somam 1', () => {
  const a = G({ E: 'E/e', A: 'A/At', Cr: 'Cr/prl', D: 'D/nd', Ch: 'Ch/n', Z: 'Z/n' });
  const b = G({ E: 'E/e', A: 'At/a', Cr: 'Cr/n', D: 'D/nd', Ch: 'n/n', Z: 'Z/n' });
  const s = colorDistribution(a, b).reduce((acc, x) => acc + x.p, 0);
  assert.ok(Math.abs(s - 1) < 1e-9);
});

test('frame × frame → 25% LWOS e 50% frame vivo', () => {
  const o = patternOdds(G({ O: 'O/n' }), G({ O: 'O/n' }));
  assert.equal(o.find((x) => x.id === 'lwos').p, 0.25);
  assert.equal(o.find((x) => x.id === 'frame').p, 0.5);
});

test('Ee × Ee → 1/4 alazão (probability genérica)', () => {
  const p = probability(G({ E: 'E/e' }), G({ E: 'E/e' }), (g) => g.E.join('') === 'ee', ['E']);
  assert.equal(p, 0.25);
  assert.equal(asFraction(p), '1/4');
  assert.equal(asFraction(9 / 16), '9/16');
});

test('lookFor produz cores hex válidas para todas as combinações de um locus', () => {
  for (const l of LOCI) for (const pair of genotypesOf(l.id)) {
    const look = lookFor({ ...defaultGenotype(), [l.id]: pair });
    for (const k of ['body', 'mane', 'tail', 'legs', 'eye']) assert.match(look[k], /^#[0-9a-f]{6}$/, `${l.id} ${pair} ${k}`);
  }
});
