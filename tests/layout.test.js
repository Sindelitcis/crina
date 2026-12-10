// Estrutura de layout que já causou bug.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { stickyTop } from '../js/ui/dom.js';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const css = readFileSync(new URL('../css/sections.css', import.meta.url), 'utf8');

/** Árvore mínima de elementos (só tags e classes) para checar parentesco. */
function tree(src) {
  const VOID = new Set(['meta', 'link', 'input', 'br', 'img', 'hr', 'source', 'col', 'wbr']);
  const root = { tag: 'root', cls: [], kids: [] };
  const stack = [root];
  const body = src.replace(/<!--[\s\S]*?-->/g, '').replace(/<script[\s\S]*?<\/script>/g, '').replace(/<svg[\s\S]*?<\/svg>/g, '<svg></svg>');
  for (const m of body.matchAll(/<(\/?)([a-zA-Z][\w-]*)([^>]*)>/g)) {
    const [, close, tag, attrs] = m;
    const t = tag.toLowerCase();
    if (close) { while (stack.length > 1 && stack.pop().tag !== t); continue; }
    const cls = (attrs.match(/class="([^"]*)"/) || [, ''])[1].split(/\s+/).filter(Boolean);
    const node = { tag: t, cls, kids: [], parent: stack[stack.length - 1] };
    node.parent.kids.push(node);
    if (!VOID.has(t) && !attrs.trim().endsWith('/')) stack.push(node);
  }
  return root;
}
const all = (n, out = []) => { out.push(n); n.kids.forEach((k) => all(k, out)); return out; };
const nodes = all(tree(html));
const stickyClasses = [...css.matchAll(/\.([\w-]+)\s*\{[^}]*position:\s*sticky/g)].map((m) => m[1]).filter((c) => !['btable', 'evo__sticky'].includes(c));

test('painéis sticky são o último bloco do pai (bug: cartão da pelagem passava por cima do “Potro”)', () => {
  assert.ok(stickyClasses.includes('gen__view'));
  for (const c of stickyClasses) {
    const el = nodes.find((n) => n.cls.includes(c));
    if (!el) continue;
    const sibs = el.parent.kids;
    assert.equal(sibs[sibs.length - 1], el, `.${c} tem irmãos depois dele no mesmo pai — o sticky invadiria esses blocos`);
  }
});

test('o resultado do cruzamento fica fora da grade da genética', () => {
  const cross = nodes.find((n) => n.cls.includes('gen__cross'));
  for (let p = cross.parent; p; p = p.parent) assert.ok(!p.cls.includes('gen'), '.gen__cross dentro de .gen');
});

test('stickyTop: painel alto demais ainda mostra a parte de baixo', () => {
  assert.equal(stickyTop(900, 400, 80), 80);
  const t = stickyTop(700, 1000, 80);
  assert.ok(t < 0);
  assert.equal(700 - (t + 1000), 16, 'base do painel 16 px acima do fim da tela');
});
