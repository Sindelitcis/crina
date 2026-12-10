// Renderizador do cavalo procedural em <canvas>.
// Consome a pose de rig.js e uma "look" (cores/padrões) vinda de genetics.js.
//
// Pinta em três camadas (membros distantes, corpo, membros próximos), cada uma com padrões e
// sombreamento próprios, e junta tudo com um contorno fino que separa o cavalo do fundo —
// claro em fundo escuro, escuro em fundo claro —, para cauda e crina escuras não sumirem.

import { computePose, SKELETON } from './rig.js';
import { GAITS } from './gaits.js';

const DEG = Math.PI / 180;
/** Limites da camada de desenho em volta do cavalo (cm, mundo): tudo o que ele desenha tem de caber aqui. */
export const LAYER = { left: -250, right: 190, bottom: -20, top: 250 };
const dir = (deg) => ({ x: Math.cos(deg * DEG), y: Math.sin(deg * DEG) });
const add = (a, b) => ({ x: a.x + b.x, y: a.y + b.y });
const sub = (a, b) => ({ x: a.x - b.x, y: a.y - b.y });
const mul = (a, k) => ({ x: a.x * k, y: a.y * k });
const lerpP = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
const norm = (a) => { const l = Math.hypot(a.x, a.y) || 1; return { x: a.x / l, y: a.y / l }; };
const perp = (a) => ({ x: -a.y, y: a.x });
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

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

const WHITE = '#f4efe6';
const HOOF_LIGHT = '#cdbb96';
const GRAY_COAT = '#d6d4ce';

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

// ---------- cores ----------
const rgbOf = (hex) => { const c = hex.replace('#', ''); return [0, 2, 4].map((i) => parseInt(c.slice(i, i + 2), 16)); };
const hexOf = (r) => '#' + r.map((v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join('');
function shade(hex, amt) {
  return hexOf(rgbOf(hex).map((v) => (amt < 0 ? v * (1 + amt) : v + (255 - v) * amt)));
}
function mixHex(a, b, t) { const A = rgbOf(a), B = rgbOf(b); return hexOf(A.map((v, i) => v + (B[i] - v) * t)); }
function rgba(hex, a) { const [r, g, b] = rgbOf(hex); return `rgba(${r},${g},${b},${a})`; }
/** Luminância relativa aproximada (0 = preto, 1 = branco). */
export function luma(hex) { const [r, g, b] = rgbOf(hex); return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255; }
/** Brilho dos fios: cabelos escuros ganham reflexo mais forte, para não virarem uma mancha chapada. */
export function sheenOf(hex) { return shade(hex, luma(hex) < 0.25 ? 0.3 : 0.18); }

// ---------- fundo (para o contorno) ----------
let backdrop = null;
/** 'dark' ou 'light'. Lido do tema da página; pode ser forçado por draw({ backdrop }). */
export function pageBackdrop() {
  if (backdrop) return backdrop;
  backdrop = 'dark';
  try {
    const v = getComputedStyle(document.documentElement).getPropertyValue('--paper').trim();
    if (/^#[0-9a-f]{6}$/i.test(v)) backdrop = luma(v) > 0.5 ? 'light' : 'dark';
  } catch (e) { /* fora do navegador */ }
  return backdrop;
}
if (typeof document !== 'undefined' && document.addEventListener) {
  document.addEventListener('crina:theme', () => { backdrop = null; });
}
/** Cor do contorno conforme o fundo. */
export function rimFor(bg) { return bg === 'light' ? 'rgba(48,30,16,0.42)' : 'rgba(255,238,212,0.5)'; }

/** Retângulo (coordenadas do mundo) que cobre os pontos, com folga. */
function boxOf(pts, pad) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const p of pts) { x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y); }
  return [x0 - pad, y0 - pad, x1 + pad, y1 + pad];
}
/** Junta o retângulo b ao acumulado a (ou começa um). */
function growBox(a, b) { return a ? [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])] : b; }
function fillBox(c, b) { c.fillRect(b[0], b[1], b[2] - b[0], b[3] - b[1]); }
/** Preenche a interseção de dois retângulos [x0, y0, x1, y1] (quanto menos pixels, mais rápido). */
function fillBoxIn(c, b, lim) {
  const r = [Math.max(b[0], lim[0]), Math.max(b[1], lim[1]), Math.min(b[2], lim[2]), Math.min(b[3], lim[3])];
  if (r[2] > r[0] && r[3] > r[1]) fillBox(c, r);
}

// ---------- geometria ----------

// Curva suave (Catmull-Rom → Bézier). Funciona com contexto 2D ou Path2D.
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
function pathOf(pts, closed = true, t = 0.5) { const p = new Path2D(); smoothPath(p, pts, closed, t); return p; }
function strokeCurve(c, pts, color, width, t = 0.5) {
  c.strokeStyle = color; c.lineWidth = width;
  c.beginPath(); smoothPath(c, pts, false, t); c.stroke();
}

// Tronco em coordenadas do corpo (cm, y para cima). Pontos de referência da anatomia:
// cernelha (22,160), garupa (-50,156), ponta da nádega (-79,127), ponta do ombro (55,118), peito (48,104).
const TORSO = [
  [36, 150], [24, 160.5], [12, 157], [-6, 151.5], [-26, 152.5], [-44, 157.5], [-58, 155], [-69, 150],
  [-77, 142], [-80.5, 133], [-79.5, 124], [-74, 114], [-66, 105], [-50, 100], [-32, 95], [-10, 91],
  [10, 89.5], [27, 90.5], [39, 95], [48, 102], [54.5, 111], [56.5, 120], [53, 132], [45, 144],
];

function headPoints(profile) {
  const convex = profile === 'convexo', concave = profile === 'côncavo';
  return [
    [-3, 4], [6, 7.6], [18, concave ? 9.8 : 8.4], [31, concave ? 4.2 : convex ? 9.6 : 6.8],
    [44, concave ? 4.4 : convex ? 7.2 : 5.2], [52, 3.4], [57.5, -0.4], [59.6, -4.6], [58.2, -8.8],
    [55, -11], [52.6, -13.8], [48.5, -13.2], [44, -11.8], [34, -14.4], [26, -18.6], [19, -23.4],
    [10, -24.2], [3.5, -20.4], [0, -13],
  ];
}

function headTransform(pose, scale) {
  const P = pose.head.poll;
  const X = dir(pose.head.angle), Y = dir(pose.head.angle + 90);
  return (lx, ly) => ({ x: P.x + (X.x * lx + Y.x * ly) * scale, y: P.y + (X.y * lx + Y.y * ly) * scale });
}
const headScale = (m) => m.headSize * 1.08 * (1 + 0.08 * m.build);

/** Ponto na cabeça (coordenadas locais) convertido para o mundo, com a mesma escala do desenho. */
export function headPoint(pose, morph, lx, ly) {
  const m = { ...DEFAULT_MORPH, ...morph };
  return headTransform(pose, headScale(m))(lx, ly);
}

/** Contorno lateral de uma cadeia: espessura própria na frente e atrás de cada ponto (cm). */
function sideOutline(pts, front, back) {
  const F = [], B = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    const n = perp(norm(sub(b, a))); // para membros que descem, aponta para a frente do cavalo
    F.push(add(pts[i], mul(n, front[i])));
    B.push(add(pts[i], mul(n, -back[i])));
  }
  return { F, B };
}

/**
 * Forma de um membro inteiro: massa muscular de cima (espádua/braço ou coxa/perna), canela fina com
 * tendões atrás, boleto saliente, quartela inclinada e casco.
 */
export function legShape(L, build, tw) {
  const wm = 0.9 + 0.45 * build;
  const g = L.groundDir, n = perp(g);
  const C = add(L.fetlock, mul(L.u, 15)); // coroa (frente)
  const Pe = sub(C, mul(g, 2.5));
  const at = (t) => lerpP(L.upper, L.joint, t);
  const cn = (t) => lerpP(L.joint, L.fetlock, t);
  let pts, sv, fw, bw, tail = [];
  if (L.isFront) {
    pts = [L.root, L.upper, at(0.3), at(0.8), L.joint, cn(0.2), cn(0.72), L.fetlock, Pe];
    sv = [3.5, 3, 2.7, 2.2, 2, 1.8, 1.28, 1, 0];
    fw = [12, 8.2, 8, 4.7, 5.2, 3.4, 3.2, 3.8, 3.1];
    bw = [12, 11.5, 6.4, 4.3, 5, 3.9, 3.9, 5.7, 3.6];
  } else {
    pts = [L.root, L.upper, at(0.3), at(0.72), at(0.92), L.joint, cn(0.16), cn(0.7), L.fetlock, Pe];
    sv = [3.5, 3, 2.7, 2.28, 2.08, 2, 1.84, 1.3, 1, 0];
    fw = [12, 10, 6, 4, 4, 5, 3.5, 3.3, 3.9, 3.1];
    bw = [16, 14, 11, 5.2, 7.2, 5.6, 4.3, 4, 5.7, 3.6];
    // traseiro: da ponta do jarrete sobe pela “perna” e pela coxa até a ponta da nádega
    const buttock = tw({ x: -79.5, y: 125 });
    const hockPt = add(at(0.92), mul(perp(norm(sub(L.joint, L.upper))), -7.2 * wm));
    const bulge = (p, q, t, k) => { const m = lerpP(p, q, t); const d = norm(sub(q, p)); return add(m, mul(perp(d), k)); }; // eixo subindo: perp aponta para trás
    // tendão (côncavo logo acima do jarrete), “perna” e coxa (convexas)
    tail = [bulge(hockPt, buttock, 0.12, -1.5 * wm), bulge(hockPt, buttock, 0.36, 3 * wm), bulge(hockPt, buttock, 0.68, 5.5 * wm), buttock, tw({ x: -76, y: 141 }), tw({ x: -60, y: 149 })];
  }
  fw = fw.map((v) => v * wm); bw = bw.map((v) => v * wm);
  const { F, B } = sideOutline(pts, fw, bw);
  // no posterior, o contorno de trás é o da coxa (tail) a partir do jarrete para cima
  const back = L.isFront ? [...B].reverse() : B.slice(4).reverse();
  const outline = [...F, ...back, ...tail];
  const toe = L.hoof;
  const heel = sub(toe, mul(g, 12.5 * wm));
  const hoofPoly = [toe, heel, add(add(heel, mul(n, 4.2)), mul(g, -0.8)), add(sub(C, mul(g, 9 * wm)), mul(n, -2.2)), C];
  // referências para o gradiente de volume (frente clara → trás escura) na altura do braço/coxa
  const shadeA = L.isFront ? F[2] : F[1];
  const shadeB = L.isFront ? B[2] : tail[2];
  return { pts, sv, F, B, outline, C, Pe, toe, heel, hoofPoly, wm, g, n, shadeA, shadeB };
}

// ---------- renderizador ----------

export class HorseRenderer {
  constructor() {
    const mk = () => {
      if (typeof document === 'undefined') return null;
      const cv = document.createElement('canvas');
      return { cv, c: cv.getContext('2d') };
    };
    // comp: membros distantes, cauda e o resultado final; body: corpo e membros próximos
    this.comp = mk(); this.body = mk();
  }

  /**
   * Desenha um cavalo.
   * @param ctx contexto destino
   * @param pose resultado de computePose
   * @param look cores/padrões
   * @param morph proporções
   * @param o { x, y (px do chão), pxPerCm, facing (1|-1), dpr, seed, shadow, backdrop ('dark'|'light'), rim (false desliga),
   *            res (0–1: resolução interna; abaixo de 1 o cavalo sai mais barato e levemente desfocado, bom para o fundo) }
   */
  draw(ctx, pose, look, morph, o) {
    look = { ...DEFAULT_LOOK, ...look, socks: { ...DEFAULT_LOOK.socks, ...(look && look.socks) } };
    morph = { ...DEFAULT_MORPH, ...morph };
    const dpr = o.dpr || 1;
    const res = clamp(o.res || 1, 0.3, 1);
    const s = o.pxPerCm * (morph.height / 158);
    const k = s * dpr * res;
    // área da camada: da cauda longa esticada no galope até a cabeça erguida (LAYER).
    // Só a parte ocupada pelo cavalo é apagada e copiada, então a folga quase não custa.
    const W = Math.max(1, Math.ceil((LAYER.right - LAYER.left) * k)), Hh = Math.max(1, Math.ceil((LAYER.top - LAYER.bottom) * k));
    const ox = -LAYER.left * k, oy = LAYER.top * k;
    const prep = (L) => {
      const c = L.c;
      if (L.cv.width !== W || L.cv.height !== Hh) { L.cv.width = W; L.cv.height = Hh; L.dirty = null; }
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.globalCompositeOperation = 'source-over';
      c.globalAlpha = 1;
      // apaga só o que o quadro anterior sujou
      if (L.dirty) c.clearRect(...L.dirty);
      else c.clearRect(0, 0, W, Hh);
      c.setTransform(k, 0, 0, -k, ox, oy);
      c.lineJoin = 'round';
      c.lineCap = 'round';
      return c;
    };
    const seed = o.seed ?? 7;
    // nível de detalhe: cavalos pequenos na tela pulam sombreamentos e fios que nem apareceriam
    const lod = k < 1.6 ? 0 : 1;
    // rim: contorno de toda a silhueta, juntado enquanto se desenha e traçado no fim por trás de tudo
    const env = { W, Hh, k, lod, look, morph, pose, seed, hs: headScale(morph), hT: headTransform(pose, headScale(morph)), rim: new Path2D(), box: null, ext: null };

    // membros distantes e cauda direto no resultado; corpo e membros próximos numa camada à parte
    const comp = prep(this.comp);
    this._legs(comp, env, ['RH', 'RF'], true);
    this._tail(comp, env);
    const bc = prep(this.body);
    this._body(bc, env);
    this._legs(bc, env, ['LH', 'LF'], false);
    // só a área ocupada pelo cavalo é copiada (cada pixel copiado custa)
    const e = env.ext;
    this.lastExt = e; // área ocupada (cm, mundo) — os testes conferem que cabe na camada
    const sx = clamp(Math.floor(ox + e[0] * k), 0, W), sx2 = clamp(Math.ceil(ox + e[2] * k), 0, W);
    const sy = clamp(Math.floor(oy - e[3] * k), 0, Hh), sy2 = clamp(Math.ceil(oy - e[1] * k), 0, Hh);
    const sw = Math.max(1, sx2 - sx), sh = Math.max(1, sy2 - sy);
    comp.setTransform(1, 0, 0, 1, 0, 0);
    comp.drawImage(this.body.cv, sx, sy, sw, sh, sx, sy, sw, sh);
    const pad = Math.ceil(4 * k);
    this.comp.dirty = this.body.dirty = [sx - pad, sy - pad, sw + 2 * pad, sh + 2 * pad];
    if (o.rim !== false) {
      // contorno vetorial por trás de tudo (destination-over): só a metade de fora aparece.
      // Nada de cópias extras de camada — em canvas sem aceleração cada cópia custa caro.
      const r = Math.max(0.8, Math.min(1.25, s * 0.9)) * dpr * res;
      comp.setTransform(k, 0, 0, -k, ox, oy);
      comp.globalCompositeOperation = 'destination-over';
      comp.strokeStyle = rimFor(o.backdrop || pageBackdrop());
      comp.lineWidth = (2 * r) / k;
      comp.lineJoin = 'round';
      comp.stroke(env.rim);
      comp.globalCompositeOperation = 'source-over';
    }

    ctx.save();
    if (o.shadow !== false) {
      const gx = o.x + (o.facing || 1) * -10 * s;
      const gr = ctx.createRadialGradient(gx, o.y, 0, gx, o.y, 100 * s);
      gr.addColorStop(0, 'rgba(20,12,6,0.30)');
      gr.addColorStop(0.55, 'rgba(20,12,6,0.12)');
      gr.addColorStop(1, 'rgba(20,12,6,0)');
      ctx.fillStyle = gr;
      ctx.beginPath();
      ctx.ellipse(gx, o.y + 1, 100 * s, 8 * s, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.translate(o.x, o.y);
    ctx.scale(o.facing || 1, 1);
    const dx = -ox / (dpr * res), dy = -oy / (dpr * res);
    const q = 1 / (dpr * res);
    ctx.drawImage(this.comp.cv, sx, sy, sw, sh, dx + sx * q, dy + sy * q, sw * q, sh * q);
    ctx.restore();
  }

  // ----- membros -----
  _legs(c, env, ids, far) {
    const { look, morph, pose, seed } = env;
    const tw = pose.toWorld;
    const shapes = ids.map((id) => {
      const L = pose.legs[id];
      const G = legShape(L, morph.build, tw);
      G.path = pathOf(G.outline, true, 0.42);
      G.L = L; G.id = id;
      smoothPath(env.rim, G.outline, true, 0.42);
      return G;
    });
    env.box = boxOf(shapes.flatMap((G) => G.outline.concat(G.hoofPoly)), 4);
    env.ext = growBox(env.ext, boxOf(shapes.flatMap((G) => G.outline.concat(G.hoofPoly)), 14));
    // forma lisa + pontos pretos + calçados
    for (const G of shapes) {
      c.fillStyle = look.body;
      c.fill(G.path);
      if (look.pointsLevel && look.legs !== look.body) this._overlay(c, G, look.pointsLevel, look.legs);
      if (look.socks[G.id]) this._overlay(c, G, look.socks[G.id], WHITE);
    }
    // padrões e luz só dentro dos membros: na camada distante eles são tudo o que há (source-atop);
    // na próxima, o corpo já está pintado, então recorta pelo contorno dos dois membros
    if (look.tobiano || look.roan || look.lp || look.gray > 0) {
      c.save();
      if (far) c.globalCompositeOperation = 'source-atop';
      else {
        const both = new Path2D();
        for (const G of shapes) smoothPath(both, G.outline, true, 0.42);
        c.clip(both);
      }
      this._patterns(c, env, false);
      c.restore();
    }
    if (!far) for (const G of shapes) this._legShade(c, G, env);
    c.globalCompositeOperation = 'source-over';
    for (const G of shapes) {
      const white = look.socks[G.id] || look.tobiano;
      this._hoof(c, G, white ? HOOF_LIGHT : look.hoof);
      const fc = white ? WHITE : look.pointsLevel >= 1.5 && look.legs !== look.body ? look.legs : look.body;
      const plume = this._feather(c, G, this._grayed(fc, env), morph.feather, mulberry32(seed + G.id.charCodeAt(1) * 13));
      if (plume) smoothPath(env.rim, plume, true, 0.5);
    }
    if (far) {
      c.save();
      c.globalCompositeOperation = 'source-atop';
      c.fillStyle = 'rgba(12,7,3,0.30)';
      fillBox(c, boxOf(shapes.flatMap((G) => G.outline.concat(G.hoofPoly)), 30));
      c.restore();
    }
  }

  /** Meia/calçado ou pontos pretos: tudo abaixo de um corte ao longo do membro. level 0–4. */
  /**
   * Meia/calçado ou pontos pretos: a parte do contorno do membro abaixo de um corte. level 0–4.
   * Polígono direto (sem clip, que custa caro em canvas sem aceleração).
   */
  _overlay(c, G, level, color) {
    const { F, B, sv } = G;
    const sOf = (lv) => (lv <= 1 ? 0.75 * lv : lv <= 2 ? 0.75 + 0.75 * (lv - 1) : lv <= 3 ? 1.5 + 0.52 * (lv - 2) : 2.02 + 0.58 * (lv - 3));
    const cut = clamp(sOf(level), 0.15, 2.6);
    let i = 0;
    while (i < sv.length - 1 && sv[i + 1] >= cut) i++;
    const t = (sv[i] - cut) / (sv[i] - sv[i + 1] || 1);
    const front = [lerpP(F[i], F[i + 1], t), ...F.slice(i + 1)];
    const back = [...B.slice(i + 1)].reverse();
    back.push(lerpP(B[i], B[i + 1], t));
    c.fillStyle = color;
    c.beginPath(); smoothPath(c, [...front, ...back], true, 0.42); c.fill();
  }


  /** Volume do membro: gradiente da frente (luz) para trás (sombra), preenchido no próprio contorno. */
  _legShade(c, G, env) {
    const g = c.createLinearGradient(G.shadeA.x, G.shadeA.y, G.shadeB.x, G.shadeB.y);
    g.addColorStop(0, 'rgba(255,244,226,0.13)');
    g.addColorStop(0.35, 'rgba(255,244,226,0)');
    g.addColorStop(0.7, 'rgba(14,8,4,0.08)');
    g.addColorStop(1, 'rgba(14,8,4,0.26)');
    c.fillStyle = g;
    // só a parte do membro fora do tronco: dentro dele o volume já vem do corpo (senão fica emenda)
    c.save();
    c.clip(G.path);
    const out = new Path2D();
    out.rect(-200, -10, 400, 260);
    out.addPath(env.torsoPath);
    c.fill(out, 'evenodd');
    c.restore();
  }


  _hoof(c, G, color) {
    const { hoofPoly, C, toe, heel, g, n } = G;
    c.fillStyle = color;
    c.beginPath();
    hoofPoly.forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)));
    c.closePath();
    c.fill();
    // faixa coronária, brilho na pinça e borda de apoio escura (linhas já ficam dentro do casco)
    c.strokeStyle = 'rgba(0,0,0,0.28)'; c.lineWidth = 1.4;
    c.beginPath(); c.moveTo(C.x, C.y); c.lineTo(hoofPoly[3].x, hoofPoly[3].y); c.stroke();
    c.strokeStyle = 'rgba(255,250,240,0.22)'; c.lineWidth = 1.6;
    const w1 = add(lerpP(C, toe, 0.15), mul(g, -1.4)), w2 = add(lerpP(C, toe, 0.85), mul(g, -1.4));
    c.beginPath(); c.moveTo(w1.x, w1.y); c.lineTo(w2.x, w2.y); c.stroke();
    c.strokeStyle = 'rgba(0,0,0,0.3)'; c.lineWidth = 1.6;
    const b1 = add(toe, mul(n, 0.4)), b2 = add(heel, mul(n, 0.4));
    c.beginPath(); c.moveTo(b1.x, b1.y); c.lineTo(b2.x, b2.y); c.stroke();
  }

  _feather(c, G, color, amount, rnd) {
    if (amount <= 0) return null;
    const { L, wm, toe, heel, g, n, C } = G;
    const top = lerpP(L.joint, L.fetlock, 0.42);
    const bk = perp(norm(sub(L.fetlock, L.joint)));
    const lowY = (p) => ({ x: p.x, y: Math.max(0.6, p.y) });
    // pelos saem de trás da canela e do boleto, abrem para trás e caem sobre o casco até o chão
    const plume = [
      add(top, mul(bk, -3.2 * wm)),
      add(lerpP(top, L.fetlock, 0.6), mul(bk, -(4.5 + 3 * amount) * wm)),
      add(L.fetlock, mul(bk, -(6 + 6 * amount) * wm)),
      lowY(add(sub(heel, mul(g, 3 + 6 * amount)), mul(n, 0.5))),
      lowY(add(lerpP(heel, toe, 0.45), mul(n, 0.4))),
      add(lerpP(C, toe, 0.5), mul(g, 1.2 * amount)),
      add(C, mul(g, 1.5)),
      add(L.fetlock, mul(bk, 3.6 * wm)),
      add(top, mul(bk, 3 * wm)),
    ];
    c.fillStyle = color;
    const plumePath = pathOf(plume, true, 0.5);
    c.fill(plumePath);
    c.save();
    c.clip(plumePath);
    const inner = new Path2D();
    for (let i = 0; i < 26; i++) {
      const t = rnd();
      const st = add(lerpP(top, L.fetlock, t), mul(bk, (rnd() - 0.6) * 6 * wm));
      const end = lowY(lerpP(add(heel, mul(g, -6 * amount * rnd())), toe, rnd() * 0.7));
      inner.moveTo(st.x, st.y); inner.quadraticCurveTo(st.x - 3 * amount, (st.y + end.y) / 2, end.x, end.y);
    }
    c.strokeStyle = rgba(shade(color, -0.3), 0.3); c.lineWidth = 0.8;
    c.stroke(inner);
    c.restore();
    const hi = sheenOf(color), lo = shade(color, -0.28);
    // franja: fios longos que escapam do contorno, caindo para trás e para o chão
    const m = Math.round(22 + 26 * amount);
    const fr = [new Path2D(), new Path2D(), new Path2D()];
    for (let i = 0; i < m; i++) {
      const t = rnd();
      const st = add(lerpP(top, L.fetlock, t), mul(bk, -(1 + rnd() * 2.5) * wm));
      const reach = (4 + 9 * amount) * (0.5 + t * 0.7) * (0.7 + 0.5 * rnd());
      const end = lowY(add(st, { x: -reach * (0.35 + rnd() * 0.4), y: -reach * 1.25 }));
      const ctl = add(lerpP(st, end, 0.5), { x: -reach * 0.25, y: 0 });
      const path = fr[i % 4 === 0 ? 0 : i % 4 === 1 ? 1 : 2];
      path.moveTo(st.x, st.y); path.quadraticCurveTo(ctl.x, ctl.y, end.x, end.y);
    }
    c.lineWidth = 1;
    [rgba(lo, 0.55), rgba(color, 0.6), rgba(hi, 0.6)].forEach((col, i) => { c.strokeStyle = col; c.stroke(fr[i]); });
    // sombra entre a franja e o casco
    c.strokeStyle = rgba(lo, 0.35); c.lineWidth = 1.2;
    const s0 = lowY(lerpP(heel, toe, 0.2)), s1 = lowY(lerpP(heel, toe, 0.8));
    c.beginPath(); c.moveTo(s0.x, s0.y + 0.8); c.lineTo(s1.x, s1.y + 0.8); c.stroke();
    return plume;
  }

  // ----- corpo, pescoço e cabeça -----
  _body(c, env) {
    const { look, morph, pose, hT, hs } = env;
    const tw = pose.toWorld;
    const build = morph.build;
    const B = (x, y) => tw({ x, y: y < 100 ? y - build * 5 : y });
    const torso = TORSO.map(([x, y]) => B(x, y));

    // orelha distante (atrás de tudo)
    c.fillStyle = shade(look.body, -0.28);
    const earFar = [hT(-1, 4), hT(5.5, 5), hT(-4, 20)];
    c.beginPath(); smoothPath(c, earFar, true, 0.45); c.fill();
    smoothPath(env.rim, earFar, true, 0.45);
    smoothPath(env.rim, torso, true, 0.55);

    c.fillStyle = look.body;
    const torsoPath = pathOf(torso, true, 0.55);
    c.fill(torsoPath);
    env.torsoPath = torsoPath;

    // pescoço
    const arch = morph.neckArch;
    const W0 = B(16, 159 + build);
    const Pt = hT(-2.5, 5);
    const Th = hT(2, -17);
    const Nb = B(53, 127 - build * 3); // acima da ponta do ombro, que fica marcada logo abaixo
    const crestN = perp(norm(sub(Pt, W0)));
    const Cc = add(lerpP(W0, Pt, 0.5), mul(crestN, 9 + arch * 10 + build * 5));
    const frontN = perp(norm(sub(Nb, Th)));
    const Cf = add(lerpP(Th, Nb, 0.5), mul(frontN, -(2 + build * 5)));
    const neck = new Path2D();
    neck.moveTo(W0.x, W0.y);
    neck.quadraticCurveTo(Cc.x, Cc.y, Pt.x, Pt.y);
    neck.lineTo(Th.x, Th.y);
    neck.quadraticCurveTo(Cf.x, Cf.y, Nb.x, Nb.y);
    const inner = B(20, 128);
    neck.lineTo(inner.x, inner.y);
    neck.closePath();
    c.fill(neck);
    const rim = env.rim;
    rim.moveTo(W0.x, W0.y); rim.quadraticCurveTo(Cc.x, Cc.y, Pt.x, Pt.y); rim.lineTo(Th.x, Th.y);
    rim.quadraticCurveTo(Cf.x, Cf.y, Nb.x, Nb.y); rim.lineTo(inner.x, inner.y); rim.closePath();

    // cabeça
    const hp = headPoints(morph.profile).map(([x, y]) => hT(x, y));
    const headPath = pathOf(hp, true, 0.5);
    c.fill(headPath);
    smoothPath(env.rim, hp, true, 0.5);
    env.box = boxOf(torso.concat(hp, [W0, Cc, hT(-9, 22)]), 6);
    env.ext = growBox(env.ext, boxOf(torso.concat(hp, [W0, Cc, hT(-9, 22)]), 22)); // folga para crina e topete
    if (look.muzzle) {
      c.save();
      c.clip(headPath);
      const m = hT(54, -6);
      const gr = c.createRadialGradient(m.x, m.y, 1, m.x, m.y, 14 * hs);
      gr.addColorStop(0, look.muzzle); gr.addColorStop(1, look.muzzle + '00');
      c.fillStyle = gr;
      c.fillRect(m.x - 20, m.y - 20, 40, 40);
      c.restore();
    }
    this._face(c, headPath, hT, look.face);

    // listra dorsal (dun)
    if (look.dorsal) strokeCurve(c, [B(18, 158.5), B(-6, 150.8), B(-30, 152.4), B(-50, 156), B(-66, 152.5)], look.dorsal, 2.4);

    // padrões, luz geral e sombreamento do volume
    c.globalCompositeOperation = 'source-atop';
    this._patterns(c, env, true);
    this._bodyShade(c, env, { B, W0, Cc, Pt, Th, Nb });
    c.globalCompositeOperation = 'source-over';
    c.globalCompositeOperation = 'source-over';

    // crina, topete e detalhes do rosto por cima (a cauda tem camada própria, atrás do corpo)
    this._mane(c, env, W0, Cc, Pt);
    this._details(c, env);
  }

  /**
   * Volume do corpo, aplicado por cima da silhueta já pintada (source-atop) de uma vez só:
   * um gradiente vertical para tudo e manchas elípticas que somem suavemente.
   * Nada de pintar parte por parte — onde pescoço e tronco se sobrepõem isso deixava emendas duras.
   */
  _bodyShade(c, env, { B, W0, Cc, Pt, Th, Nb }) {
    const { hT, pose, hs } = env;
    const tw = pose.toWorld;
    const dark = (a) => `rgba(14,8,4,${a})`;
    const lite = (a) => `rgba(255,244,226,${a})`;
    // mancha elíptica: centro, ângulo (graus, no mundo), raios e cor no centro → transparente na borda
    const blob = (p, ang, rx, ry, col, mid = 0.55) => {
      c.save();
      c.translate(p.x, p.y);
      c.rotate(ang * DEG);
      c.scale(rx, ry);
      const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
      g.addColorStop(0, col);
      g.addColorStop(mid, col.replace(/[\d.]+\)$/, (m) => `${parseFloat(m) * 0.45})`));
      g.addColorStop(1, col.replace(/[\d.]+\)$/, '0)'));
      c.fillStyle = g;
      c.beginPath(); c.arc(0, 0, 1, 0, Math.PI * 2); c.fill();
      c.restore();
    };
    const angOf = (a, b) => Math.atan2(b.y - a.y, b.x - a.x) / DEG;
    // luz de cima, sombra embaixo — o mesmo gradiente para tronco, pescoço e cabeça
    const top = B(0, 162), bot = B(0, 86);
    const g = c.createLinearGradient(top.x, top.y, bot.x, bot.y);
    g.addColorStop(0, lite(0.16)); g.addColorStop(0.28, lite(0.03)); g.addColorStop(0.6, dark(0.05));
    g.addColorStop(0.85, dark(0.16)); g.addColorStop(1, dark(0.3));
    c.fillStyle = g;
    fillBox(c, env.box);
    // brilhos alongados sobre espádua, costado e garupa
    if (env.lod) for (const [x, y, r] of [[36, 128, 24], [-54, 138, 28], [-8, 140, 30]]) blob(tw({ x, y }), 0, r * 1.35, r * 0.8, lite(0.1));
    // pescoço: garganta escura, crista clara (manchas ao longo do pescoço, que somem antes do tronco)
    const nA = angOf(Th, Nb);
    const throat = lerpP(lerpP(Th, Nb, 0.45), lerpP(W0, Cc, 0.5), 0.12);
    blob(throat, nA, Math.hypot(Nb.x - Th.x, Nb.y - Th.y) * 0.55, 7, dark(0.2));
    const crest = lerpP(lerpP(Pt, W0, 0.5), Cc, 0.45);
    blob(crest, angOf(Pt, W0), Math.hypot(W0.x - Pt.x, W0.y - Pt.y) * 0.5, 6, lite(0.12));
    // cabeça: chanfro claro, mandíbula e focinho mais escuros
    const hA = angOf(hT(0, 0), hT(10, 0));
    blob(hT(30, 2), hA, 18 * hs, 4.5 * hs, lite(0.12));
    blob(hT(14, -14), hA, 13 * hs, 8 * hs, dark(0.16));
    blob(hT(55, -6), hA, 9 * hs, 8 * hs, dark(0.16));
    if (!env.lod) return;
    // espádua: borda de trás da escápula, bem discreta
    strokeCurve(c, [B(12, 150), B(18, 132), B(24, 112), B(27, 99)], dark(0.06), 4);
    const jowl = [];
    for (let i = 0; i <= 10; i++) { const a = (100 + i * 19) * DEG; jowl.push(hT(13 + Math.cos(a) * 10.5, -10.5 + Math.sin(a) * 10.5)); }
    strokeCurve(c, jowl, dark(0.08), 2.2);
    strokeCurve(c, [hT(21, -3.5), hT(30, -4.5), hT(38, -4)], lite(0.08), 2.4);
    strokeCurve(c, [hT(12, 4.5), hT(17, 5.6), hT(22, 4.4)], dark(0.18), 1.2);
  }





  _face(c, headPath, hT, face) {
    if (!face || face === 'none') return;
    c.save();
    c.clip(headPath);
    c.fillStyle = WHITE;
    c.beginPath();
    if (face === 'estrela') {
      smoothPath(c, [hT(16.5, 7.6), hT(21, 9.4), hT(25.5, 7.6), hT(21, 5.2)], true, 0.6);
    } else if (face === 'filete') {
      smoothPath(c, [hT(17, 8.4), hT(22, 9.2), hT(46, 5.6), hT(51, 3.2), hT(47, 2.6), hT(22, 6.4)], true, 0.5);
    } else if (face === 'malacara') {
      smoothPath(c, [hT(12, 9.5), hT(24, 12), hT(48, 8), hT(62, 0), hT(60, -8), hT(52, -2), hT(36, 1.4), hT(20, 3.4)], true, 0.5);
    } else if (face === 'cara-aberta') {
      smoothPath(c, [hT(6, 12), hT(26, 14), hT(52, 9), hT(64, 0), hT(60, -14), hT(46, -9), hT(30, -6), hT(19, -2), hT(8, 2)], true, 0.5);
    }
    c.fill();
    c.restore();
  }

  /** Olho, narina, boca e interior da orelha — depois dos padrões, para nunca sumirem. */
  _details(c, env) {
    const { pose, hT, hs } = env;
    const ang = pose.head.angle * DEG;
    const eye = hT(17, 1.6);
    // pálpebra e globo ocular
    c.fillStyle = '#0d0806';
    c.beginPath(); c.ellipse(eye.x, eye.y, 3.4 * hs, 2.4 * hs, ang + 0.25, 0, Math.PI * 2); c.fill();
    c.fillStyle = env.look.eye;
    c.beginPath(); c.ellipse(eye.x, eye.y, 2.5 * hs, 1.75 * hs, ang + 0.25, 0, Math.PI * 2); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.8)';
    const gl = hT(17.6, 2.3);
    c.beginPath(); c.arc(gl.x, gl.y, 0.6 * hs, 0, Math.PI * 2); c.fill();
    strokeCurve(c, [hT(13.6, 2.6), hT(17, 4.3), hT(20.6, 2.4)], 'rgba(10,6,4,0.45)', 0.9);
    // narina (vírgula) e comissura da boca
    c.fillStyle = 'rgba(8,4,2,0.55)';
    c.beginPath(); smoothPath(c, [hT(50.5, 0.6), hT(54.4, -1.4), hT(54.6, -5), hT(52.6, -5.2), hT(52.6, -2), hT(50.2, -0.6)], true, 0.55); c.fill();
    strokeCurve(c, [hT(58.2, -9.6), hT(55.6, -10.2), hT(53.4, -9.8)], 'rgba(8,4,2,0.35)', 0.8);
    // orelha próxima, na frente do topete (cabeça de rosilho e de tordilho segue a cor)
    c.fillStyle = this._grayed(env.look.body, env);
    const earNear = [hT(-4, 3), hT(4.2, 4.6), hT(-8.5, 20.5)];
    c.beginPath(); smoothPath(c, earNear, true, 0.45); c.fill();
    smoothPath(env.rim, earNear, true, 0.45);
    c.fillStyle = 'rgba(0,0,0,0.26)';
    c.beginPath(); smoothPath(c, [hT(-3, 4.6), hT(2.6, 5.4), hT(-7.2, 17.5)], true, 0.45); c.fill();
  }

  _grayed(color, env, f = 1) {
    const g = env.look.gray;
    return g > 0 ? mixHex(color, GRAY_COAT, Math.min(0.94, g * 0.95) * f) : color;
  }

  _tail(c, env) {
    const { pose, look, morph, seed } = env;
    const tw = pose.toWorld;
    const rnd = mulberry32(seed * 3 + 1);
    const color = this._grayed(look.tail, env, 0.85);
    const root = tw({ x: -69, y: 151 });
    const lift = pose.tail.lift, sway = pose.tail.sway;
    const dockAng = -122 - lift * 1.6 + sway * 0.5 + pose.body.pitch / DEG;
    const dockEnd = add(root, mul(dir(dockAng), 21));
    const hairAng = -100 - lift * 2.0 + sway;
    const Lh = 48 + morph.tailLen * 72;
    const P2 = add(dockEnd, mul(dir((dockAng + hairAng) / 2), Lh * 0.32));
    const P3 = add(dockEnd, mul(dir(hairAng + sway * 0.4), Lh));
    // eixo da cauda: Bézier cúbica raiz → fim do sabugo → controle → ponta
    const cub = (t) => {
      const u = 1 - t;
      return {
        x: u * u * u * root.x + 3 * u * u * t * dockEnd.x + 3 * u * t * t * P2.x + t * t * t * P3.x,
        y: u * u * u * root.y + 3 * u * u * t * dockEnd.y + 3 * u * t * t * P2.y + t * t * t * P3.y,
      };
    };
    // em movimento os fios ondulam um pouco (mais quando a cauda vai erguida)
    const wave = Math.min(1, (lift + Math.abs(sway)) / 12) * 2.6;
    const bez = (t) => {
      const p = cub(t);
      const tg = norm(sub(cub(Math.min(1, t + 0.01)), cub(Math.max(0, t - 0.01))));
      const w = wave * t * Math.sin(t * Math.PI * 2.2 - pose.phase * Math.PI * 4);
      return { x: p.x - tg.y * w, y: Math.max(1.2, p.y + tg.x * w) };
    };
    const N = 14;
    const axis = Array.from({ length: N + 1 }, (_, i) => bez(i / N));
    const width = (t) => (4.5 + 12 * Math.min(1, t * 2.2)) * (1 - 0.72 * t ** 2.4) * (0.9 + 0.25 * morph.tailLen);
    const L = [], R = [];
    axis.forEach((p, i) => {
      const t = i / N;
      const tg = norm(sub(axis[Math.min(N, i + 1)], axis[Math.max(0, i - 1)]));
      const nn = perp(tg);
      const w = width(t) * (i === N ? 0.4 : 1);
      L.push(add(p, mul(nn, w))); R.push(add(p, mul(nn, -w * 0.9)));
    });
    // ponta com mechas: alguns dentes irregulares
    const tip = [add(lerpP(L[N], R[N], 0.45), mul(norm(sub(axis[N], axis[N - 1])), 6 + rnd() * 3))];
    c.fillStyle = color;
    const outline = [...L, ...tip, ...R.reverse()];
    env.ext = growBox(env.ext, boxOf(outline, 6));
    c.beginPath(); smoothPath(c, outline, true, 0.45); c.fill();
    smoothPath(env.rim, outline, true, 0.45);
    // fios: reflexo claro e mechas escuras para dar leitura à cauda
    const hi = sheenOf(color), lo = shade(color, -0.35);
    // eixo pré-amostrado (posição, normal, largura) para os fios não recalcularem a curva
    const S = 40;
    const samp = Array.from({ length: S + 1 }, (_, i) => {
      const t = i / S, p = bez(t);
      const tg = norm(sub(bez(Math.min(1, t + 0.02)), bez(Math.max(0, t - 0.02))));
      return { p, n: perp(tg), w: width(t) };
    });
    // três grupos de fios, cada um num único traço (bem mais barato que um traço por fio)
    const groups = [[rgba(lo, 0.5), 1], [rgba(hi, 0.28), 0.7], [rgba(hi, 0.42), 1.3]].map(([col, w]) => ({ col, w, path: new Path2D() }));
    const strands = env.lod ? 52 : 22;
    for (let i = 0; i < strands; i++) {
      const off = (rnd() - 0.5) * 1.5;
      const i0 = Math.round((0.05 + rnd() * 0.3) * S);
      const i1 = Math.min(S, i0 + Math.round((0.45 + rnd() * 0.55) * S));
      const pts = [];
      for (let j = i0; j <= i1; j += 4) { const a = samp[j]; pts.push(add(a.p, mul(a.n, off * a.w))); }
      if (pts.length > 1) smoothPath(groups[i % 3].path, pts, false, 0.5);
    }
    for (const g of groups) { c.strokeStyle = g.col; c.lineWidth = g.w; c.stroke(g.path); }
    // sabugo: base mais grossa e coberta de pelo do corpo
    c.fillStyle = this._grayed(look.tail, env, 0.85);
    c.beginPath(); c.arc(root.x, root.y - 1.5, 4.2, 0, Math.PI * 2); c.fill();
  }

  _mane(c, env, W0, Cc, Pt) {
    const { pose, look, morph, seed, hT } = env;
    const rnd = mulberry32(seed * 5 + 2);
    const color = this._grayed(look.mane, env, 0.85);
    const hi = sheenOf(color), lo = shade(color, -0.35);
    const q = (t) => ({
      x: (1 - t) * (1 - t) * Pt.x + 2 * (1 - t) * t * Cc.x + t * t * W0.x,
      y: (1 - t) * (1 - t) * Pt.y + 2 * (1 - t) * t * Cc.y + t * t * W0.y,
    });
    const dnAt = (t) => perp(norm(sub(q(Math.min(1, t + 0.02)), q(Math.max(0, t - 0.02))))); // da crista para o pescoço
    const flow = Math.sin(pose.phase * Math.PI * 2);
    const len = 3 + morph.maneLen * 30;
    c.fillStyle = color;
    if (morph.maneLen < 0.09) {
      // crina em pé (Przewalski) ou tosada (Fjord): escovinha
      const top = [], base = [];
      for (let i = 0; i <= 16; i++) {
        const t = i / 16, p = q(t), dn = dnAt(t);
        const hgt = (2.5 + morph.maneLen * 40) * (0.55 + 0.45 * Math.sin(Math.PI * Math.min(1, t * 1.15)));
        top.push(add(p, mul(dn, -hgt)));
        base.push(add(p, mul(dn, 2.2)));
      }
      const brush = [...top, ...base.reverse()];
      c.beginPath(); smoothPath(c, brush, true, 0.5); c.fill();
      smoothPath(env.rim, brush, true, 0.5);
      const ph = new Path2D(), pl = new Path2D();
      for (let i = 0; i < 40; i++) {
        const t = rnd(), p = q(t), dn = dnAt(t);
        const e = add(p, mul(dn, -(2 + morph.maneLen * 36) * (0.6 + 0.4 * rnd())));
        const a = add(p, mul(dn, 1.5));
        const path = i % 3 ? ph : pl;
        path.moveTo(a.x, a.y); path.lineTo(e.x, e.y);
      }
      c.lineWidth = 0.6;
      c.strokeStyle = rgba(hi, 0.45); c.stroke(ph);
      c.strokeStyle = rgba(lo, 0.45); c.stroke(pl);
    } else {
      // crina caída: mechas afiladas que se sobrepõem, cada uma num tom levemente diferente
      const band = [];
      for (let i = 0; i <= 18; i++) { const t = i / 18; band.push(add(q(t), mul(dnAt(t), -1.6))); }
      for (let i = 18; i >= 0; i--) { const t = i / 18; band.push(add(q(t), mul(dnAt(t), 3.5))); }
      c.beginPath(); smoothPath(c, band, true, 0.5); c.fill();
      smoothPath(env.rim, band, true, 0.5);
      const n = Math.round((env.lod ? 15 : 9) + morph.maneLen * 10);
      const dt = 1 / n;
      const sheen = new Path2D();
      for (let j = n - 1; j >= 0; j--) {
        const t = (j + 0.2 + rnd() * 0.6) / n;
        const p = q(t), dn = dnAt(t);
        const l = len * (0.62 + 0.5 * rnd()) * (0.7 + 0.4 * Math.sin(Math.PI * Math.min(1, t * 1.1)));
        const sw = (rnd() - 0.5) * 2.2 + flow * 1.4;
        const tip = add(add(p, mul(dn, l)), { x: -l * 0.24 + sw, y: -l * 0.1 });
        const a = add(q(clamp(t - dt * 0.9, 0, 1)), mul(dn, -1));
        const b = add(q(clamp(t + dt * 0.9, 0, 1)), mul(dn, -1));
        const mid = add(add(p, mul(dn, l * 0.5)), { x: -l * 0.08 + sw * 0.4, y: 0 });
        const side = mul(sub(b, a), 0.5); // mechas largas, que se sobrepõem
        c.fillStyle = shade(color, (rnd() - 0.5) * (luma(color) < 0.25 ? 0.22 : 0.14));
        c.beginPath(); smoothPath(c, [a, sub(mid, side), sub(tip, mul(side, 0.3)), add(tip, mul(side, 0.3)), add(mid, side), b], true, 0.5); c.fill();
        smoothPath(sheen, [add(p, mul(dn, 1)), add(mid, mul(side, 0.3)), lerpP(mid, tip, 0.7)], false, 0.5);
      }
      c.strokeStyle = rgba(hi, 0.26); c.lineWidth = 0.7;
      if (env.lod) c.stroke(sheen);
    }
    // topete
    const fl = 6 + morph.maneLen * 14;
    const lock = [hT(-2.5, 6.5), hT(4, 8.8), hT(6 + fl, 8.2), hT(4 + fl * 0.8, 6.2), hT(3, 4.6)];
    c.fillStyle = color;
    c.beginPath(); smoothPath(c, lock, true, 0.5); c.fill();
    smoothPath(env.rim, lock, true, 0.5);
    const fh = new Path2D(), flo = new Path2D();
    for (let i = 0; i < 9; i++) {
      const st = hT(-1 + rnd() * 3, 5.5 + rnd() * 2.5);
      const en = hT(6 + rnd() * fl, 6.5 + rnd() * 2.5);
      smoothPath(i % 3 ? fh : flo, [st, hT(4, 9.5), en], false, 0.5);
    }
    c.lineWidth = 0.9;
    c.strokeStyle = rgba(hi, 0.4); c.stroke(fh);
    c.strokeStyle = rgba(lo, 0.4); c.stroke(flo);
  }

  /** Padrões brancos e manchas, por cima do que já está pintado na camada (source-atop). */
  _patterns(c, env, body) {
    const { pose, look, seed, hT } = env;
    const tw = pose.toWorld;
    const blob = (pts, color) => {
      c.fillStyle = color;
      c.beginPath();
      smoothPath(c, pts.map(([x, y]) => tw({ x, y })), true, 0.6);
      c.fill();
    };

    if (look.tobiano) {
      blob([[-4, 172], [-30, 174], [-58, 170], [-64, 140], [-52, 112], [-30, 86], [-4, 82], [12, 100], [8, 128], [10, 162]], WHITE);
      blob([[30, 100], [44, 96], [56, 112], [52, 124], [38, 118]], WHITE);
      c.fillStyle = WHITE;
      fillBoxIn(c, [-140, -5, 120, 47], env.box); // membros brancos abaixo dos joelhos/jarretes
    }
    if (look.frame && body) {
      // overo frame: manchas horizontais de borda recortada, no meio do corpo e do pescoço
      const rnd = mulberry32(seed + 99);
      const jag = (cx, cy, rx, ry, n) => {
        const pts = [];
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2;
          const r = 0.62 + 0.5 * rnd();
          pts.push([cx + Math.cos(a) * rx * r, cy + Math.sin(a) * ry * r]);
        }
        return pts;
      };
      blob(jag(-14, 121, 30, 15, 15), WHITE);
      const nm = lerpP(pose.neck.root, pose.neck.poll, 0.42);
      c.fillStyle = WHITE;
      c.beginPath();
      const pts = [];
      for (let i = 0; i < 11; i++) {
        const a = (i / 11) * Math.PI * 2, r = 0.6 + 0.5 * rnd();
        pts.push({ x: nm.x + 2 + Math.cos(a) * 12 * r, y: nm.y - 6 + Math.sin(a) * 8 * r });
      }
      smoothPath(c, pts, true, 0.55);
      c.fill();
    }
    if (look.roan) {
      const rnd = mulberry32(seed + 7);
      c.fillStyle = 'rgba(245,240,232,0.55)';
      for (let i = 0; i < 900; i++) {
        const p = tw({ x: -76 + rnd() * 128, y: 86 + rnd() * 74 });
        const a = 0.9 + rnd() * 0.8, b = 0.9 + rnd() * 0.8;
        c.fillRect(p.x, p.y, a, b);
      }
      for (let i = 0; i < 160; i++) {
        const p0 = lerpP(pose.neck.root, pose.neck.poll, rnd() * 0.7);
        c.fillRect(p0.x - 10 + rnd() * 20, p0.y - 10 + rnd() * 20, 0.9 + rnd() * 0.7, 0.9 + rnd() * 0.7);
      }
    }
    if (look.lp) {
      const rnd = mulberry32(seed + 31);
      const spot = (p, r) => {
        // manchas de contorno irregular, levemente ovais
        const rot = rnd() * Math.PI, sq = 0.7 + 0.3 * rnd();
        const pts = [];
        for (let i = 0; i < 7; i++) {
          const a = (i / 7) * Math.PI * 2, rr = r * (0.82 + 0.36 * rnd());
          const x = Math.cos(a) * rr, y = Math.sin(a) * rr * sq;
          pts.push({ x: p.x + x * Math.cos(rot) - y * Math.sin(rot), y: p.y + x * Math.sin(rot) + y * Math.cos(rot) });
        }
        c.fillStyle = look.spot;
        c.beginPath(); smoothPath(c, pts, true, 0.6); c.fill();
      };
      const spots = (n, [x0, x1], [y0, y1], rMin, rMax) => {
        for (let i = 0; i < n; i++) {
          const p = tw({ x: x0 + rnd() * (x1 - x0), y: y0 + rnd() * (y1 - y0) });
          spot(p, rMin + (rMax - rMin) * rnd() ** 1.6);
        }
      };
      if (look.lp === 'leopard' || look.lp === 'fewspot') {
        c.fillStyle = WHITE;
        fillBoxIn(c, [-140, 40, 160, 240], env.box);
        if (look.lp === 'leopard') {
          spots(80, [-80, 58], [44, 160], 1.4, 4.4);
          const rr = mulberry32(seed + 3);
          for (let i = 0; i < 24; i++) {
            const p = lerpP(pose.neck.root, pose.neck.poll, rr() * 0.85);
            spot({ x: p.x - 8 + rr() * 16, y: p.y - 8 + rr() * 16 }, 1.4 + rr() * 2.2);
          }
          // cabeça mosqueada perto do focinho e dos olhos (pele escura aparecendo)
          for (let i = 0; i < 6; i++) spot(hT(44 + rr() * 12, -10 + rr() * 12), 0.8 + rr() * 1.2);
        } else {
          spots(9, [-70, 50], [60, 150], 1, 2.2);
        }
      } else {
        blob([[-14, 160], [-40, 162], [-66, 158], [-80, 134], [-74, 108], [-54, 102], [-34, 116], [-16, 136]], WHITE);
        if (look.lp === 'blanket') spots(26, [-72, -20], [112, 156], 1.4, 3.4);
      }
    }
    if (look.gray > 0) {
      const g = look.gray;
      c.fillStyle = `rgba(214,212,206,${Math.min(0.94, g * 0.95)})`;
      fillBox(c, env.box);
      if (g > 0.3 && g < 0.85) {
        // tordilho rodado: anéis claros com borda escura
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
