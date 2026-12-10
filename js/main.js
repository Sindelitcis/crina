// Ponto de entrada: preferências, navegação e cada seção.
import { initPrefs } from './ui/prefs.js';
import { initHero } from './ui/hero.js';
import { initGaitLab } from './ui/gaitlab.js';
import { initGenetics } from './ui/genetics-ui.js';
import { initAnatomy } from './ui/anatomy-ui.js';
import { initEvolution } from './ui/evolution-ui.js';
import { initBreeds } from './ui/breeds-ui.js';
import { initHistory } from './ui/history-ui.js';
import { initAlmanac } from './ui/almanac-ui.js';
import { initQuiz } from './ui/quiz-ui.js';
import { initGlossary } from './ui/glossary-ui.js';
import { BREEDS } from './data/breeds.js';
import { BANK } from './quiz/bank.js';
import { $, $$, revealInStrip, fitSticky } from './ui/dom.js';

function initNav() {
  const nav = $('.nav');
  const links = $$('.nav a');
  const byId = Object.fromEntries(links.map((a) => [a.getAttribute('href').slice(1), a]));
  const io = new IntersectionObserver((es) => {
    for (const e of es) {
      if (!e.isIntersecting) continue;
      links.forEach((a) => a.removeAttribute('aria-current'));
      const a = byId[e.target.id];
      if (a) { a.setAttribute('aria-current', 'true'); revealInStrip(nav, a); } // nunca rola a página
    }
  }, { rootMargin: '-45% 0px -50% 0px' });
  $$('main > section[id]').forEach((s) => io.observe(s));

  // barra de progresso: CSS scroll-timeline quando houver; senão, JS
  if (!CSS.supports('animation-timeline: scroll()')) {
    const bar = $('.progress');
    const upd = () => {
      const max = document.documentElement.scrollHeight - innerHeight;
      bar.style.setProperty('--p', max > 0 ? String(scrollY / max) : '0');
    };
    addEventListener('scroll', upd, { passive: true });
    upd();
  }
}

function initCounts() {
  const set = (k, v) => { const el = $(`[data-count="${k}"]`); if (el) el.textContent = String(v); };
  set('breeds', BREEDS.length);
  set('quiz', BANK.length);
}

function boot() {
  initPrefs();
  initCounts();
  initNav();
  // painéis laterais fixos: nunca escondem a própria parte de baixo
  for (const sel of ['.gait__info', '.gen__view', '.anat__card']) fitSticky($(sel));
  const inits = { initHero, initGaitLab, initGenetics, initAnatomy, initEvolution, initBreeds, initHistory, initAlmanac, initQuiz, initGlossary };
  for (const [name, fn] of Object.entries(inits)) {
    try { fn(); } catch (err) { console.error(`[${name}]`, err); } // uma seção com erro não derruba as outras
  }
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();
