import { test } from 'node:test';
import assert from 'node:assert/strict';
import { computePose, SKELETON, dist, ik2 } from '../js/engine/rig.js';
import { GAITS, GAIT_ORDER } from '../js/engine/gaits.js';

const close = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg}: ${a} vs ${b}`);

test('ik2 preserva comprimentos', () => {
  const r = ik2({ x: 0, y: 0 }, { x: 10, y: -50 }, 30, 30, 1);
  close(dist({ x: 0, y: 0 }, r.J), 30, 1e-6, 'l1');
  close(dist(r.J, r.E), 30, 1e-6, 'l2');
});

test('em pé, os quatro cascos tocam o chão', () => {
  const p = computePose(null, 0);
  for (const l of Object.values(p.legs)) close(l.hoof.y, 0, 0.6, l.leg);
});

test('em todas as andaduras os ossos mantêm o comprimento e os apoios tocam o chão', () => {
  for (const id of GAIT_ORDER) {
    for (let i = 0; i < 40; i++) {
      const p = computePose(GAITS[id], i / 40);
      for (const l of Object.values(p.legs)) {
        const spec = l.isFront ? SKELETON.front : SKELETON.hind;
        close(dist(l.root, l.upper), spec.upper, 1e-6, `${id} upper`);
        close(dist(l.upper, l.joint), spec.mid, 1e-6, `${id} mid`);
        close(dist(l.joint, l.fetlock), spec.cannon, 1e-6, `${id} cannon`);
        if (l.stance) close(l.hoof.y, 0, 0.6, `${id} ${l.leg} fase ${i / 40}`);
        else assert.ok(l.hoof.y > -0.6, `${id} ${l.leg} não atravessa o chão`);
      }
    }
  }
});

// ——— suavidade (bug: o corpo despencava até 57 cm de um quadro para o outro e os joelhos davam trancos) ———
const N = 600;
const acc = (a, b, c) => Math.hypot(a.x - 2 * b.x + c.x, a.y - 2 * b.y + c.y);
const poses = (g) => Array.from({ length: N + 2 }, (_, i) => computePose(g, (i / N) % 1));

test('corpo sobe e desce de forma lisa em todas as andaduras', () => {
  for (const id of GAIT_ORDER) {
    const P = poses(GAITS[id]);
    for (let i = 1; i <= N; i++) {
      const step = Math.abs(P[i].body.dy - P[i - 1].body.dy);
      const curv = Math.abs(P[i - 1].body.dy - 2 * P[i].body.dy + P[i + 1].body.dy);
      assert.ok(step < 1, `${id} fase ${i / N}: corpo pulou ${step.toFixed(2)} cm`);
      assert.ok(curv < 0.15, `${id} fase ${i / N}: tranco vertical ${curv.toFixed(3)}`);
    }
  }
});

test('nenhuma articulação dá tranco (aceleração por quadro limitada)', () => {
  for (const id of GAIT_ORDER) {
    const P = poses(GAITS[id]);
    for (let i = 1; i <= N; i++) {
      for (const L of ['LF', 'RF', 'LH', 'RH']) for (const k of ['upper', 'joint', 'fetlock', 'hoof']) {
        const a = acc(P[i - 1].legs[L][k], P[i].legs[L][k], P[i + 1].legs[L][k]);
        assert.ok(a < 0.8, `${id} ${L}.${k} fase ${(i / N).toFixed(3)}: ${a.toFixed(3)}`);
      }
      const ap = acc(P[i - 1].neck.poll, P[i].neck.poll, P[i + 1].neck.poll);
      assert.ok(ap < 0.8, `${id} nuca fase ${i / N}`);
    }
  }
});

test('o cavalo não “senta”: corpo nunca desce mais que 22 cm em relação a em pé', () => {
  for (const id of GAIT_ORDER) {
    for (let i = 0; i < 120; i++) {
      const dy = computePose(GAITS[id], i / 120).body.dy;
      assert.ok(dy > -22, `${id} fase ${i / 120}: ${dy.toFixed(1)} cm`);
    }
  }
});

test('a curva de altura fecha o ciclo sem degrau (fase 0,999 → 0)', () => {
  for (const id of GAIT_ORDER) {
    const a = computePose(GAITS[id], 0.9995).body.dy, b = computePose(GAITS[id], 0).body.dy;
    assert.ok(Math.abs(a - b) < 0.2, id);
  }
});
