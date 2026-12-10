// Renderizador do cavalo procedural em <canvas>.
// Consome a pose de rig.js e uma "look" (cores/padrões) vinda de genetics.js.

import { computePose, SKELETON } from './rig.js';
import { GAITS } from './gaits.js';

const DEG = Math.PI / 180;
const dir = (deg) => ({ x: Math.cos(deg * DEG), y: Math.sin(deg * DEG) });
const add = (a, b) => ({ x: a.x + b.x, y: a.y + b.y });
const sub = (a, b) => ({ x: a.x - b.x, y: a.y - b.y });
const mul = (a, k) => ({ x: a.x * k, y: a.y * k });
const lerpP = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
const norm = (a) => { const l = Math.hypot(a.x, a.y) || 1; return { x: a.x / l, y: a.y / l }; };
const perp = (a) => ({ x: -a.y, y: a.x });

export const DEFAULT_LOOK = {
  body: '#7a3a1c', mane: '#17120f', tail: '#17120f', legs: '#17120f', pointsLevel: 3.2,
  dorsal: null, muzzle: null, eye: '#1a120d', hoof: '#3a3230',
  gray: 0, roan: false, tobiano: false, frame: false, lp: null, spot: '#17120f',
  face: 'none', socks: { LF: 0, RF: 0, LH: 0, RH: 0 },
};

export const DEFAULT_MORPH = {
  height: 158, build: 0.35, maneLen: 0.5, tailLen: 0.6, feather: 0, profile: 'reto',
  neckArch: 0.4, tailCarriage: 0, headSize: 1,
};

export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Curva suave fechada (Catmull-Rom → Bézier)
function smoothPath(ctx, pts, closed = true, t = 0.5) {
  const n = pts.length;
  if (n < 2) return;
  ctx.moveTo(pts[0].x, pts[0].y);
  const last = closed ? n : n - 1;
  for (let i = 0; i < last; i++) {
    const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    const a0 = closed || i > 0 ? p0 : p1;
    const a3 = closed || i < n - 2 ? p3 : p2;
    const c1 = { x: p1.x + (p2.x - a0.x) * t / 3, y: p1.y + (p2.y - a0.y) * t / 3 };
    const c2 = { x: p2.x - (a3.x - p1.x) * t / 3, y: p2.y - (a3.y - p1.y) * t / 3 };
    ctx.bezierCurveTo(c1.x, c1.y, c2.x, c2.y, p2.x, p2.y);
  }
  if (closed) ctx.closePath();
}

// Membro cônico: cadeia de pontos com larguras.
function limb(ctx, pts, widths) {
  const left = [], right = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    const nrm = perp(norm(sub(b, a)));
    left.push(add(pts[i], mul(nrm, widths[i] / 2)));
    right.push(add(pts[i], mul(nrm, -widths[i] / 2)));
  }
  ctx.beginPath();
  smoothPath(ctx, [...left, ...right.reverse()], true, 0.35);
  ctx.fill();
  for (let i = 1; i < pts.length - 1; i++) {
    ctx.beginPath();
    ctx.arc(pts[i].x, pts[i].y, widths[i] / 2, 0, Math.PI * 2);
    ctx.fill();
  }
}

const TORSO = [
  [24, 160], [10, 156], [-6, 151], [-28, 152], [-46, 156.5], [-62, 155], [-71, 150], [-77, 139],
  [-79, 127], [-75, 113], [-66, 103], [-48, 97], [-30, 94], [-10, 90.5], [12, 89.5], [28, 91.5],
  [40, 97], [50, 107], [55.5, 119], [54, 132], [44, 148],
];

function headPoints(profile) {
  const bridge = profile === 'côncavo' ? 3.5 : profile === 'convexo' ? 9.5 : 6.5;
  const brow = profile === 'côncavo' ? 9.5 : 8;
  return [
    [-3, 4], [8, 7.5], [20, brow], [34, bridge], [47, profile === 'convexo' ? 6.5 : 4.5], [55, 1.5],
    [59, -3.5], [58.5, -8.5], [54.5, -11.5], [49, -13], [44, -11.5], [34, -14.5], [22, -20],
    [12, -23], [3, -19.5], [-1, -12],
  ];
}

/** Dados geométricos de cada membro para desenhar. */
function legGeometry(L, build) {
  const wm = 0.9 + 0.45 * build;
  const C = add(L.fetlock, mul(L.u, 15)); // coroa
  const g = L.groundDir, n = perp(g);
  const H = L.hoof;
  const pasternEnd = sub(C, mul(g, 3));
  const pts = [L.root, L.upper, L.joint, L.fetlock, pasternEnd];
  const widths = L.isFront
    ? [24 * wm, 15.5 * wm, 8.6 * wm, 8.2 * wm, 7 * wm]
    : [30 * wm, 21 * wm, 9.4 * wm, 8.4 * wm, 7 * wm];
  const hoofPoly = [H, sub(H, mul(g, 11 * wm)), add(sub(H, mul(g, 12.5 * wm)), mul(n, 5)), add(sub(C, mul(g, 6 * wm)), mul(n, 0.5)), add(C, mul(g, 0.5))];
  return { pts, widths, hoofPoly, C, wm };
}

function drawLegChain(ctx, L, build, color) {
  const G = legGeometry(L, build);
  ctx.fillStyle = color;
  limb(ctx, G.pts, G.widths);
  // saliências: joelho (carpo) ou ponta do jarrete (calcâneo)
  ctx.beginPath();
  if (L.isFront) ctx.arc(L.joint.x + 0.8, L.joint.y, 5 * G.wm, 0, Math.PI * 2);
  else {
    const back = norm(sub(L.joint, L.upper));
    const pt = add(L.joint, mul(perp(back), 3.2));
    ctx.arc(pt.x, pt.y, 5.4 * G.wm, 0, Math.PI * 2);
  }
  ctx.fill();
  ctx.beginPath();
  ctx.arc(L.fetlock.x, L.fetlock.y, 5.2 * G.wm, 0, Math.PI * 2);
  ctx.fill();
  return G;
}

/** Pinta a parte distal do membro (meia/calçado ou pontos pretos). level: 0–4 */
function overlayLeg(ctx, L, G, level, color) {
  if (!level) return;
  ctx.fillStyle = color;
  const { pts, widths } = G;
  // de baixo (coroa) para cima
  const chain = [pts[4], pts[3], pts[2], pts[1]];
  const w = [widths[4] + 0.6, widths[3] + 1.2, widths[2] + 1.2, widths[1] + 1];
  if (level <= 1) {
    limb(ctx, [lerpP(chain[0], chain[1], 0.0), lerpP(chain[0], chain[1], 0.35)], [w[0], w[0]]);
    return;
  }
  const seg = [];
  const sw = [];
  seg.push(chain[0]); sw.push(w[0]);
  if (level < 2) { seg.push(lerpP(chain[0], chain[1], level - 1)); sw.push(w[1]); }
  else {
    seg.push(chain[1]); sw.push(w[1]);
    if (level < 3) { seg.push(lerpP(chain[1], chain[2], (level - 2) * 0.9 + 0.12)); sw.push(w[1]); }
    else {
      seg.push(chain[2]); sw.push(w[2]);
      seg.push(lerpP(chain[2], chain[3], Math.min(1, (level - 3) * 0.6))); sw.push(w[2] + (w[3] - w[2]) * Math.min(1, level - 3) * 0.6);
    }
  }
  limb(ctx, seg, sw);
  ctx.beginPath(); ctx.arc(L.fetlock.x, L.fetlock.y, 5.4 * G.wm, 0, Math.PI * 2); ctx.fill();
  if (level >= 3) {
    ctx.beginPath();
    if (L.isFront) ctx.arc(L.joint.x + 0.8, L.joint.y, 5.2 * G.wm, 0, Math.PI * 2);
    else {
      const back = norm(sub(L.joint, L.upper));
      const pt = add(L.joint, mul(perp(back), 3.2));
      ctx.arc(pt.x, pt.y, 5.6 * G.wm, 0, Math.PI * 2);
    }
    ctx.fill();
  }
}

function drawHoof(ctx, G, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  G.hoofPoly.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.closePath();
  ctx.fill();
}

function drawFeather(ctx, L, G, color, amount, rnd) {
  if (amount <= 0) return;
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.1;
  ctx.lineCap = 'round';
  const base = L.fetlock;
  const along = norm(sub(G.C, base));
  const back = L.isFront ? -1 : -1;
  const n = Math.round(10 + 14 * amount);
  for (let i = 0; i < n; i++) {
    const t = i / n;
    const s = add(lerpP(add(base, mul(along, -10 * amount)), G.C, t), { x: back * 2, y: 0 });
    const len = (6 + 10 * amount) * (0.7 + 0.5 * rnd());
    const e = add(s, { x: back * (3 + 6 * amount) * rnd() - 1, y: -len });
    ctx.beginPath();
    ctx.moveTo(s.x, s.y);
    ctx.quadraticCurveTo(s.x + back * 4, s.y - len * 0.5, e.x, Math.max(-1, e.y));
    ctx.stroke();
  }
}

function headTransform(pose, scale) {
  const P = pose.head.poll;
  const X = dir(pose.head.angle), Y = dir(pose.head.angle + 90);
  return (lx, ly) => ({ x: P.x + (X.x * lx + Y.x * ly) * scale, y: P.y + (X.y * lx + Y.y * ly) * scale });
}

function shade(hex, amt) {
  const c = hex.replace('#', '');
  const r = parseInt(c.slice(0, 2), 16), g = parseInt(c.slice(2, 4), 16), b = parseInt(c.slice(4, 6), 16);
  const f = (v) => Math.max(0, Math.min(255, Math.round(amt < 0 ? v * (1 + amt) : v + (255 - v) * amt)));
  return `#${[f(r), f(g), f(b)].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

/** Ponto na cabeça (coordenadas locais) convertido para o mundo, com a mesma escala do desenho. */
export function headPoint(pose, morph, lx, ly) {
  const m = { ...DEFAULT_MORPH, ...morph };
  const hs = m.headSize * 1.08 * (1 + 0.08 * m.build);
  return headTransform(pose, hs)(lx, ly);
}

export class HorseRenderer {
  constructor() {
    this.layer = typeof document !== 'undefined' ? document.createElement('canvas') : null;
    this.lctx = this.layer ? this.layer.getContext('2d') : null;
  }

  /**
   * Desenha um cavalo.
   * @param ctx contexto destino
   * @param pose resultado de computePose
   * @param look cores/padrões
   * @param morph proporções
   * @param o { x, y (px do chão), pxPerCm, facing (1|-1), dpr, seed, shadow }
   */
  draw(ctx, pose, look, morph, o) {
    look = { ...DEFAULT_LOOK, ...look, socks: { ...DEFAULT_LOOK.socks, ...(look && look.socks) } };
    morph = { ...DEFAULT_MORPH, ...morph };
    const dpr = o.dpr || 1;
    const s = o.pxPerCm * (morph.height / 158);
    const k = s * dpr;
    const W = Math.ceil(300 * k), Hh = Math.ceil(250 * k);
    const ox = 125 * k, oy = 232 * k;
    if (this.layer.width !== W || this.layer.height !== Hh) {
      this.layer.width = W; this.layer.height = Hh;
    }
    const c = this.lctx;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalCompositeOperation = 'source-over';
    c.globalAlpha = 1;
    c.clearRect(0, 0, W, Hh);
    c.setTransform(k, 0, 0, -k, ox, oy);
    c.lineJoin = 'round';
    this._paint(c, pose, look, morph, o.seed ?? 7);

    ctx.save();
    if (o.shadow !== false) {
      ctx.fillStyle = 'rgba(30,20,10,0.16)';
      ctx.beginPath();
      ctx.ellipse(o.x, o.y + 1, 95 * s, 7 * s, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.translate(o.x, o.y);
    ctx.scale(o.facing || 1, 1);
    ctx.drawImage(this.layer, -ox / dpr, -oy / dpr, W / dpr, Hh / dpr);
    ctx.restore();
  }

  _paint(c, pose, look, morph, seed) {
    const build = morph.build;
    const tw = pose.toWorld;
    const legs = pose.legs;

    // 1) membros distantes (escurecidos)
    for (const id of ['RH', 'RF']) {
      const L = legs[id];
      const G = drawLegChain(c, L, build, look.body);
      overlayLeg(c, L, G, look.pointsLevel && look.legs !== look.body ? look.pointsLevel : 0, look.legs);
      overlayLeg(c, L, G, look.socks[id], '#f3efe6');
      drawHoof(c, G, look.socks[id] ? '#c9b892' : look.hoof);
      drawFeather(c, L, G, look.socks[id] ? '#f3efe6' : look.legs, morph.feather, mulberry32(seed + id.length * 3));
    }
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalCompositeOperation = 'source-atop';
    c.fillStyle = 'rgba(10,6,2,0.26)';
    c.fillRect(0, 0, this.layer.width, this.layer.height);
    c.restore();
    c.globalCompositeOperation = 'source-over';

    // 2) cauda
    this._tail(c, pose, look, morph, seed);

    // 3) tronco, pescoço, cabeça
    const hs = morph.headSize * 1.08 * (1 + 0.08 * build);
    const hT = headTransform(pose, hs);
    const torso = TORSO.map(([x, y]) => tw({ x, y: y < 100 ? y - build * 5 : y + (x > -60 && x < 40 && y > 150 ? build * 1.5 : 0) }));
    c.fillStyle = look.body;
    c.beginPath();
    smoothPath(c, torso, true, 0.55);
    c.fill();

    // orelha distante
    c.fillStyle = shade(look.body, -0.25);
    const earFar = [hT(-1, 4), hT(5.5, 5), hT(-5, 18.5)];
    c.beginPath(); smoothPath(c, earFar, true, 0.4); c.fill();

    // pescoço
    const arch = morph.neckArch;
    const W0 = tw({ x: 10, y: 157 + build });
    const Pt = hT(-2.5, 5);
    const Th = hT(3, -17.5);
    const Nb = tw({ x: 55, y: 117 - build * 4 });
    const crestN = perp(norm(sub(Pt, W0)));
    const Cc = add(lerpP(W0, Pt, 0.5), mul(crestN, 9 + arch * 10 + build * 5));
    const frontN = perp(norm(sub(Nb, Th)));
    const Cf = add(lerpP(Th, Nb, 0.5), mul(frontN, -(3 + build * 5)));
    c.fillStyle = look.body;
    c.beginPath();
    c.moveTo(W0.x, W0.y);
    c.quadraticCurveTo(Cc.x, Cc.y, Pt.x, Pt.y);
    c.lineTo(Th.x, Th.y);
    c.quadraticCurveTo(Cf.x, Cf.y, Nb.x, Nb.y);
    const inner = tw({ x: 18, y: 130 });
    c.lineTo(inner.x, inner.y);
    c.closePath();
    c.fill();

    // cabeça
    const hp = headPoints(morph.profile).map(([x, y]) => hT(x, y));
    const headPath = new Path2D();
    smoothPath(headPath, hp, true, 0.5);
    c.fill(headPath);
    if (look.muzzle) {
      c.save();
      c.clip(headPath);
      const m = hT(55, -6);
      const gr = c.createRadialGradient(m.x, m.y, 1, m.x, m.y, 13 * hs);
      gr.addColorStop(0, look.muzzle); gr.addColorStop(1, look.muzzle + '00');
      c.fillStyle = gr;
      c.fillRect(m.x - 20, m.y - 20, 40, 40);
      c.restore();
    }
    this._face(c, headPath, hT, look.face);
    // olho
    const eye = hT(17, 1.5);
    c.fillStyle = '#0e0907';
    c.beginPath(); c.ellipse(eye.x, eye.y, 3.1 * hs, 2.3 * hs, pose.head.angle * DEG + 0.3, 0, Math.PI * 2); c.fill();
    c.fillStyle = look.eye;
    c.beginPath(); c.ellipse(eye.x, eye.y, 2.3 * hs, 1.7 * hs, pose.head.angle * DEG + 0.3, 0, Math.PI * 2); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.75)';
    c.beginPath(); c.arc(eye.x + 0.7, eye.y + 0.5, 0.55 * hs, 0, Math.PI * 2); c.fill();
    // narina e boca
    c.strokeStyle = 'rgba(0,0,0,0.45)';
    c.lineWidth = 0.9;
    c.lineCap = 'round';
    const n1 = hT(51, -0.5), n2 = hT(54.5, -4), n3 = hT(52, -6);
    c.beginPath(); c.moveTo(n1.x, n1.y); c.quadraticCurveTo(n2.x, n2.y, n3.x, n3.y); c.stroke();
    const m1 = hT(57, -10), m2 = hT(52, -10.5);
    c.beginPath(); c.moveTo(m1.x, m1.y); c.lineTo(m2.x, m2.y); c.stroke();
    // orelha próxima
    c.fillStyle = look.body;
    const earNear = [hT(-3.5, 3), hT(4, 4.2), hT(-8, 18.5)];
    c.beginPath(); smoothPath(c, earNear, true, 0.4); c.fill();
    c.fillStyle = 'rgba(0,0,0,0.22)';
    const earIn = [hT(-2.5, 4.5), hT(2.4, 5.2), hT(-6.8, 16)];
    c.beginPath(); smoothPath(c, earIn, true, 0.4); c.fill();

    // listra dorsal (dun)
    if (look.dorsal) {
      c.strokeStyle = look.dorsal;
      c.lineWidth = 2.2;
      c.lineCap = 'round';
      const d = [tw({ x: 16, y: 157.5 }), tw({ x: -6, y: 150.2 }), tw({ x: -30, y: 152.2 }), tw({ x: -50, y: 156 }), tw({ x: -66, y: 153 })];
      c.beginPath(); smoothPath(c, d, false, 0.5); c.stroke();
    }

    // 4) crina e topete
    this._mane(c, pose, look, morph, W0, Cc, Pt, hT, seed);

    // 5) membros próximos
    for (const id of ['LH', 'LF']) {
      const L = legs[id];
      const G = drawLegChain(c, L, build, look.body);
      overlayLeg(c, L, G, look.pointsLevel && look.legs !== look.body ? look.pointsLevel : 0, look.legs);
      overlayLeg(c, L, G, look.socks[id], '#f6f2ea');
      drawHoof(c, G, look.socks[id] ? '#cdbb96' : look.hoof);
      drawFeather(c, L, G, look.socks[id] ? '#f6f2ea' : look.legs, morph.feather, mulberry32(seed + id.length * 7));
    }

    // 6) padrões sobre tudo que já foi pintado
    c.globalCompositeOperation = 'source-atop';
    this._patterns(c, pose, look, morph, hT, seed);
    this._shading(c, pose);
    c.globalCompositeOperation = 'source-over';
  }

  _face(c, headPath, hT, face) {
    if (!face || face === 'none') return;
    c.save();
    c.clip(headPath);
    c.fillStyle = '#f6f2ea';
    c.beginPath();
    if (face === 'estrela') {
      smoothPath(c, [hT(17, 7.2), hT(21, 9), hT(25, 7.5), hT(21, 5.5)], true, 0.6);
    } else if (face === 'filete') {
      smoothPath(c, [hT(18, 8), hT(22, 8.6), hT(46, 5), hT(50, 3), hT(47, 2.5), hT(22, 6.4)], true, 0.5);
    } else if (face === 'malacara') {
      smoothPath(c, [hT(12, 9), hT(24, 12), hT(48, 8), hT(62, 0), hT(60, -8), hT(52, -2), hT(36, 1), hT(20, 3)], true, 0.5);
    } else if (face === 'cara-aberta') {
      smoothPath(c, [hT(6, 12), hT(26, 14), hT(52, 9), hT(64, 0), hT(60, -14), hT(46, -9), hT(30, -6), hT(19, -2), hT(8, 2)], true, 0.5);
    }
    c.fill();
    c.restore();
  }

  _tail(c, pose, look, morph, seed) {
    const tw = pose.toWorld;
    const rnd = mulberry32(seed * 3 + 1);
    const dock = tw({ x: -69, y: 151 });
    const lift = pose.tail.lift;
    const sway = pose.tail.sway;
    const dockAng = -122 - lift * 1.6 + sway * 0.5 + pose.body.pitch / DEG;
    const dv = dir(dockAng);
    const dockEnd = add(dock, mul(dv, 22));
    const hairAng = -97 - lift * 2.0 + sway;
    const L = 50 + morph.tailLen * 70;
    c.lineCap = 'round';
    c.strokeStyle = look.tail;
    c.fillStyle = look.tail;
    // volume
    const end = add(dockEnd, mul(dir(hairAng), L * 0.85));
    const ctl = add(dockEnd, mul(dir((dockAng + hairAng) / 2), L * 0.35));
    const side = perp(dir(hairAng));
    c.beginPath();
    c.moveTo(dock.x, dock.y + 3);
    c.lineTo(dockEnd.x - side.x * 4, dockEnd.y - side.y * 4);
    c.quadraticCurveTo(ctl.x - side.x * 7, ctl.y - side.y * 7, end.x - side.x * 6, end.y - side.y * 6);
    c.lineTo(end.x + side.x * 6, end.y + side.y * 6);
    c.quadraticCurveTo(ctl.x + side.x * 7, ctl.y + side.y * 7, dockEnd.x + side.x * 5, dockEnd.y + side.y * 5);
    c.lineTo(dock.x + 2, dock.y - 4);
    c.closePath();
    c.fill();
    for (let i = 0; i < 30; i++) {
      const t = rnd();
      const st = lerpP(dock, dockEnd, 0.15 + t * 0.85);
      const a = hairAng + (rnd() - 0.5) * 16;
      const len = L * (0.55 + 0.5 * rnd()) * (1 - t * 0.25);
      const cp = add(st, mul(dir((dockAng + a) / 2), len * 0.4));
      const en = add(st, mul(dir(a), len));
      c.lineWidth = 1.1 + rnd() * 1.5;
      c.beginPath();
      c.moveTo(st.x, st.y);
      c.quadraticCurveTo(cp.x, cp.y, en.x, Math.max(1, en.y));
      c.stroke();
    }
  }

  _mane(c, pose, look, morph, W0, Cc, Pt, hT, seed) {
    const rnd = mulberry32(seed * 5 + 2);
    const len = 4 + morph.maneLen * 30;
    c.strokeStyle = look.mane;
    c.fillStyle = look.mane;
    c.lineCap = 'round';
    const q = (t) => ({
      x: (1 - t) * (1 - t) * Pt.x + 2 * (1 - t) * t * Cc.x + t * t * W0.x,
      y: (1 - t) * (1 - t) * Pt.y + 2 * (1 - t) * t * Cc.y + t * t * W0.y,
    });
    // faixa base
    c.lineWidth = 4.5;
    c.beginPath();
    for (let i = 0; i <= 20; i++) { const p = q(i / 20); i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y); }
    c.stroke();
    const n = 46;
    const flow = Math.sin(pose.phase * Math.PI * 2);
    for (let i = 0; i < n; i++) {
      const t = (i + rnd() * 0.8) / n;
      const p = q(t);
      const tg = norm(sub(q(Math.min(1, t + 0.02)), q(Math.max(0, t - 0.02))));
      const dn = perp(tg); // da crista em direção ao pescoço
      const l = len * (0.6 + 0.6 * rnd()) * (0.75 + 0.35 * Math.sin(t * Math.PI));
      const sway = (rnd() - 0.5) * 3 + flow * 1.5;
      const e = add(add(p, mul(dn, l)), { x: -l * 0.25 + sway, y: 0 });
      const cp = add(add(p, mul(dn, l * 0.5)), { x: sway * 0.5 + 2, y: 0 });
      c.lineWidth = 1 + rnd() * 1.5;
      c.beginPath();
      c.moveTo(p.x, p.y);
      c.quadraticCurveTo(cp.x, cp.y, e.x, e.y);
      c.stroke();
    }
    // topete
    for (let i = 0; i < 9; i++) {
      const st = hT(-1 + rnd() * 3, 5 + rnd() * 2);
      const en = hT(8 + rnd() * (6 + morph.maneLen * 10), 8 + rnd() * 3);
      const cp = hT(4, 10);
      c.lineWidth = 1 + rnd();
      c.beginPath(); c.moveTo(st.x, st.y); c.quadraticCurveTo(cp.x, cp.y, en.x, en.y); c.stroke();
    }
  }

  _patterns(c, pose, look, morph, hT, seed) {
    const tw = pose.toWorld;
    const blob = (pts, color) => {
      c.fillStyle = color;
      c.beginPath();
      smoothPath(c, pts.map(([x, y]) => tw({ x, y })), true, 0.6);
      c.fill();
    };
    const white = '#f4f0e7';

    if (look.tobiano) {
      blob([[-4, 170], [-30, 172], [-58, 168], [-62, 140], [-50, 112], [-30, 88], [-4, 84], [12, 100], [8, 128], [10, 160]], white);
      blob([[30, 100], [44, 96], [56, 112], [52, 124], [38, 118]], white);
      c.fillStyle = white;
      c.fillRect(-140, -5, 260, 52); // membros brancos abaixo dos joelhos/jarretes
    }
    if (look.frame) {
      const rnd = mulberry32(seed + 99);
      const j = () => (rnd() - 0.5) * 6;
      blob([[-38, 128 + j()], [-20, 136 + j()], [4, 132 + j()], [18, 124 + j()], [10, 110 + j()], [-14, 104 + j()], [-34, 110 + j()]], white);
      const nm = lerpP(pose.neck.root, pose.neck.poll, 0.45);
      c.fillStyle = white;
      c.beginPath();
      c.ellipse(nm.x + 4, nm.y - 6, 11, 8, 0.9, 0, Math.PI * 2);
      c.fill();
    }
    if (look.roan) {
      const rnd = mulberry32(seed + 7);
      c.fillStyle = 'rgba(245,240,232,0.58)';
      for (let i = 0; i < 900; i++) {
        const x = -76 + rnd() * 128, y = 86 + rnd() * 74;
        const p = tw({ x, y });
        c.fillRect(p.x, p.y, 0.9 + rnd() * 0.8, 0.9 + rnd() * 0.8);
      }
      for (let i = 0; i < 160; i++) {
        const t = rnd();
        const p0 = lerpP(pose.neck.root, pose.neck.poll, t * 0.7);
        c.fillRect(p0.x - 10 + rnd() * 20, p0.y - 10 + rnd() * 20, 0.9 + rnd() * 0.7, 0.9 + rnd() * 0.7);
      }
    }
    if (look.lp) {
      const rnd = mulberry32(seed + 31);
      const spots = (n, [x0, x1], [y0, y1], rMin, rMax) => {
        c.fillStyle = look.spot;
        for (let i = 0; i < n; i++) {
          const x = x0 + rnd() * (x1 - x0);
          const y = y0 + rnd() * (y1 - y0);
          const p = tw({ x, y });
          c.beginPath();
          c.ellipse(p.x, p.y, rMin + rnd() * (rMax - rMin), rMin + rnd() * (rMax - rMin) * 0.8, rnd() * 3, 0, Math.PI * 2);
          c.fill();
        }
      };
      if (look.lp === 'leopard' || look.lp === 'fewspot') {
        c.fillStyle = white;
        c.fillRect(-140, 40, 300, 200);
        blob([[-80, 140], [60, 140], [60, 40], [-80, 40]], white);
        if (look.lp === 'leopard') {
          spots(90, [-78, 56], [40, 160], 1.8, 4.2);
          const rr = mulberry32(seed + 3);
          c.fillStyle = look.spot;
          for (let i = 0; i < 26; i++) {
            const p = lerpP(pose.neck.root, pose.neck.poll, rr() * 0.85);
            c.beginPath(); c.arc(p.x - 8 + rr() * 16, p.y - 8 + rr() * 16, 1.6 + rr() * 2.2, 0, Math.PI * 2); c.fill();
          }
        } else {
          spots(9, [-70, 50], [60, 150], 1.2, 2.4);
        }
      } else {
        blob([[-14, 160], [-40, 162], [-66, 158], [-78, 134], [-72, 108], [-54, 104], [-34, 116], [-16, 136]], white);
        if (look.lp === 'blanket') spots(26, [-70, -20], [112, 156], 1.6, 3.4);
      }
    }
    if (look.gray > 0) {
      const g = look.gray;
      c.save();
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.fillStyle = `rgba(214,212,206,${Math.min(0.94, g * 0.95)})`;
      c.fillRect(0, 0, this.layer.width, this.layer.height);
      c.restore();
      if (g > 0.3 && g < 0.85) {
        const rnd = mulberry32(seed + 5);
        const a = Math.sin(((g - 0.3) / 0.55) * Math.PI) * 0.5;
        for (let i = 0; i < 70; i++) {
          const p = tw({ x: -72 + rnd() * 110, y: 94 + rnd() * 62 });
          const r = 3 + rnd() * 3;
          c.fillStyle = `rgba(120,118,112,${a * 0.5})`;
          c.beginPath(); c.arc(p.x, p.y, r + 1.4, 0, Math.PI * 2); c.fill();
          c.fillStyle = `rgba(236,234,229,${a})`;
          c.beginPath(); c.arc(p.x, p.y, r, 0, Math.PI * 2); c.fill();
        }
      }
    }
  }

  _shading(c, pose) {
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    const H = this.layer.height;
    const g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0.0, 'rgba(255,248,235,0.10)');
    g.addColorStop(0.45, 'rgba(255,248,235,0.0)');
    g.addColorStop(0.62, 'rgba(20,10,4,0.10)');
    g.addColorStop(1.0, 'rgba(20,10,4,0.22)');
    c.fillStyle = g;
    c.fillRect(0, 0, this.layer.width, H);
    c.restore();
    // brilho de musculatura (espádua e garupa)
    const tw = pose.toWorld;
    // brilho suave e alongado, para não virar uma “mancha” redonda em pelagens escuras
    for (const [x, y, r] of [[36, 132, 26], [-50, 140, 30]]) {
      const p = tw({ x, y });
      c.save();
      c.translate(p.x, p.y);
      c.scale(1.35, 0.8);
      const gr = c.createRadialGradient(0, -4, 0, 0, 0, r);
      gr.addColorStop(0, 'rgba(255,245,225,0.08)');
      gr.addColorStop(0.6, 'rgba(255,245,225,0.03)');
      gr.addColorStop(1, 'rgba(255,245,225,0)');
      c.fillStyle = gr;
      c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.fill();
      c.restore();
    }
  }
}

/** Cavalo animado com estado próprio. */
export class Horse {
  constructor({ look = {}, morph = {}, gait = 'passo', phase = 0, seed = 7 } = {}) {
    this.look = look;
    this.morph = { ...DEFAULT_MORPH, ...morph };
    this.gaitId = gait;
    this.phase = phase;
    this.seed = seed;
    this.renderer = new HorseRenderer();
  }
  get gait() { return this.gaitId ? GAITS[this.gaitId] : null; }
  setGait(id) { this.gaitId = id; }
  update(dt, rate = 1) {
    const g = this.gait;
    if (!g) return;
    this.phase = (this.phase + dt * g.strideHz * rate) % 1;
  }
  pose() { return computePose(this.gait, this.phase, this.morph); }
  draw(ctx, o) {
    this.renderer.draw(ctx, this.pose(), this.look, this.morph, { seed: this.seed, ...o });
  }
}

export { SKELETON };
