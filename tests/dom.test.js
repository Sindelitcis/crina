import test from 'node:test';
import assert from 'node:assert/strict';
import { transition } from '../js/ui/dom.js';

function fakeDoc({ hidden = false, motion = 'full', reject = false } = {}) {
  const calls = { vt: 0 };
  globalThis.document = {
    hidden,
    documentElement: { dataset: { motion } },
    startViewTransition(fn) {
      calls.vt++;
      fn();
      const p = reject ? Promise.reject(new Error('InvalidStateError')) : Promise.resolve();
      return { ready: p, finished: p, updateCallbackDone: p };
    },
  };
  return calls;
}

test('transition: aba oculta troca direto, sem View Transition', () => {
  const calls = fakeDoc({ hidden: true });
  let ran = 0;
  transition(() => ran++);
  assert.equal(ran, 1);
  assert.equal(calls.vt, 0);
});

test('transition: movimento reduzido não anima', () => {
  const calls = fakeDoc({ motion: 'reduced' });
  let ran = 0;
  transition(() => ran++);
  assert.equal(ran, 1);
  assert.equal(calls.vt, 0);
});

test('transition: transição abortada não gera rejeição não tratada', async () => {
  fakeDoc({ reject: true });
  let unhandled = null;
  const onUnhandled = (e) => { unhandled = e; };
  process.on('unhandledRejection', onUnhandled);
  let ran = 0;
  transition(() => ran++);
  await new Promise((r) => setTimeout(r, 20));
  process.off('unhandledRejection', onUnhandled);
  assert.equal(ran, 1);
  assert.equal(unhandled, null);
});

test('mount ignora null/false (bug: “null” escrito sob as alternativas do quiz)', async () => {
  const { mount } = await import('../js/ui/dom.js');
  let got = null;
  const el = { replaceChildren: (...k) => { got = k; } };
  mount(el, 'a', null, false, undefined, ['b', null]);
  assert.deepEqual(got, ['a', 'b']);
});

test('quiz monta a tela com mount(), que filtra filhos opcionais', async () => {
  const { readFileSync } = await import('node:fs');
  const src = readFileSync(new URL('../js/ui/quiz-ui.js', import.meta.url), 'utf8');
  assert.doesNotMatch(src, /app\.replaceChildren\(/);
});

test('revealInStrip rola só a barra, nunca a página (bug: rolagem puxava de volta para cima)', async () => {
  const { revealInStrip } = await import('../js/ui/dom.js');
  const calls = [];
  const strip = { scrollLeft: 0, clientWidth: 300, getBoundingClientRect: () => ({ left: 100, width: 300 }), scrollTo: (o) => calls.push(o) };
  let pageScrolled = false;
  const item = { getBoundingClientRect: () => ({ left: 500, width: 80 }), scrollIntoView: () => { pageScrolled = true; } };
  revealInStrip(strip, item);
  assert.equal(pageScrolled, false);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].left, 400 + 80 + 16 - 300);
  // item já visível: não mexe
  calls.length = 0;
  revealInStrip(strip, { getBoundingClientRect: () => ({ left: 150, width: 60 }) });
  assert.equal(calls.length, 0);
});

test('nada rola a página sozinho durante a rolagem: main.js não usa scrollIntoView', async () => {
  const { readFileSync } = await import('node:fs');
  const src = readFileSync(new URL('../js/main.js', import.meta.url), 'utf8');
  assert.doesNotMatch(src, /scrollIntoView/);
});
