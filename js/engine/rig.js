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
  front: { upper: 29, mid: 38, cannon: 28, upperAngle: -115, swingDeg: 30, bend: +1 }, // úmero, rádio, canela
  hind: { upper: 36, mid: 42, cannon: 33, upperAngle: -70, swingDeg: 28, bend: -1 },   // fêmur, tíbia, canela
  distal: 25,       // quartela + casco (do boleto à pinça)
  distalAngle: -55, // ângulo do eixo casco–quartela com o solo
  pivot: { x: 0, y: 120 },
  bodyStretch: 1.13, // alongamento horizontal do tronco (cavalo "quadrado")
};

/**
 * IK de dois ossos. bend: +1 dobra para a frente, -1 para trás.
 * soft (cm): perto da extensão total a distância satura suavemente, em vez de travar o membro
 * reto de repente — o joelho nunca “estala” ao esticar ou dobrar.
 */
export function ik2(A, T, l1, l2, bend, soft = 0) {
  const dx = T.x - A.x, dy = T.y - A.y;
  const d = Math.hypot(dx, dy);
  const dmax = l1 + l2 - 1e-6, dmin = Math.abs(l1 - l2) + 1e-6;
  let dc = d;
  if (soft > 0 && d > dmax - soft) dc = dmax - soft * Math.exp(-(d - (dmax - soft)) / soft);
  dc = Math.min(dmax, Math.max(dmin, dc));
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

/** Alvo do casco + dobra distal para um membro. */
function hoofTarget(gait, leg, phase, isFront) {
  const kind = isFront ? 'front' : 'hind';
  const rootX = isFront ? SKELETON.shoulder.x : SKELETON.hip.x;
  const neutral = NEUTRAL[kind] + (SKELETON.bodyStretch - 1) * rootX;
  if (!gait) return { x: neutral, y: 0, fold: 0, stance: true, rel: 0, flight: 0 };
  const t = legPhase(gait, leg, phase);
  const exc = gait.excursion;
  const shift = isFront ? 4 : -2; // alcance do anterior um pouco à frente
  if (t < gait.duty) {
    const s = t / gait.duty;
    const rel = exc * (0.5 - s) + shift;
    return { x: neutral + rel, y: 0, fold: 0, stance: true, rel, flight: 0 };
  }
  const u = (t - gait.duty) / (1 - gait.duty);
  // voo: Hermite cúbica que começa e termina com a velocidade do apoio (no referencial do corpo),
  // assim o casco não “dá um tranco” ao sair nem ao pousar
  const m = -(1 - gait.duty) / gait.duty;
  const u2 = u * u, u3 = u2 * u;
  const e = (-2 * u3 + 3 * u2) + (u3 - 2 * u2 + u) * m + (u3 - u2) * m; // 0 → 1
  const rel = exc * (-0.5 + e) + shift;
  const liftH = isFront ? gait.lift.front : gait.lift.hind;
  const lift = liftH * Math.sin(Math.PI * u) ** 1.6; // expoente > 1: sobe e pousa sem tranco vertical
  const foldMax = isFront ? gait.fold.front : gait.fold.hind;
  // o boleto flexiona logo após a saída (pico em ~37% do voo); sen² começa e termina sem tranco
  const fold = foldMax * Math.sin(Math.PI * Math.pow(u, 0.7)) ** 2;
  return { x: neutral + rel, y: lift, fold, stance: false, rel, flight: Math.sin(Math.PI * u) ** 2 };
}

// Alcance máximo usado do par (rádio+canela / tíbia+canela). Em pé o anterior fica a ~98,9%:
// o limite precisa ficar acima disso, senão o corpo “afunda” assim que o cavalo anda.
export const REACH = { front: 0.975, hind: 0.97 };
export const IK_SOFT = 0.25; // cm; abaixo de (1 − REACH)·comprimento, então o apoio é exato
export const IK_SOFT_FLIGHT = 7; // cm extras no meio do voo
const clamp1 = (v) => Math.max(-1, Math.min(1, v));

/** Saturação suave (sem quina) do giro normalizado do membro. */
const softSat = (x) => x / Math.sqrt(1 + (x / 1.5) ** 2);

/** Ângulo do úmero/fêmur: acompanha o deslocamento do casco, de forma lisa. */
function upperAngleOf(spec, rel, exc, pitch) {
  return spec.upperAngle + spec.swingDeg * softSat(rel / (exc * 0.5)) + pitch / DEG;
}

const TAU = Math.PI * 2;
const bobRaw = (gait, phase) => gait.bob.amp * Math.cos(TAU * (gait.bob.freq * phase + gait.bob.phase));
const pitchAt = (gait, phase) => gait.pitch * Math.sin(TAU * (phase + 0.15)) * DEG;

function makeToWorld(pitch, bob) {
  const S = SKELETON;
  const c = Math.cos(pitch), s = Math.sin(pitch);
  return (p) => {
    const x = (p.x - S.pivot.x) * S.bodyStretch, y = p.y - S.pivot.y;
    return { x: S.pivot.x + x * c - y * s, y: S.pivot.y + x * s + y * c + bob };
  };
}

/** Boleto-alvo e eixo distal de um membro nesta fase. */
function legTarget(gait, leg, phase) {
  const isFront = leg.endsWith('F');
  const tgt = hoofTarget(gait, leg, phase, isFront);
  const u = dir(SKELETON.distalAngle - tgt.fold);
  const H = { x: tgt.x, y: tgt.y };
  return { isFront, tgt, u, H, F: add(H, mul(u, -SKELETON.distal)) };
}

/**
 * Altura do corpo ao longo do ciclo, pré-calculada por andadura: segue o balanço da andadura,
 * mas nunca acima do que deixa os quatro membros alcançarem seus alvos; depois é suavizada
 * (filtro gaussiano circular) e rebaixada o mínimo para continuar alcançável. Resultado: curva lisa.
 */
const BOB_N = 360;
const bobCache = new WeakMap();
export function bobTable(gait) {
  let t = bobCache.get(gait);
  if (t) return t;
  const S = SKELETON;
  const raw = new Float64Array(BOB_N), allowed = new Float64Array(BOB_N);
  for (let i = 0; i < BOB_N; i++) {
    const phase = i / BOB_N;
    const toWorld = makeToWorld(pitchAt(gait, phase), 0);
    let lim = Infinity;
    for (const leg of LEGS) {
      const { isFront, tgt, F } = legTarget(gait, leg, phase);
      if (!tgt.stance) continue; // no ar o casco pode ficar um pouco aquém do alvo (IK suave)
      const spec = isFront ? S.front : S.hind;
      const root = toWorld(isFront ? S.shoulder : S.hip);
      const J1 = add(root, mul(dir(upperAngleOf(spec, tgt.rel, gait.excursion, pitchAt(gait, phase))), spec.upper));
      const R = (spec.mid + spec.cannon) * REACH[isFront ? 'front' : 'hind'];
      const dx = Math.min(Math.abs(J1.x - F.x), R - 1); // testes garantem folga horizontal
      lim = Math.min(lim, F.y + Math.sqrt(R * R - dx * dx) - J1.y);
    }
    allowed[i] = lim;
    raw[i] = Math.min(bobRaw(gait, phase), lim);
  }
  // suavização sem violar o limite: erosão (mínimo na janela) seguida de média gaussiana na
  // mesma janela — cada ponto fica ≤ raw, então o casco apoiado sempre alcança o chão,
  // e a curva começa a descer antes do pouso em vez de dar um degrau.
  const rad = 14, sigma = 7;
  const ero = new Float64Array(BOB_N);
  for (let i = 0; i < BOB_N; i++) {
    let m = Infinity;
    for (let k = -rad; k <= rad; k++) m = Math.min(m, raw[(i + k + BOB_N) % BOB_N]);
    ero[i] = m;
  }
  const w = [];
  for (let k = -rad; k <= rad; k++) w.push(Math.exp(-(k * k) / (2 * sigma * sigma)));
  const wsum = w.reduce((x, y) => x + y, 0);
  const sm = new Float64Array(BOB_N);
  for (let i = 0; i < BOB_N; i++) {
    let acc = 0;
    for (let k = -rad; k <= rad; k++) acc += ero[(i + k + BOB_N) % BOB_N] * w[k + rad];
    sm[i] = acc / wsum;
  }
  t = sm;
  bobCache.set(gait, t);
  return t;
}

function bobAt(gait, phase) {
  const t = bobTable(gait);
  const x = (((phase % 1) + 1) % 1) * BOB_N;
  const i = Math.floor(x), f = x - i;
  // interpolação cúbica (Catmull-Rom) circular: velocidade contínua
  const p = (k) => t[(i + k + BOB_N) % BOB_N];
  const a = p(-1), b = p(0), c = p(1), d = p(2);
  return b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)));
}

/**
 * Calcula a pose completa.
 * @param {object} gait definição de GAITS (ou null para em pé)
 * @param {number} phase 0–1
 * @param {object} morph { neckArch, tailCarriage }
 */
export function computePose(gait, phase = 0, morph = {}) {
  const S = SKELETON;
  const pitch = gait ? pitchAt(gait, phase) : 0;
  const bob = gait ? bobAt(gait, phase) : 0;
  const toWorld = makeToWorld(pitch, bob);
  const legs = {};
  for (const leg of LEGS) {
    const { isFront, tgt, u, F } = legTarget(gait, leg, phase);
    const spec = isFront ? S.front : S.hind;
    const root = toWorld(isFront ? S.shoulder : S.hip);
    const J1 = add(root, mul(dir(upperAngleOf(spec, tgt.rel, gait ? gait.excursion : 80, pitch)), spec.upper)); // cotovelo / soldra
    // no ar a folga da IK cresce suavemente (0 no pouso e na saída): o joelho não estala reto
    const { J, E } = ik2(J1, F, spec.mid, spec.cannon, spec.bend, IK_SOFT + IK_SOFT_FLIGHT * tgt.flight); // joelho/jarrete, boleto
    const Hf = add(E, mul(u, S.distal));                     // pinça
    legs[leg] = {
      leg, isFront, near: leg.startsWith('L'), stance: tgt.stance,
      root, upper: J1, joint: J, fetlock: E, hoof: Hf, u, groundDir: dir(S.distalAngle - tgt.fold + 55),
      fold: tgt.fold,
    };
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
