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
