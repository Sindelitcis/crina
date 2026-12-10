// Regras de CSS que já causaram bug.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const base = readFileSync(new URL('../css/base.css', import.meta.url), 'utf8');
const sections = readFileSync(new URL('../css/sections.css', import.meta.url), 'utf8');

test('[hidden] sempre esconde (bug: grade de cartões aparecia junto com a tabela)', () => {
  assert.match(base, /\[hidden\]\s*\{\s*display:\s*none\s*!important;?\s*\}/);
});

test('seletor de rolagem suave válido (bug: seletor impossível “:root[...] html”)', () => {
  assert.doesNotMatch(base + sections, /:root\[[^\]]*\]\s+html/);
});

test('chaves balanceadas nos arquivos CSS', () => {
  for (const [nome, css] of [['base', base], ['sections', sections]]) {
    const semComentarios = css.replace(/\/\*[\s\S]*?\*\//g, '');
    const abre = (semComentarios.match(/\{/g) || []).length, fecha = (semComentarios.match(/\}/g) || []).length;
    assert.equal(abre, fecha, nome);
  }
});

test('cartões da evolução sem rolagem interna (bug: roda do mouse ficava presa no cartão)', () => {
  const rule = sections.match(/\.genus \{[^}]*\}/)[0];
  assert.doesNotMatch(rule, /overflow:\s*(auto|scroll)/);
});
