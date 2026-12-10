// Evolução: trilha horizontal guiada pela rolagem vertical.
import { GENERA, EPOCHS } from '../data/evolution.js';
import { $, h, fmt } from './dom.js';
import { motionOK } from './canvas.js';

const NS = 'http://www.w3.org/2000/svg';
const svg = (inner, vb = '0 0 100 100', label = '') => {
  const s = document.createElementNS(NS, 'svg');
  s.setAttribute('viewBox', vb);
  s.setAttribute('role', 'img');
  if (label) s.setAttribute('aria-label', label);
  s.innerHTML = inner;
  return s;
};

/** Pé anterior: dígitos III (central), II/IV (laterais) e V (só em 4 dedos). */
function footSVG(g) {
  const toes = g.toes[0];
  const side = g.side;
  const bone = (x, top, len, w, hoof) => {
    const segs = [];
    segs.push(`<rect x="${x - w / 2}" y="${top}" width="${w}" height="${len * 0.55}" rx="${w / 2}" fill="var(--card)" stroke="var(--ink)" stroke-width="1.3"/>`);
    if (hoof) {
      const p = top + len * 0.58;
      segs.push(`<rect x="${x - w / 2 + 0.5}" y="${p}" width="${w - 1}" height="${len * 0.16}" rx="2" fill="var(--card)" stroke="var(--ink)" stroke-width="1.1"/>`);
      segs.push(`<rect x="${x - w / 2 + 1}" y="${p + len * 0.18}" width="${w - 2}" height="${len * 0.12}" rx="2" fill="var(--card)" stroke="var(--ink)" stroke-width="1.1"/>`);
      segs.push(`<path d="M${x - w / 2 - 1} ${top + len} L${x + w / 2 + 1} ${top + len} L${x + w / 2 - 1} ${p + len * 0.31} L${x - w / 2 + 1} ${p + len * 0.31} Z" fill="var(--ink)"/>`);
    }
    return segs.join('');
  };
  let inner = '';
  const L = 88;
  const sideLen = side > 0.12 ? L * (0.55 + 0.4 * side) : L * 0.35;
  const sideHoof = side > 0.12;
  const sw = 7 + 4 * (1 - side);
  if (toes >= 3 || side > 0) {
    inner += bone(50 - 14, 6, sideLen, 6, sideHoof);
    inner += bone(50 + 14, 6, sideLen, 6, sideHoof);
  }
  if (toes === 4) inner += bone(50 + 26, 14, sideLen * 0.85, 5, true);
  inner += bone(50, 4, L, sw + 3, true);
  return svg(inner, '0 0 100 96', `Pé anterior com ${toes} dedo${toes > 1 ? 's' : ''} funcional${toes > 1 ? 'is' : ''}`);
}

/** Dente molar: coroa baixa (braquiodonte) a alta (hipsodonte). */
function toothSVG(g) {
  const crown = 20 + g.crown * 55;
  const root = 70 - g.crown * 40;
  const top = 92 - crown - root;
  return svg(
    `<rect x="32" y="${top}" width="36" height="${crown}" rx="5" fill="var(--card)" stroke="var(--ink)" stroke-width="1.4"/>
     ${g.crown > 0.5 ? `<path d="M36 ${top + 6} q14 ${crown * 0.2} 0 ${crown * 0.4} q-6 ${crown * 0.2} 0 ${crown * 0.45} M64 ${top + 6} q-14 ${crown * 0.2} 0 ${crown * 0.4}" fill="none" stroke="var(--ochre)" stroke-width="2"/>` : ''}
     <path d="M36 ${top + crown} L40 ${top + crown + root} L46 ${top + crown} M54 ${top + crown} L60 ${top + crown + root} L64 ${top + crown}" fill="none" stroke="var(--ink-2)" stroke-width="1.6"/>
     <line x1="20" x2="80" y1="${top + crown}" y2="${top + crown}" stroke="var(--rust)" stroke-dasharray="2 3"/>`,
    '0 0 100 96', g.crown > 0.5 ? 'Dente de coroa alta (hipsodonte)' : 'Dente de coroa baixa (braquiodonte)',
  );
}

/** Altura comparada a um cavalo moderno de 160 cm. */
function heightSVG(g) {
  const max = 170;
  const lo = (g.altura[0] / max) * 84, hi = (Math.min(g.altura[1], max) / max) * 84;
  const ref = (160 / max) * 84;
  return svg(
    `<line x1="10" x2="90" y1="92" y2="92" stroke="var(--ink-3)"/>
     <rect x="58" y="${92 - ref}" width="16" height="${ref}" rx="3" fill="none" stroke="var(--ink-3)" stroke-dasharray="3 3"/>
     <rect x="28" y="${92 - hi}" width="18" height="${hi}" rx="3" fill="color-mix(in srgb, var(--rust) 25%, transparent)" stroke="var(--rust)"/>
     <rect x="28" y="${92 - lo}" width="18" height="${lo}" rx="3" fill="var(--rust)"/>
     <text x="75.5" y="${103 - ref}" font-size="14" text-anchor="start" fill="var(--ink-3)" font-family="JetBrains Mono">160</text>`,
    '0 0 100 96', `Altura ${g.altura[0]} a ${g.altura[1]} cm, comparada a um cavalo atual de 160 cm`,
  );
}

const maLabel = (ma) => (ma >= 1 ? `${fmt(ma, ma % 1 ? 1 : 0)} Ma` : ma > 0.005 ? `${fmt(ma * 1000)} mil anos` : 'hoje');

export function initEvolution() {
  const track = $('#evo-track');
  if (!track) return;
  const section = $('#evolucao');
  const pin = $('#evo-pin');
  const sticky = pin.querySelector('.evo__sticky');
  const now = $('#evo-now');
  const epochsEl = $('#evo-epochs');
  const total = EPOCHS[0].de;
  for (const e of EPOCHS) {
    epochsEl.append(h('div', { style: { width: `${((e.de - e.ate) / total) * 100}%` }, title: `${e.nome}: ${e.de}–${e.ate} Ma` }, (e.de - e.ate) / total > 0.04 ? e.nome : ''));
  }
  for (const g of GENERA) {
    const ep = EPOCHS.filter((e) => g.ma[0] > e.ate && g.ma[1] < e.de).map((e) => e.nome).join(' → ');
    track.append(h('article.genus.card', {}, [
      h('header', {}, [h('h3', {}, g.nome), h('span.ma', {}, `${maLabel(g.ma[0])} – ${maLabel(g.ma[1])}`)]),
      g.alt ? h('p.alt', {}, g.alt) : null,
      h('div.genus__figs', {}, [
        h('figure', {}, [footSVG(g), h('figcaption', {}, `dedos ${g.toes[0]}/${g.toes[1]}`)]),
        h('figure', {}, [toothSVG(g), h('figcaption', {}, g.crown > 0.5 ? 'hipsodonte' : 'braquiodonte')]),
        h('figure', {}, [heightSVG(g), h('figcaption', {}, `${g.altura[0]}–${g.altura[1]} cm`)]),
      ]),
      h('p', {}, g.texto),
      h('dl', {}, [h('dt', {}, 'época'), h('dd', {}, ep), h('dt', {}, 'dieta'), h('dd', {}, g.dieta), h('dt', {}, 'onde'), h('dd', {}, g.habitat)]),
      h('ul.bullets', {}, g.fatos.map((f) => h('li', {}, f))),
    ]));
  }

  const cards = [...track.children];
  let pinned = false;
  const layout = () => {
    // fixa a faixa só se couber: tela larga, movimento permitido e o cartão mais alto inteiro na tela
    section.classList.remove('evo--static');
    const tallest = Math.max(...cards.map((c) => c.offsetHeight));
    const room = sticky.clientHeight - 54 - 48; // régua + respiro
    const small = innerWidth < 720 || !motionOK() || tallest > room;
    section.classList.toggle('evo--static', small);
    pinned = !small;
    if (!pinned) { pin.style.height = ''; track.style.transform = ''; return; }
    const distance = track.scrollWidth - innerWidth;
    pin.style.height = `${sticky.offsetHeight + Math.max(0, distance)}px`;
    onScroll();
  };
  const onScroll = () => {
    if (!pinned) return;
    const r = pin.getBoundingClientRect();
    const span = pin.offsetHeight - sticky.offsetHeight;
    const p = Math.min(1, Math.max(0, -r.top / Math.max(1, span)));
    const distance = track.scrollWidth - innerWidth;
    track.style.transform = `translate3d(${-p * distance}px,0,0)`;
    // gênero no centro da tela → posição na régua
    const cx = innerWidth / 2;
    let best = cards[0], bd = Infinity;
    for (const c of cards) { const b = c.getBoundingClientRect(); const d = Math.abs(b.left + b.width / 2 - cx); if (d < bd) { bd = d; best = c; } }
    const g = GENERA[cards.indexOf(best)];
    const mid = (g.ma[0] + g.ma[1]) / 2;
    now.style.left = `${(1 - mid / total) * 100}%`;
    now.textContent = `${g.nome} · ~${maLabel(mid)}`;
  };
  addEventListener('scroll', () => requestAnimationFrame(onScroll), { passive: true });
  // só recalcula se a LARGURA mudar: no celular a barra de endereço muda a altura durante a rolagem,
  // e recalcular a altura do trilho no meio do gesto faz a página "pular"
  let lastW = innerWidth;
  addEventListener('resize', () => { if (innerWidth !== lastW) { lastW = innerWidth; layout(); } });
  document.addEventListener('crina:motion', layout);
  layout();
}
