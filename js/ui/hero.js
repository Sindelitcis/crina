// Abertura: pequena manada atravessando a tela, com parallax de relevo.
import { Horse } from '../engine/horse.js';
import { GAITS } from '../engine/gaits.js';
import { lookFor, defaultGenotype } from '../genetics/genetics.js';
import { setupCanvas, loop, motionOK, cssVar } from './canvas.js';

const G = (o) => ({ ...defaultGenotype(), ...Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v.split('/')])) });

const HERD = [
  { geno: G({ E: 'E/e', A: 'A/a' }), gait: 'galope', depth: 1, x: 0.15, seed: 3, morph: { build: 0.2, maneLen: 0.5 } },
  { geno: G({ E: 'e/e', A: 'A/a', Cr: 'Cr/n' }), gait: 'galope', depth: 0.78, x: 0.55, seed: 11, morph: { maneLen: 0.8, tailLen: 0.8 }, phase: 0.4 },
  { geno: G({ E: 'E/E', A: 'a/a', D: 'D/nd' }), gait: 'canter', depth: 0.62, x: 0.85, seed: 21, morph: { build: 0.5 } },
  { geno: G({ E: 'E/e', A: 'A/a', G: 'G/n' }), gait: 'galope', depth: 0.5, x: 0.35, seed: 5, gray: 0.8, phase: 0.7 },
  { geno: G({ E: 'E/e', A: 'A/a', TO: 'TO/n' }), gait: 'canter', depth: 0.42, x: 0.7, seed: 9, phase: 0.2 },
];

const groundSpeed = (g) => (g.excursion * g.strideHz) / g.duty; // cm/s

/**
 * Onde fica o chão, o tamanho dos cavalos e quantos aparecem. Em tela estreita (celular) a faixa
 * dos cavalos é só o espaço abaixo do texto: chão perto da borda, cavalos maiores e menos deles.
 */
export function heroLayout(w, h) {
  if (w < 700) {
    const ground = h - Math.min(56, h * 0.06);
    return { narrow: true, ground, unit: Math.min(w * 0.0027, 1.25), lift: 70, minDepth: 0.6 };
  }
  return { narrow: false, ground: h * 0.9, unit: Math.min(h * 0.0024, w * 0.0019), lift: h * 0.12, minDepth: 0 };
}

export function initHero() {
  const canvas = document.querySelector('.hero__canvas');
  if (!canvas) return;
  const st = setupCanvas(canvas, () => draw(0));
  const horses = HERD.map((d) => ({
    ...d,
    horse: new Horse({ look: lookFor(d.geno, { grayLevel: d.gray ?? 0.5 }), morph: d.morph, gait: d.gait, phase: d.phase ?? 0, seed: d.seed }),
    px: null,
  })).sort((a, b) => a.depth - b.depth);
  let colors = {};
  const readColors = () => { colors = { paper: cssVar('--paper'), paper2: cssVar('--paper-2'), line: cssVar('--line-2'), ink: cssVar('--ink') }; };
  readColors();
  document.addEventListener('crina:theme', () => { readColors(); draw(0); });
  const rate = 0.55;
  let scroll = 0;

  function hills(ctx, w, h, base, amp, freq, color, off) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let x = 0; x <= w; x += 8) {
      const y = base - amp * (0.6 * Math.sin((x + off) * freq) + 0.4 * Math.sin((x + off) * freq * 2.3 + 1.7));
      ctx.lineTo(x, y);
    }
    ctx.lineTo(w, h);
    ctx.fill();
  }

  function draw(dt) {
    const { ctx, w, h, dpr } = st;
    if (!w) return;
    ctx.clearRect(0, 0, w, h);
    const { ground, unit, lift, minDepth } = heroLayout(w, h); // unit: px/cm do cavalo mais próximo
    scroll += dt * rate * groundSpeed(GAITS.galope) * unit * 0.45; // chão anda o que falta para o casco não deslizar
    ctx.globalAlpha = 0.55;
    hills(ctx, w, h, ground - h * 0.2, h * 0.05, 0.004, colors.paper2, scroll * 0.15);
    ctx.globalAlpha = 1;
    hills(ctx, w, h, ground - h * 0.08, h * 0.025, 0.007, colors.paper2, scroll * 0.35);
    // linha do chão com tufos
    ctx.strokeStyle = colors.line;
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, ground + 2); ctx.lineTo(w, ground + 2); ctx.stroke();
    const step = 46;
    const o = (scroll * 1.0) % step;
    for (let x = -o; x < w; x += step) {
      ctx.beginPath(); ctx.moveTo(x, ground + 2); ctx.lineTo(x - 3, ground - 5); ctx.moveTo(x + 4, ground + 2); ctx.lineTo(x + 5, ground - 4); ctx.stroke();
    }
    for (const d of horses) {
      if (d.depth < minDepth) continue;
      const pxPerCm = unit * d.depth;
      const g = GAITS[d.gait];
      if (d.px === null) d.px = d.x * w;
      if (motionOK()) {
        d.horse.update(dt, rate);
        d.px += dt * rate * groundSpeed(g) * pxPerCm * 0.55; // anda pela tela mais devagar que o chão "real" (câmera acompanha)
        if (d.px > w + 260 * pxPerCm) d.px = -200 * pxPerCm;
      }
      const y = ground - (1 - d.depth) * lift;
      // fora da tela: só anda, não desenha
      if (d.px + 200 * pxPerCm < 0 || d.px - 190 * pxPerCm > w) continue;
      ctx.globalAlpha = 0.55 + d.depth * 0.45;
      // os do fundo em resolução menor: custam bem menos e o leve desfoque reforça a profundidade
      d.horse.draw(ctx, { x: d.px, y, pxPerCm, dpr, res: d.depth < 0.9 ? 0.6 : 1 });
      ctx.globalAlpha = 1;
    }
  }
  loop(canvas, draw);
}
