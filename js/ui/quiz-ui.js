// Interface do quiz: configuração, perguntas (5 formatos), correção comentada e resultado.
import { BANK } from '../quiz/bank.js';
import { CATS, buildRound, check, rank } from '../quiz/engine.js';
import { GAITS } from '../engine/gaits.js';
import { BREEDS } from '../data/breeds.js';
import { mountFootfall } from './footfall.js';
import { drawStill } from './still.js';
import { breedLook, breedMorph } from './breeds-ui.js';
import { $, $$, h, fmt, segmented, mount } from './dom.js';

const KEY = 'crina:quiz';
const LETTERS = 'ABCDEFGH';

/** Texto da resposta certa, para a correção e a revisão. */
export function answerText(q) {
  switch (q.tipo) {
    case 'mcq': return q.opts[q.ans];
    case 'multi': return q.ans.map((i) => q.opts[i]).join(' · ');
    case 'order': return q.correct.join(' → ');
    case 'numeric': return `${fmt(q.ans, Number.isInteger(q.ans) ? 0 : 1)}${q.unidade ? ` ${q.unidade}` : ''}${q.tol ? ` (aceita ± ${fmt(q.tol, 1)})` : ''}`;
    default: return '';
  }
}

const HINT = {
  mcq: 'Uma alternativa correta.',
  multi: 'Marque TODAS as corretas — acerto só conta se a seleção for exata.',
  order: 'Ordene com as setas (de cima para baixo).',
  numeric: 'Resposta numérica; vírgula ou ponto.',
};

export function initQuiz() {
  const app = $('#quiz-app');
  if (!app) return;
  let store = { best: {}, rodadas: 0 };
  try { store = { ...store, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch (e) { /* ok */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) { /* ok */ } };
  const cfg = { cats: new Set(Object.keys(CATS)), n: 12, nivel: 2 };
  let round = [], i = 0, results = [], cur = null;
  let diagramFF = null; // diagrama da pergunta atual (redesenha se a largura mudar)

  // ——— configuração ———
  function setup() {
    const poolCount = () => BANK.filter((q) => cfg.cats.has(q.cat) && q.nivel >= cfg.nivel).length;
    const info = h('p.mono.muted', { style: { fontSize: '.78rem', margin: 0 } });
    const startBtn = h('button.btn.btn--solid', { onclick: start }, 'Começar');
    const upd = () => {
      info.textContent = `${poolCount()} perguntas fixas nesse filtro + geradas na hora (genética, diagramas, raças, palmos)`;
      startBtn.disabled = cfg.cats.size === 0;
    };
    const catChips = h('div.chips', {}, Object.entries(CATS).map(([k, v]) => {
      const b = h('button.chip', { 'aria-pressed': String(cfg.cats.has(k)), onclick: () => { cfg.cats.has(k) ? cfg.cats.delete(k) : cfg.cats.add(k); b.setAttribute('aria-pressed', String(cfg.cats.has(k))); upd(); } }, v);
      return b;
    }));
    const nSeg = h('div.seg', { role: 'radiogroup', 'aria-label': 'Número de perguntas' }, [8, 12, 20].map((n) => h('button', { role: 'radio', 'data-v': String(n) }, `${n}`)));
    segmented(nSeg, { value: String(cfg.n), onChange: (v) => { cfg.n = +v; } });
    const lvSeg = h('div.seg', { role: 'radiogroup', 'aria-label': 'Nível' }, [h('button', { role: 'radio', 'data-v': '2' }, 'Difícil'), h('button', { role: 'radio', 'data-v': '3' }, 'Brutal')]);
    segmented(lvSeg, { value: String(cfg.nivel), onChange: (v) => { cfg.nivel = +v; upd(); } });
    const bests = Object.entries(store.best).sort((a, b) => b[1] - a[1]).slice(0, 3);
    mount(app, h('div.quiz__setup', {}, [
      h('h3', {}, 'Monte a sua prova'),
      h('div.row', {}, [h('span', {}, 'Temas'), catChips]),
      h('div.row', {}, [h('span', {}, 'Perguntas'), nSeg]),
      h('div.row', {}, [h('span', {}, 'Nível'), lvSeg, h('p.muted', { style: { fontSize: '.86rem', margin: 0 } }, 'Difícil mistura perguntas técnicas e brutais; Brutal usa só as brutais e as geradas.')]),
      info,
      h('div.q__actions', {}, [startBtn, store.rodadas ? h('span.mono.muted', { style: { fontSize: '.78rem' } }, `${store.rodadas} rodada(s) feitas${bests.length ? ` · melhor: ${Math.round(bests[0][1] * 100)}%` : ''}`) : null]),
    ]));
    upd();
  }

  function start() {
    round = buildRound({ n: cfg.n, cats: [...cfg.cats], nivel: cfg.nivel, seed: (Date.now() ^ (Math.random() * 1e9)) >>> 0 });
    i = 0; results = [];
    ask();
  }

  // ——— pergunta ———
  function ask() {
    const q = round[i];
    cur = { q, sel: q.tipo === 'multi' ? new Set() : q.tipo === 'order' ? q.opts.slice() : null, done: false };
    paint();
    const t = $('.q__text', app);
    t.focus({ preventScroll: true });
    const r = app.getBoundingClientRect();
    if (r.top < 0 || r.top > innerHeight * 0.6) app.scrollIntoView({ block: 'start' });
  }

  function paint() {
    const { q, done } = cur;
    const okCount = results.filter((r) => r.ok).length;
    const body = [];
    if (diagramFF) { diagramFF.disconnect(); diagramFF = null; }
    if (q.diagram) {
      const host = h('div.q__diagram');
      // rótulo neutro: não entrega a resposta
      diagramFF = mountFootfall(host, GAITS[q.diagram], { cursor: false, label: 'Diagrama de apoios de uma andadura não identificada' });
      body.push(host);
    }
    if (q.breedPic || q.clues) {
      const b = q.breedPic && BREEDS.find((x) => x.id === q.breedPic);
      const cv = b ? h('canvas.q__pic', { role: 'img', 'aria-label': 'Exemplar da raça misteriosa' }) : null;
      body.push(h('div.q__breed', {}, [cv, q.clues ? h('ol.guess__clues', {}, q.clues.map((c, k) => h('li', {}, [h('span.mono', {}, `pista ${k + 1}`), c]))) : null]));
      if (b) requestAnimationFrame(() => drawStill(cv, breedLook(b), breedMorph(b), { seed: 13, fitHeight: 185 }));
    }
    body.push(answerUI());
    mount(app, 
      h('div.q__top', {}, [
        h('span.mono.muted', { style: { fontSize: '.78rem' } }, `${i + 1} / ${round.length} · ${CATS[q.cat]}${q.nivel === 3 ? ' · brutal' : ''}`),
        h('span.mono.muted', { style: { fontSize: '.78rem' } }, `acertos ${okCount}`),
      ]),
      h('div.q__bar', {}, h('span', { style: { width: `${((i + (done ? 1 : 0)) / round.length) * 100}%` } })),
      h('p.q__text', { tabindex: '-1' }, q.q),
      h('p.q__hint', {}, HINT[q.tipo]),
      ...body,
      done ? feedback() : null,
      h('div.q__actions', {}, done
        ? [h('button.btn.btn--solid', { onclick: nextQ }, i + 1 < round.length ? 'Próxima →' : 'Ver resultado')]
        : [h('button.btn.btn--solid', { onclick: submit, disabled: !ready() }, 'Responder'), h('button.btn.btn--ghost', { onclick: (e) => { const b = e.currentTarget; if (b.dataset.armed) finish(); else { b.dataset.armed = '1'; b.textContent = 'Encerrar mesmo?'; } } }, 'Encerrar')]),
    );
  }

  function ready() {
    const { q, sel } = cur;
    if (q.tipo === 'mcq') return sel !== null;
    if (q.tipo === 'multi') return sel.size > 0;
    if (q.tipo === 'numeric') return sel !== null && sel !== '';
    return true;
  }

  function answerUI() {
    const { q, sel, done } = cur;
    if (q.tipo === 'mcq' || q.tipo === 'multi') {
      return h('ul.q__opts', {}, q.opts.map((o, k) => {
        const chosen = q.tipo === 'mcq' ? sel === k : sel.has(k);
        const right = q.tipo === 'mcq' ? k === q.ans : q.ans.includes(k);
        const cls = done ? (right ? '.right' : chosen ? '.wrong' : '') : '';
        return h('li', {}, h(`button.opt${cls}`, {
          'aria-pressed': String(chosen), disabled: done,
          onclick: () => { if (q.tipo === 'mcq') cur.sel = k; else (sel.has(k) ? sel.delete(k) : sel.add(k)); paint(); $$('.opt', app)[k]?.focus(); },
        }, [h('span.k', {}, LETTERS[k]), h('span', {}, o)]));
      }));
    }
    if (q.tipo === 'order') {
      const move = (k, d) => { const j = k + d; if (j < 0 || j >= sel.length) return; [sel[k], sel[j]] = [sel[j], sel[k]]; paint(); $$('.order li', app)[j]?.querySelector(`button[data-d="${d}"]`)?.focus(); };
      return h('ol.q__opts.order', {}, sel.map((o, k) => h(`li${done ? (o === q.correct[k] ? '.right' : '.wrong') : ''}`, {}, [
        h('span.k', {}, `${k + 1}.`), h('span', {}, o),
        done ? null : h('button', { 'data-d': '-1', 'aria-label': `Subir “${o}”`, disabled: k === 0, onclick: () => move(k, -1) }, '↑'),
        done ? null : h('button', { 'data-d': '1', 'aria-label': `Descer “${o}”`, disabled: k === sel.length - 1, onclick: () => move(k, 1) }, '↓'),
      ])));
    }
    // numérica
    const inp = h('input', { type: 'text', inputmode: 'decimal', 'aria-label': 'Sua resposta', value: sel ?? '', disabled: done, autocomplete: 'off' });
    inp.addEventListener('input', () => { cur.sel = inp.value; const b = $('.q__actions .btn--solid', app); if (b) b.disabled = !ready(); });
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter' && ready()) submit(); });
    return h('div.q__num', {}, [inp, q.unidade ? h('span.mono', {}, q.unidade) : null]);
  }

  function submit() {
    if (cur.done || !ready()) return;
    const { q, sel } = cur;
    const given = q.tipo === 'multi' ? [...sel] : sel;
    const ok = check(q, given);
    results.push({ q, ok, given });
    cur.done = true;
    paint();
    $('.q__actions .btn--solid', app)?.focus();
  }

  function feedback() {
    const r = results[results.length - 1];
    return h(`div.q__exp${r.ok ? '.ok' : '.no'}`, { role: 'status' }, [
      h('strong', {}, r.ok ? 'Correto.' : 'Não.'),
      r.ok ? null : h('p', { style: { margin: '0 0 .4rem' } }, ['Resposta: ', h('em', {}, answerText(r.q))]),
      h('p', { style: { margin: 0 } }, r.q.exp),
    ]);
  }

  function nextQ() {
    i++;
    if (i < round.length) ask();
    else finish();
  }

  // ——— resultado ———
  function finish() {
    const n = results.length;
    if (!n) { setup(); return; }
    const ok = results.filter((r) => r.ok).length;
    const pct = ok / n;
    const rk = rank(pct);
    const keyCfg = `${[...cfg.cats].sort().join('+')}|${cfg.nivel}`;
    const prevBest = store.best[keyCfg];
    const record = n >= 8 && (prevBest === undefined || pct > prevBest);
    if (n >= 8) store.best[keyCfg] = Math.max(prevBest ?? 0, pct);
    store.rodadas++;
    save();
    const byCat = {};
    for (const r of results) { const c = (byCat[r.q.cat] ||= { ok: 0, n: 0 }); c.n++; c.ok += r.ok; }
    const wrong = results.filter((r) => !r.ok);
    mount(app, 
      h('p.kicker', {}, 'Resultado'),
      h('p.quiz__score', {}, [`${ok}`, h('small', {}, ` / ${n} · ${Math.round(pct * 100)}%`)]),
      h('h3', {}, rk.titulo),
      h('p.muted', {}, rk.texto + (record ? ' Novo recorde para esta combinação de temas e nível.' : '')),
      h('div.quiz__break', {}, Object.entries(byCat).map(([c, v]) => h('div', {}, [h('span.mono', {}, CATS[c]), `${v.ok} de ${v.n}`]))),
      wrong.length ? h('h4.dlg__h', {}, 'Para revisar') : h('p', {}, 'Nenhum erro. Tente o nível Brutal com 20 perguntas.'),
      wrong.length ? h('ul.review', {}, wrong.map((r) => h('li', {}, [h('p', { style: { margin: '0 0 .2rem' } }, r.q.q), 'Certo: ', h('em', {}, answerText(r.q)), h('p.muted', { style: { margin: '.2rem 0 0', fontSize: '.86rem' } }, r.q.exp)]))) : null,
      h('div.q__actions', {}, [h('button.btn.btn--solid', { onclick: start }, 'Nova rodada igual'), h('button.btn', { onclick: setup }, 'Mudar temas')]),
    );
    app.scrollIntoView({ block: 'start' });
  }

  // atalhos: 1–8 escolhem, Enter responde/avança
  app.addEventListener('keydown', (e) => {
    if (!cur || e.target.tagName === 'INPUT' || e.altKey || e.ctrlKey || e.metaKey) return;
    const q = cur.q;
    const k = parseInt(e.key, 10) - 1;
    if (!cur.done && k >= 0 && k < (q.opts?.length || 0) && (q.tipo === 'mcq' || q.tipo === 'multi')) {
      $$('.opt', app)[k]?.click();
      e.preventDefault();
    }
  });

  setup();
}
