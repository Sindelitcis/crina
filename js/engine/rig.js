// Esqueleto procedural do cavalo — geometria pura, sem DOM.
// Unidades: centímetros, eixo y para cima, origem no chão sob o centro do corpo.
// O cavalo olha para +x; vemos o lado esquerdo (membros L são os "próximos").

import { LEGS, legPhase } from './gaits.js';

const DEG = Math.PI / 180;
const dir = (deg) => ({ x: Math.cos(deg * DEG), y: Math.sin(deg * DEG) });
const add = (a, b) => ({ x: a.x + b.x, y: a.y + b.y });
const mul = (a, k) => ({ x: a.x * k, y: a.y * k });
export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export const SKELETON = {
  shoulder: { x: 40, y: 112 }, // articulação escápulo-umeral
  hip: { x: -46, y: 118 },     // articulação coxofemoral
  front: { upper: 29, mid: 38, cannon: 28, upperAngle: -115, bend: +1 }, // úmero, rádio, canela
  hind: { upper: 36, mid: 42, cannon: 33, upperAngle: -70, bend: -1 },   // fêmur, tíbia, canela
  distal: 25,       // quartela + casco (do boleto à pinça)
  distalAngle: -55, // ângulo do eixo casco–quartela com o solo
  pivot: { x: 0, y: 120 },
  bodyStretch: 1.13, // alongamento horizontal do tronco (cavalo "quadrado")
};

/** IK de dois ossos. bend: +1 dobra para a frente, -1 para trás. */
export function ik2(A, T, l1, l2, bend) {
  const dx = T.x - A.x, dy = T.y - A.y;
  const d = Math.hypot(dx, dy);
  const dmax = l1 + l2 - 1e-6, dmin = Math.abs(l1 - l2) + 1e-6;
  const dc = Math.min(dmax, Math.max(dmin, d));
  const base = Math.atan2(dy, dx);
  const cosA = (l1 * l1 + dc * dc - l2 * l2) / (2 * l1 * dc);
  const a = Math.acos(Math.max(-1, Math.min(1, cosA)));
  const ang = base + bend * a;
  const J = { x: A.x + l1 * Math.cos(ang), y: A.y + l1 * Math.sin(ang) };
  const ang2 = Math.atan2(T.y - J.y, T.x - J.x);
  const E = { x: J.x + l2 * Math.cos(ang2), y: J.y + l2 * Math.sin(ang2) };
  return { J, E, reached: d <= dmax + 1e-6 };
}

/** Posição neutra do casco (em pé) para cada par de membros, no referencial do corpo. */
export function neutralHoofX(kind) {
  const S = SKELETON;
  const u = dir(S.distalAngle);
  if (kind === 'front') {
    const elbow = add(S.shoulder, mul(dir(S.front.upperAngle), S.front.upper));
    return elbow.x - u.x * -S.distal; // boleto sob o cotovelo
  }
  const stifle = add(S.hip, mul(dir(S.hind.upperAngle), S.hind.upper));
  const fy = -u.y * S.distal; // altura do boleto
  const hockY = fy + S.hind.cannon;
  const dy = stifle.y - hockY;
  const dx = Math.sqrt(Math.max(0, S.hind.mid ** 2 - dy ** 2));
  return stifle.x - dx + u.x * S.distal;
}

const NEUTRAL = { front: neutralHoofX('front'), hind: neutralHoofX('hind') };

const smooth = (u) => u * u * (3 - 2 * u);

/** Alvo do casco + dobra distal para um membro. */
function hoofTarget(gait, leg, phase, isFront) {
  const kind = isFront ? 'front' : 'hind';
  const rootX = isFront ? SKELETON.shoulder.x : SKELETON.hip.x;
  const neutral = NEUTRAL[kind] + (SKELETON.bodyStretch - 1) * rootX;
  if (!gait) return { x: neutral, y: 0, fold: 0, stance: true, rel: 0 };
  const t = legPhase(gait, leg, phase);
  const exc = gait.excursion;
  const shift = isFront ? 4 : -2; // alcance do anterior um pouco à frente
  if (t < gait.duty) {
    const s = t / gait.duty;
    const rel = exc * (0.5 - s) + shift;
    return { x: neutral + rel, y: 0, fold: 0, stance: true, rel };
  }
  const u = (t - gait.duty) / (1 - gait.duty);
  const e = smooth(u);
  const rel = exc * (-0.5 + e) + shift;
  const liftH = isFront ? gait.lift.front : gait.lift.hind;
  const lift = liftH * Math.pow(Math.sin(Math.PI * u), 0.9);
  const foldMax = isFront ? gait.fold.front : gait.fold.hind;
  // dobra máxima pouco depois do início do voo
  const fold = foldMax * Math.pow(Math.sin(Math.PI * Math.min(1, u * 1.15)), 1.2);
  return { x: neutral + rel, y: lift, fold, stance: false, rel };
}

/**
 * Calcula a pose completa.
 * @param {object} gait definição de GAITS (ou null para em pé)
 * @param {number} phase 0–1
 * @param {object} morph { neckArch, tailCarriage }
 */
export function computePose(gait, phase = 0, morph = {}) {
  const S = SKELETON;
  const TAU = Math.PI * 2;
  const bob0 = gait ? gait.bob.amp * Math.cos(TAU * (gait.bob.freq * phase + gait.bob.phase)) : 0;
  const pitch = gait ? gait.pitch * Math.sin(TAU * (phase + 0.15)) * DEG : 0;

  const solve = (bob) => {
    const toWorld = (p) => {
      const c = Math.cos(pitch), s = Math.sin(pitch);
      const x = (p.x - S.pivot.x) * S.bodyStretch, y = p.y - S.pivot.y;
      return { x: S.pivot.x + x * c - y * s, y: S.pivot.y + x * s + y * c + bob };
    };
    const legs = {};
    for (const leg of LEGS) {
      const isFront = leg.endsWith('F');
      const spec = isFront ? S.front : S.hind;
      const root = toWorld(isFront ? S.shoulder : S.hip);
      const tgt = hoofTarget(gait, leg, phase, isFront);
      const exc = gait ? gait.excursion : 80;
      const swing = Math.max(-1, Math.min(1, tgt.rel / (exc * 0.5)));
      const upperAng = spec.upperAngle + (isFront ? 16 : 14) * swing + (pitch / DEG);
      const J1 = add(root, mul(dir(upperAng), spec.upper)); // cotovelo / soldra
      const distAng = S.distalAngle - tgt.fold;              // eixo boleto→pinça
      const u = dir(distAng);
      const H = { x: tgt.x, y: tgt.y };
      const F = add(H, mul(u, -S.distal));                    // boleto
      const { J, E } = ik2(J1, F, spec.mid, spec.cannon, spec.bend); // joelho/jarrete, boleto
      const Hf = add(E, mul(u, S.distal));                     // pinça final (se não alcançou)
      legs[leg] = {
        leg, isFront, near: leg.startsWith('L'), stance: tgt.stance,
        root, upper: J1, joint: J, fetlock: E, hoof: Hf, u, groundDir: dir(distAng + 55),
        fold: tgt.fold,
      };
    }
    return { toWorld, legs };
  };

  // Primeiro passe; se algum membro apoiado não alcança o chão, abaixa o corpo.
  let bob = bob0;
  let { toWorld, legs } = solve(bob);
  for (let it = 0; it < 10; it++) {
    const deficit = Math.max(0, ...Object.values(legs).filter((l) => l.stance).map((l) => l.hoof.y));
    if (deficit < 0.05) break;
    bob -= deficit * 1.6;
    ({ toWorld, legs } = solve(bob));
  }
  const body = { dy: bob, pitch, pivot: S.pivot };

  // Pescoço e cabeça
  const arch = morph.neckArch ?? 0.4;
  const nodAmp = gait ? gait.nod.amp : 0;
  const nod = gait ? nodAmp * Math.sin(TAU * (gait.nod.freq * phase + gait.nod.phase)) : 0;
  const neckAngle = (gait ? gait.neck : 50) + arch * 10 + nod * 0.6 + (morph.neckLift ?? 0);
  const neckLen = 78 + arch * 6;
  const neckRoot = toWorld({ x: 34, y: 138 });
  const poll = add(neckRoot, mul(dir(neckAngle + pitch / DEG), neckLen));
  const headAngle = -62 - arch * 14 + nod * 0.5 + (gait && gait.id === 'galope' ? 18 : 0) + (gait && gait.id === 'canter' ? 6 : 0);

  const tailLift = (gait ? gait.tail.lift : 0) + (morph.tailCarriage ?? 0) * 25;
  const tailSway = gait ? gait.tail.sway * Math.sin(TAU * (phase * (gait.bob.freq || 1)) + 1.3) : 0;

  return { body, toWorld, legs, neck: { root: neckRoot, poll, angle: neckAngle }, head: { poll, angle: headAngle }, tail: { lift: tailLift, sway: tailSway }, phase };
}
