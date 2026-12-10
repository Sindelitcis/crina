// Laboratório de andaduras.
import { Horse } from '../engine/horse.js';
import { GAITS, GAIT_ORDER, LEGS, supportAt, supportProfile, hasSuspension, supportType } from '../engine/gaits.js';
import { lookFor, defaultGenotype } from '../genetics/genetics.js';
import { setupCanvas, loop, motionOK, cssVar } from './canvas.js';
import { footfallSVG, supportDots } from './footfall.js';
import { $, h, fmt, transition } from './dom.js';
import { prefs } from './prefs.js';

const groundSpeed = (g) => (g.excursion * g.strideHz) / g.duty; // cm/s

const PROFILE_COLORS = {
  suspensão: 'var(--sky)', monopedal: 'var(--ochre)', diagonal: 'var(--rust)', lateral: 'var(--moss)',
  tripedal: 'var(--ink-2)', quadrupedal: 'var(--ink)', anteriores: '#b07a9a', posteriores: '#7a6ab0',
};

let audio = null;
function clop(front, near) {
  if (prefs.sound !== 'on') return;
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const t = audio.currentTime;
    const len = 0.06;
    const buf = audio.createBuffer(1, Math.floor(audio.sampleRate * len), audio.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 6);
    const src = audio.createBufferSource();
    src.buffer = buf;
    const f = audio.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = front ? 1500 : 1000;
    f.Q.value = 2.2;
    const g = audio.createGain();
    g.gain.value = near ? 0.5 : 0.32;
    src.connect(f).connect(g).connect(audio.destination);
    src.start(t);
  } catch (e) { /* sem áudio */ }
}

function beatGroups(gait, tol = 0.04) {
  const items = LEGS.map((l) => ({ l, t: gait.offsets[l] })).sort((a, b) => a.t - b.t);
  const groups = [];
  for (const it of items) {
    const g = groups[groups.length - 1];
    if (g && it.t - g.t <= tol) g.legs.push(it.l);
    else groups.push({ t: it.t, legs: [it.l] });
  }
  return groups;
}

export function initGaitLab() {
  const canvas = $('#gait-canvas');
  if (!canvas) return;
  const picker = $('#gait-picker');
  const playBtn = $('#gait-play');
  const rateIn = $('#gait-rate'), rateOut = $('#gait-rate-out');
  const phaseIn = $('#gait-phase'), phaseOut = $('#gait-phase-out');
  const printsBtn = $('#gait-prints');
  const info = $('#gait-info');
  const ffHost = $('#gait-footfall');
  const dotsG = $('#support-dots');
  const supportLbl = $('#support-label');
  const beatEl = $('#gait-beat');

  const geno = { ...defaultGenotype(), E: ['E', 'e'], A: ['A', 'a'] };
  const horse = new Horse({ look: { ...lookFor(geno), face: 'estrela', socks: { LH: 2, RF: 1 } }, gait: 'passo', seed: 4, morph: { build: 0.3, maneLen: 0.55, tailLen: 0.65 } });
  let playing = motionOK();
  let rate = 0.5;
  let showPrints = true;
  let groundPos = 0;
  let prints = [];
  let prevStance = {};
  let ff = null;
  let groups = [];
  let beatFlash = [];
  const st = setupCanvas(canvas, () => draw(0));

  // seletor
  for (const id of GAIT_ORDER) {
    const b = h('button', { role: 'radio', 'data-v': id, 'aria-checked': String(id === 'passo'), onclick: () => select(id) }, GAITS[id].nome);
    picker.append(b);
  }

  function setPlaying(p) {
    playing = p;
    playBtn.setAttribute('aria-pressed', String(p));
    playBtn.innerHTML = p
      ? '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 5h3v14H7zM14 5h3v14h-3z"/></svg><span>Pausar</span>'
      : '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4l13 8-13 8z"/></svg><span>Animar</span>';
    if (p) anim.start();
  }

  function renderInfo(g) {
    const prof = supportProfile(g);
    const entries = Object.entries(prof).sort((a, b) => b[1] - a[1]);
    info.replaceChildren(
      h('p.kicker', {}, `${g.tempos} tempos · ${hasSuspension(g) ? 'com suspensão' : 'sem suspensão'}`),
      h('h3', {}, g.nome),
      h('p.en', {}, g.en),
      h('p', {}, g.resumo),
      h('dl.facts-table', {}, [
        h('dt', {}, 'Sequência'), h('dd', {}, g.sequencia),
        h('dt', {}, 'Velocidade'), h('dd', {}, g.velocidade),
        h('dt', {}, 'Passada'), h('dd', {}, g.passada),
        h('dt', {}, 'Fator de carga'), h('dd', {}, `${fmt(g.duty, 2)} — cada casco fica ${Math.round(g.duty * 100)}% do ciclo no chão`),
        h('dt', {}, 'Ciclo simulado'), h('dd', {}, `${fmt(g.strideHz, 2)} passadas/s → ${fmt(groundSpeed(g) * 0.036, 1)} km/h no desenho`),
      ]),
      h('p.mono', { style: { fontSize: '.72rem', color: 'var(--ink-3)', margin: '0' } }, 'Tipos de apoio ao longo do ciclo'),
      h('div.profile', { role: 'img', 'aria-label': entries.map(([k, v]) => `${k} ${Math.round(v * 100)}%`).join(', ') },
        entries.map(([k, v]) => h('span', { style: { width: `${v * 100}%`, background: PROFILE_COLORS[k] }, title: `${k}: ${Math.round(v * 100)}%` }))),
      h('div.profile-legend', {}, entries.map(([k, v]) => h('span', {}, [h('i', { style: { background: PROFILE_COLORS[k] } }), `${k} ${Math.round(v * 100)}%`]))),
      h('ul.bullets', {}, g.detalhes.map((d) => h('li', {}, d))),
    );
  }

  function select(id) {
    const g = GAITS[id];
    transition(() => {
      horse.setGait(id);
      prints = []; prevStance = {};
      for (const b of picker.children) b.setAttribute('aria-checked', String(b.dataset.v === id));
      ff = footfallSVG(g, { cycles: 2, width: 640 });
      ffHost.replaceChildren(ff.svg);
      groups = beatGroups(g);
      beatEl.replaceChildren(...groups.map(() => h('i')));
      beatFlash = groups.map(() => 0);
      renderInfo(g);
    });
    draw(0);
  }

  function draw(dt) {
    const { ctx, w, h: H, dpr } = st;
    if (!w) return;
    const g = horse.gait;
    const step = playing ? dt * rate : 0;
    if (step) {
      horse.update(step);
      groundPos += step * groundSpeed(g);
      phaseIn.value = horse.phase.toFixed(3);
      phaseOut.textContent = `${Math.round(horse.phase * 100)}%`;
    }
    const pxPerCm = Math.min(H / 265, w / (w < 520 ? 370 : 330)); // folga extra em telas estreitas (HUD por cima)
    const cx = w * 0.47, ground = H * 0.86;
    ctx.clearRect(0, 0, w, H);

    // chão
    const line = cssVar('--line-2');
    ctx.strokeStyle = line;
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, ground + 1); ctx.lineTo(w, ground + 1); ctx.stroke();
    const tick = 50; // cm
    const off = (groundPos % tick) * pxPerCm;
    ctx.fillStyle = cssVar('--ink-3');
    ctx.font = '10px "JetBrains Mono", monospace';
    for (let x = cx - off - Math.ceil(cx / (tick * pxPerCm)) * tick * pxPerCm; x < w; x += tick * pxPerCm) {
      ctx.beginPath(); ctx.moveTo(x, ground + 1); ctx.lineTo(x, ground + 7); ctx.stroke();
    }

    const pose = horse.pose();
    // pegadas e eventos de pouso
    for (const id of LEGS) {
      const L = pose.legs[id];
      const was = prevStance[id];
      if (L.stance && was === false && step) {
        prints.push({ G: groundPos + L.hoof.x - 6, leg: id });
        const gi = groups.findIndex((gr) => gr.legs.includes(id));
        if (gi >= 0) beatFlash[gi] = 0.14;
        clop(id.endsWith('F'), id.startsWith('L'));
      }
      prevStance[id] = L.stance;
    }
    prints = prints.filter((p) => cx + (p.G - groundPos) * pxPerCm > -20).slice(-40);
    if (showPrints) {
      for (const p of prints) {
        const x = cx + (p.G - groundPos) * pxPerCm;
        const near = p.leg.startsWith('L');
        ctx.fillStyle = near ? cssVar('--rust') : cssVar('--ink-2');
        ctx.globalAlpha = 0.75;
        ctx.beginPath();
        ctx.ellipse(x, ground + (near ? 10 : 4), 5.5 * pxPerCm * 1.2, 1.8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    }
    horse.renderer.draw(ctx, pose, horse.look, horse.morph, { x: cx, y: ground, pxPerCm, dpr, seed: horse.seed });

    // HUD
    const down = supportDots(dotsG, g, horse.phase);
    supportLbl.textContent = supportType(down);
    ff && ff.setPhase(horse.phase);
    [...beatEl.children].forEach((el, i) => {
      beatFlash[i] = Math.max(0, beatFlash[i] - dt);
      el.classList.toggle('on', beatFlash[i] > 0);
    });
  }

  const anim = loop(canvas, draw, { force: () => playing });

  playBtn.addEventListener('click', () => setPlaying(!playing));
  rateIn.addEventListener('input', () => { rate = +rateIn.value; rateOut.textContent = `${fmt(rate, 2)}×`; });
  phaseIn.addEventListener('input', () => {
    setPlaying(false);
    horse.phase = +phaseIn.value;
    phaseOut.textContent = `${Math.round(horse.phase * 100)}%`;
    prints = []; prevStance = {};
    draw(0);
  });
  printsBtn.addEventListener('click', () => { showPrints = !showPrints; printsBtn.setAttribute('aria-pressed', String(showPrints)); draw(0); });
  document.addEventListener('crina:motion', () => draw(0));
  document.addEventListener('crina:theme', () => draw(0));

  setPlaying(playing);
  rateOut.textContent = `${fmt(rate, 2)}×`;
  select('passo');
}
