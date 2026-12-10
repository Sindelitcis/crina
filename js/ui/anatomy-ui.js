// Anatomia: exterior com esqueleto e pontos, visão, digestão e dentes.
import { HorseRenderer, headPoint, DEFAULT_MORPH } from '../engine/horse.js';
import { computePose } from '../engine/rig.js';
import { lookFor, defaultGenotype } from '../genetics/genetics.js';
import { POINTS, GUT, TEETH } from '../data/anatomy.js';
import { setupCanvas, cssVar } from './canvas.js';
import { $, $$, h, fmt, segmented } from './dom.js';

const lerp = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });

export function anchorWorld(pose, morph, a) {
  if (a.kind === 'body') return pose.toWorld({ x: a.x, y: a.y });
  if (a.kind === 'head') return headPoint(pose, morph, a.x, a.y);
  if (a.kind === 'neck') { const p = lerp(pose.neck.root, pose.neck.poll, a.t); return { x: p.x - 6, y: p.y + 10 }; }
  const L = pose.legs[a.leg];
  switch (a.part) {
    case 'upper': return L.upper;
    case 'mid': return lerp(L.upper, L.joint, 0.45);
    case 'joint': return L.joint;
    case 'cannon': return lerp(L.joint, L.fetlock, 0.5);
    case 'fetlock': return a.leg.endsWith('H') ? { x: L.fetlock.x - 4, y: L.fetlock.y } : L.fetlock;
    case 'pastern': return { x: L.fetlock.x + L.u.x * 8, y: L.fetlock.y + L.u.y * 8 };
    case 'hoof': return { x: L.hoof.x - 5, y: 5 };
    default: return L.joint;
  }
}

/**
 * Escala e posição do cavalo no palco. Em palco estreito (celular) o cavalo ocupa a largura toda;
 * no largo, sobra espaço em volta como antes.
 */
export function anatFrame(w, H) {
  if (w < 520) {
    // de pé o cavalo vai de ~-110 cm (cauda) a ~+111 cm (focinho) e até ~220 cm de altura (orelhas)
    const k = Math.min((H * 0.95 - 6) / 222, (w - 14) / 224);
    return { k, x0: w * 0.5, g: H * 0.95 };
  }
  return { k: Math.min(H / 250, w / 300), x0: w * 0.47, g: H * 0.93 };
}

export function initAnatomy() {
  const canvas = $('#anat-canvas');
  if (!canvas) return;
  const hot = $('#anat-hot');
  const card = $('#anat-card');
  const renderer = new HorseRenderer();
  const morph = { ...DEFAULT_MORPH, build: 0.3 };
  const look = lookFor({ ...defaultGenotype(), E: ['E', 'e'], A: ['A', 'a'] });
  const pose = computePose(null, 0, morph);
  let mode = 'mix';
  let sel = 'cernelha';
  const st = setupCanvas(canvas, () => draw());

  function toPx(p, k, x0, g) { return { x: x0 + p.x * k, y: g - p.y * k }; }

  function draw() {
    const { ctx, w, h: H, dpr } = st;
    if (!w) return;
    ctx.clearRect(0, 0, w, H);
    const { k, x0, g } = anatFrame(w, H);
    if (mode !== 'ossos') {
      ctx.globalAlpha = mode === 'mix' ? 0.42 : 1;
      renderer.draw(ctx, pose, look, morph, { x: x0, y: g, pxPerCm: k, dpr, seed: 4 });
      ctx.globalAlpha = 1;
    }
    if (mode !== 'pele') bones(ctx, k, x0, g);
    // pontos
    hot.replaceChildren(...POINTS.map((pt) => {
      const p = toPx(anchorWorld(pose, morph, pt.anchor), k, x0, g);
      const b = h('button.hot', { style: { left: `${(p.x / w) * 100}%`, top: `${(p.y / H) * 100}%` }, 'aria-label': pt.nome, 'aria-pressed': String(pt.id === sel), onclick: () => select(pt.id) }, h('span.lbl', {}, pt.nome));
      return b;
    }));
  }

  function bones(ctx, k, x0, g) {
    const P = (p) => toPx(p, k, x0, g);
    const ink = cssVar('--ink');
    ctx.strokeStyle = ink;
    ctx.fillStyle = cssVar('--paper');
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const tw = pose.toWorld;
    const path = (pts, width) => { ctx.lineWidth = width; ctx.beginPath(); pts.map(P).forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.stroke(); };
    // coluna: cervical → torácica → lombar → sacro → caudal
    const cerv = [lerp(pose.neck.poll, pose.neck.root, 0), lerp(pose.neck.poll, pose.neck.root, 0.5), tw({ x: 30, y: 128 }), tw({ x: 18, y: 140 })];
    path([cerv[0], { x: cerv[1].x + 6, y: cerv[1].y - 6 }, cerv[2], cerv[3]], 3.2);
    const spine = [tw({ x: 18, y: 140 }), tw({ x: -8, y: 143 }), tw({ x: -30, y: 146 }), tw({ x: -48, y: 148 }), tw({ x: -66, y: 144 }), tw({ x: -76, y: 130 })];
    path(spine, 3.2);
    // processos espinhosos da cernelha
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 9; i++) {
      const a = tw({ x: 20 - i * 4.2, y: 141 + 0 }), b = tw({ x: 23 - i * 4.4, y: 158 - i * 1.6 });
      const pa = P(a), pb = P(b);
      ctx.beginPath(); ctx.moveTo(pa.x, pa.y); ctx.lineTo(pb.x, pb.y); ctx.stroke();
    }
    // costelas
    ctx.lineWidth = 1.4;
    ctx.globalAlpha = 0.75;
    for (let i = 0; i < 12; i++) {
      const top = tw({ x: 16 - i * 4.3, y: 141 + 0.5 * i });
      const mid = tw({ x: 10 - i * 4.6, y: 116 - (i > 8 ? (i - 8) * 4 : 0) });
      const bot = tw({ x: 22 - i * 3.6, y: 95 + i * 1.2 + (i > 8 ? (i - 8) * 6 : 0) });
      const a = P(top), m = P(mid), b = P(bot);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.quadraticCurveTo(m.x - 6 * k, m.y, b.x, b.y); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    // escápula e pelve
    path([tw({ x: 22, y: 152 }), pose.legs.LF.root], 5);
    path([tw({ x: -36, y: 150 }), pose.legs.LH.root, tw({ x: -76, y: 128 })], 5);
    // crânio
    const hp = (x, y) => headPoint(pose, morph, x, y);
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    [hp(-1, 3), hp(20, 6), hp(56, -1), hp(57, -8), hp(46, -12), hp(16, -20), hp(2, -14), hp(-1, 3)].map(P).forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.stroke();
    const orb = P(hp(17, 1.5));
    ctx.beginPath(); ctx.arc(orb.x, orb.y, 3.4 * k, 0, Math.PI * 2); ctx.stroke();
    // membros
    for (const id of ['RH', 'RF', 'LH', 'LF']) {
      const L = pose.legs[id];
      ctx.globalAlpha = id.startsWith('R') ? 0.35 : 1;
      path([L.root, L.upper, L.joint, L.fetlock, L.hoof], id.endsWith('F') ? 3.4 : 3.8);
      for (const p of [L.root, L.upper, L.joint, L.fetlock]) {
        const q = P(p);
        ctx.beginPath(); ctx.arc(q.x, q.y, 3.1, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
    // cauda
    ctx.setLineDash([2, 4]);
    path([tw({ x: -76, y: 130 }), tw({ x: -84, y: 112 }), tw({ x: -86, y: 96 })], 2.4);
    ctx.setLineDash([]);
  }

  function select(id) {
    sel = id;
    const pt = POINTS.find((p) => p.id === id);
    card.replaceChildren(
      h('p.kicker', {}, 'Exterior'),
      h('h3', {}, pt.nome),
      h('p.en', {}, pt.en),
      h('p', {}, pt.texto),
      h('div.anat__list', {}, POINTS.map((p) => h('button.chip', { 'aria-pressed': String(p.id === id), onclick: () => select(p.id) }, p.nome))),
    );
    $$('.hot', hot).forEach((b) => b.setAttribute('aria-pressed', String(b.getAttribute('aria-label') === pt.nome)));
  }

  segmented($('.anat__mode'), { value: mode, onChange: (v) => { mode = v; draw(); } });
  document.addEventListener('crina:theme', draw);
  select(sel);

  // abas
  const tabs = $$('#anat-tabs button');
  const panels = $$('.anat__panel');
  tabs.forEach((b) => b.addEventListener('click', () => {
    tabs.forEach((x) => { const on = x === b; x.setAttribute('aria-selected', String(on)); x.setAttribute('aria-pressed', String(on)); });
    panels.forEach((p) => { p.hidden = p.dataset.panel !== b.dataset.tab; });
    if (b.dataset.tab === 'exterior') draw();
  }));

  initVision();
  initGut();
  initTeeth();
}

// ——— Visão ———
const FIELDS = {
  cavalo: [
    { de: -32, ate: 32, tipo: 'bin' }, { de: 32, ate: 170, tipo: 'mono' }, { de: -170, ate: -32, tipo: 'mono' }, { de: 170, ate: 190, tipo: 'cego' },
  ],
  humano: [
    { de: -60, ate: 60, tipo: 'bin' }, { de: 60, ate: 100, tipo: 'mono' }, { de: -100, ate: -60, tipo: 'mono' }, { de: 100, ate: 260, tipo: 'cego' },
  ],
};
const FIELD_INFO = {
  cavalo: [['bin', 'var(--rust)', 'Binocular', '~55–65° à frente: noção de profundidade'], ['mono', 'var(--ochre)', 'Monocular', 'cada olho cobre ~140° do seu lado'], ['cego', 'var(--ink-3)', 'Pontos cegos', 'atrás da cauda e logo abaixo e à frente do focinho']],
  humano: [['bin', 'var(--rust)', 'Binocular', '~120°'], ['mono', 'var(--ochre)', 'Monocular', 'só nas laterais'], ['cego', 'var(--ink-3)', 'Ponto cego', 'tudo atrás da cabeça']],
};

function sector(r, a0, a1) {
  const rad = (a) => ((a - 90) * Math.PI) / 180;
  const p0 = [r * Math.cos(rad(a0)), r * Math.sin(rad(a0))], p1 = [r * Math.cos(rad(a1)), r * Math.sin(rad(a1))];
  const large = a1 - a0 > 180 ? 1 : 0;
  return `M0 0 L${p0[0].toFixed(1)} ${p0[1].toFixed(1)} A${r} ${r} 0 ${large} 1 ${p1[0].toFixed(1)} ${p1[1].toFixed(1)} Z`;
}

function initVision() {
  const svg = $('#vision-svg');
  const legend = $('#vision-legend');
  const colorOf = { bin: 'var(--rust)', mono: 'var(--ochre)', cego: 'var(--ink-3)' };
  const render = (who) => {
    const parts = FIELDS[who].map((f) => `<path d="${sector(175, f.de, f.ate)}" fill="${colorOf[f.tipo]}" fill-opacity="${f.tipo === 'cego' ? 0.12 : 0.3}" stroke="${colorOf[f.tipo]}" stroke-opacity=".6"/>`).join('');
    const head = who === 'cavalo'
      ? '<path d="M0 -46 C10 -46 14 -30 16 -10 C18 8 22 30 26 46 L-26 46 C-22 30 -18 8 -16 -10 C-14 -30 -10 -46 0 -46Z" fill="var(--card)" stroke="var(--ink)" stroke-width="2"/><ellipse cx="-17" cy="-4" rx="4" ry="7" fill="var(--ink)"/><ellipse cx="17" cy="-4" rx="4" ry="7" fill="var(--ink)"/><path d="M-12 30 L-18 52 M12 30 L18 52" stroke="var(--ink)" stroke-width="3" stroke-linecap="round"/>'
      : '<circle r="28" fill="var(--card)" stroke="var(--ink)" stroke-width="2"/><circle cx="-10" cy="-18" r="4" fill="var(--ink)"/><circle cx="10" cy="-18" r="4" fill="var(--ink)"/><path d="M-4 -30 L0 -36 L4 -30" fill="none" stroke="var(--ink)" stroke-width="2"/>';
    svg.innerHTML = `${parts}<circle r="175" fill="none" stroke="var(--line-2)"/>${head}<text x="0" y="-182" text-anchor="middle">frente</text><text x="0" y="192" text-anchor="middle">trás</text>`;
    legend.replaceChildren(...FIELD_INFO[who].flatMap(([, c, n, d]) => [h('dt', {}, [h('i', { style: { background: c } }), n]), h('dd', {}, d)]));
  };
  segmented($('#vision-cmp'), { value: 'cavalo', onChange: render });
  render('cavalo');

  // cores: simulação dicromática (matriz de deuteranopia, Machado et al. 2009)
  const COLS = ['#d33a2c', '#f08a24', '#f2d12e', '#3a9a3e', '#2f6fd0', '#8a4bb5'];
  const lin = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  const gam = (c) => Math.round(255 * Math.max(0, Math.min(1, c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055)));
  const M = [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.01182, 0.04294, 0.968881]];
  const sim = (hex) => {
    const v = [1, 3, 5].map((i) => lin(parseInt(hex.slice(i, i + 2), 16)));
    const o = M.map((r) => r[0] * v[0] + r[1] * v[1] + r[2] * v[2]);
    return `rgb(${o.map(gam).join(',')})`;
  };
  const sw = $('#swatches');
  sw.replaceChildren(
    h('span', {}, 'você'), ...COLS.map((c) => h('i', { style: { background: c } })),
    h('span', {}, 'cavalo'), ...COLS.map((c) => h('i', { style: { background: sim(c) } })),
  );
}

// ——— Digestão ———
function initGut() {
  const el = $('#gut');
  const total = GUT.reduce((s, g) => s + g.vol, 0);
  const colors = ['var(--rust)', 'var(--ochre)', 'var(--moss)', 'var(--sky)', 'var(--ink-2)'];
  el.replaceChildren(
    h('p.kicker', {}, 'Trato digestivo de um cavalo de ~500 kg'),
    h('h3', { style: { fontSize: 'var(--step-2)' } }, 'Estômago minúsculo, fermentador gigante'),
    h('p.muted', {}, `Volume total aproximado: ${total} L. Cada faixa é proporcional ao volume — note como o estômago quase some.`),
    h('div.gut__bar', { role: 'img', 'aria-label': GUT.map((g) => `${g.parte} ${g.vol} litros`).join(', ') },
      GUT.map((g, i) => h('div', { style: { width: `${(g.vol / total) * 100}%`, background: colors[i] }, title: `${g.parte}: ${g.vol} L` }, g.vol >= 18 ? `${g.parte} · ${g.vol} L` : ''))),
    h('div.gut__rows', {}, GUT.map((g, i) => h('div.gut__row', {}, [
      h('strong', { style: { borderLeft: `4px solid ${colors[i]}`, paddingLeft: '.6rem' } }, g.parte),
      h('span.mono', {}, `~${g.vol} L`), h('span.mono', {}, `~${fmt(g.comp, g.comp < 1 ? 1 : 1)} m`), h('span', {}, g.nota),
    ]))),
    h('p.muted', { style: { marginTop: '1.2rem', fontSize: '.88rem' } }, 'Como o cavalo não vomita e o intestino grosso faz curvas fechadas (flexuras), excessos de grão ou mudanças bruscas de dieta podem causar cólicas graves.'),
  );
}

// ——— Dentes ———
function initTeeth() {
  const el = $('#teeth');
  const range = h('input', { type: 'range', min: 3, max: 32, step: 1, value: 15, 'aria-label': 'Idade em anos' });
  const out = h('output.mono');
  const svgHost = h('div');
  const render = () => {
    const age = +range.value;
    // sulco de Galvayne: aparece ~10, metade ~15, borda ~20; some de cima a partir ~20, total ~30
    let top = 0, bottom = 0;
    if (age >= 10) bottom = Math.min(1, (age - 10) / 10);
    if (age > 20) top = Math.min(1, (age - 20) / 10);
    const y0 = 20 + top * 170, y1 = 20 + bottom * 170;
    const angle = Math.min(28, Math.max(0, (age - 5) * 1.3));
    out.textContent = `${age} anos`;
    svgHost.innerHTML = `<svg viewBox="0 0 220 240" role="img" aria-label="Incisivo de canto superior aos ${age} anos">
      <g transform="rotate(${angle} 110 20)">
        <rect x="70" y="10" width="80" height="200" rx="26" fill="var(--card)" stroke="var(--ink)" stroke-width="2"/>
        <rect x="60" y="0" width="100" height="24" rx="6" fill="color-mix(in srgb, var(--rust) 25%, var(--paper))" stroke="var(--ink)" stroke-width="1.5"/>
        ${bottom > top ? `<line x1="110" y1="${y0}" x2="110" y2="${y1}" stroke="var(--rust)" stroke-width="6" stroke-linecap="round"/>` : ''}
      </g>
      <text x="8" y="232" font-family="JetBrains Mono, monospace" font-size="11" fill="var(--ink-2)">gengiva no topo · inclinação aumenta com a idade</text>
    </svg>`;
  };
  range.addEventListener('input', render);
  render();
  el.replaceChildren(
    h('div', {}, [
      h('p.kicker', {}, 'Sulco de Galvayne'),
      h('h3', { style: { fontSize: 'var(--step-2)', margin: '.2rem 0 .6rem' } }, 'Idade pelos dentes'),
      h('label.ctl', {}, [h('span.mono', {}, ['idade ', out]), range]),
      svgHost,
      h('p.muted', { style: { fontSize: '.86rem' } }, 'Estimativas por dentes ficam imprecisas depois dos 10 anos — dieta, raça e desgaste individual mudam o quadro.'),
    ]),
    h('ol', {}, TEETH.map((t) => h('li', {}, [h('strong', {}, t.idade), h('span', {}, t.sinal)]))),
  );
}
