// Celular e telas de toque: problemas que já apareceram em 375 px de largura.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { installFakeDom, fakeContext } from './helpers/fake-canvas.js';

installFakeDom();
const { heroLayout } = await import('../js/ui/hero.js');
const { anatFrame, anchorWorld } = await import('../js/ui/anatomy-ui.js');
const { footfallSVG, footfallWidth } = await import('../js/ui/footfall.js');
const { paintCompare } = await import('../js/ui/breeds-ui.js');
const { POINTS } = await import('../js/data/anatomy.js');
const { BREEDS } = await import('../js/data/breeds.js');
const { GAITS } = await import('../js/engine/gaits.js');
const { HorseRenderer, DEFAULT_MORPH } = await import('../js/engine/horse.js');
const { computePose } = await import('../js/engine/rig.js');

const base = readFileSync(new URL('../css/base.css', import.meta.url), 'utf8');
const sections = readFileSync(new URL('../css/sections.css', import.meta.url), 'utf8');
const css = (base + sections).replace(/\r\n/g, '\n');

/** Conteúdo de todas as @media com essa condição, juntos. */
function mediaBlock(query) {
  const head = `@media ${query} {`;
  let out = '', at = css.indexOf(head);
  assert.ok(at >= 0, head);
  for (; at >= 0; at = css.indexOf(head, at + 1)) {
    let i = css.indexOf('{', at) + 1, depth = 1;
    const start = i;
    for (; depth && i < css.length; i++) { if (css[i] === '{') depth++; else if (css[i] === '}') depth--; }
    out += css.slice(start, i - 1) + '\n';
  }
  return out;
}

test('abertura no celular: cavalos grandes e perto da borda de baixo (bug: minúsculos e fora da primeira tela)', () => {
  for (const w of [320, 375, 414, 600]) {
    for (const h of [900, 1100]) {
      const L = heroLayout(w, h);
      assert.ok(L.narrow);
      assert.ok(L.unit * 158 >= 130, `w=${w}: cavalo da frente com ${Math.round(L.unit * 158)} px na cernelha`);
      assert.ok(L.ground <= h && L.ground >= h - 60, `w=${w} h=${h}: chão em ${L.ground}`);
      assert.ok(L.unit * 185 <= w * 0.6, 'o cavalo cabe com folga na largura');
    }
  }
  const desk = heroLayout(1440, 900);
  assert.equal(desk.narrow, false);
  assert.equal(desk.ground, 900 * 0.9);
});

test('anatomia no celular: cavalo ocupa o palco e todos os pontos ficam dentro (bug: cavalo pequeno sob os pontos)', () => {
  const morph = { ...DEFAULT_MORPH, build: 0.3 };
  const pose = computePose(null, 0, morph);
  const r = new HorseRenderer();
  for (const w of [280, 320, 375, 414, 500]) {
    const H = w; // palco quadrado no celular
    const { k, x0, g } = anatFrame(w, H);
    for (const pt of POINTS) {
      const p = anchorWorld(pose, morph, pt.anchor);
      const x = x0 + p.x * k, y = g - p.y * k;
      assert.ok(x >= 8 && x <= w - 8 && y >= 8 && y <= H - 8, `w=${w} ${pt.id}: (${x.toFixed(0)}, ${y.toFixed(0)})`);
    }
    r.draw(fakeContext().ctx, pose, {}, morph, { x: x0, y: g, pxPerCm: k, dpr: 1 });
    const [ex0, , ex1] = r.lastExt;
    assert.ok((ex1 - ex0) * k >= w * 0.8, `w=${w}: cavalo usa ${(((ex1 - ex0) * k) / w * 100).toFixed(0)}% da largura`);
  }
});

test('diagrama de apoios desenhado na largura real (bug: texto com ~5 px no celular)', () => {
  assert.equal(footfallWidth(304), 304);
  assert.equal(footfallWidth(0), 640);
  assert.ok(footfallWidth(120) >= 260);
  const { svg } = footfallSVG(GAITS.passo, { width: footfallWidth(304) });
  assert.match(svg.getAttribute('viewBox'), /^0 0 304 /);
});

test('régua: rótulos não se encavalam em nenhuma largura (bug: "1,75 m" sobre "Falabella")', () => {
  const sel = ['falabella', 'shetland', 'crioulo', 'mangalarga-marchador', 'psi', 'shire'].map((id) => BREEDS.find((b) => b.id === id));
  for (const w of [300, 320, 375, 414, 600, 900, 1300]) {
    const texts = [];
    const { ctx } = fakeContext();
    let align = 'left', font = '10px x';
    const rec = new Proxy(ctx, {
      get(t, p) {
        // mesma medida de texto para o desenho e para a conferência
        if (p === 'measureText') return (s) => ({ width: String(s).length * parseFloat(font.match(/(\d+(?:\.\d+)?)px/)[1]) * 0.62 });
        if (p === 'fillText') return (s, x, y) => {
          const px = parseFloat(font.match(/(\d+(?:\.\d+)?)px/)[1]);
          const wd = String(s).length * px * 0.62;
          const x0 = align === 'center' ? x - wd / 2 : x;
          texts.push({ s, x0, x1: x0 + wd, y });
        };
        return t[p];
      },
      set(t, p, v) { if (p === 'textAlign') align = v; if (p === 'font') font = v; t[p] = v; return true; },
    });
    paintCompare(rec, { w, h: 260, dpr: 1 }, sel, () => '#000');
    const labels = texts.filter((t) => t.y > 200); // linhas de nome abaixo do chão
    for (let a = 0; a < labels.length; a++) {
      for (let b = a + 1; b < labels.length; b++) {
        const A = labels[a], B = labels[b];
        if (A.y !== B.y) continue;
        assert.ok(A.x1 <= B.x0 || B.x1 <= A.x0, `w=${w}: "${A.s}" e "${B.s}" se sobrepõem`);
      }
    }
  }
});

test('toque: botões, filtros e chips com pelo menos 40 px em tela de toque', () => {
  const coarse = mediaBlock('(pointer: coarse)');
  for (const sel of ['.btn', '.seg button', '.chip']) {
    const rule = coarse.match(new RegExp(`${sel.replace('.', '\\.')}\\s*\\{([^}]*)\\}`));
    assert.ok(rule, sel);
    const h = Number(rule[1].match(/min-height:\s*(\d+)px/)?.[1]);
    assert.ok(h >= 40, `${sel}: ${h}px`);
  }
});

test('campos de texto com 16 px no celular (bug: iPhone dava zoom ao tocar na busca)', () => {
  const block = mediaBlock('(pointer: coarse), (max-width: 640px)');
  assert.match(block, /input\[type='search'\][^{]*\{\s*font-size:\s*16px/);
});

test('anatomia no celular: seletor de camada fora do desenho (bug: ficava por cima das pernas)', () => {
  const block = mediaBlock('(max-width: 560px)');
  assert.match(block, /\.anat__mode\s*\{[^}]*position:\s*static/);
});
