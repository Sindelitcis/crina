// Desenho estático de um cavalo num canvas qualquer (cartões, miniaturas).
import { HorseRenderer, DEFAULT_MORPH } from '../engine/horse.js';
import { computePose } from '../engine/rig.js';
import { GAITS } from '../engine/gaits.js';

const renderer = typeof document !== 'undefined' ? new HorseRenderer() : null;

/**
 * @param canvas elemento canvas (tamanho CSS já definido)
 * @param look cores
 * @param morph proporções
 * @param o { fitHeight: cm de referência para escala, gait, phase, align: 'center'|'left', shadow }
 */
export function drawStill(canvas, look, morph = {}, o = {}) {
  const r = canvas.getBoundingClientRect();
  const w = Math.max(1, Math.round(r.width || canvas.width)), hgt = Math.max(1, Math.round(r.height || canvas.height));
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(hgt * dpr);
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, hgt);
  const m = { ...DEFAULT_MORPH, ...morph };
  // escala: cabe o cavalo (≈ 250 cm de comprimento × 225 de altura relativo à altura de referência)
  const ref = o.fitHeight || m.height;
  const pxPerCm = Math.min((hgt * 0.86) / (ref * 1.38), (w * 0.92) / (ref * 1.62)) ;
  const pose = computePose(o.gait ? GAITS[o.gait] : null, o.phase || 0, m);
  const x = o.x ?? w * 0.47;
  renderer.draw(ctx, pose, look, m, { x, y: hgt * (o.ground ?? 0.93), pxPerCm, dpr, seed: o.seed ?? 7, shadow: o.shadow });
  return { ctx, w, h: hgt, pxPerCm };
}
