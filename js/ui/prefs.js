// Preferências (movimento, tema, texto, som) salvas no navegador.
import { $$, segmented } from './dom.js';

const KEY = 'crina:prefs';
export const prefs = { motion: 'auto', theme: 'auto', text: 'n', sound: 'off' };

export function loadPrefs() {
  try { Object.assign(prefs, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { /* sem storage */ }
  return prefs;
}

function apply() {
  const r = document.documentElement;
  r.dataset.theme = prefs.theme;
  r.dataset.text = prefs.text;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  r.dataset.motion = prefs.motion === 'auto' ? (reduce ? 'reduced' : 'full') : prefs.motion;
  document.dispatchEvent(new CustomEvent('crina:motion'));
  document.dispatchEvent(new CustomEvent('crina:theme'));
}

export function initPrefs() {
  loadPrefs();
  apply();
  for (const group of $$('[data-pref]')) {
    const key = group.dataset.pref;
    segmented(group, {
      value: prefs[key],
      onChange: (v) => {
        prefs[key] = v;
        try { localStorage.setItem(KEY, JSON.stringify(prefs)); } catch (e) { /* ok */ }
        apply();
      },
    });
  }
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', apply);
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => document.dispatchEvent(new CustomEvent('crina:theme')));
}
