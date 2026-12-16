// Dois temas (decisão de 16/12/2026): claro e escuro, cores do Figma em styles/tokens.css.
// A pessoa escolhe no Perfil: claro, escuro ou automático (segue o sistema).
export const PALETA = {
  light: { cor: '#13203B', variante: 'tonal-spot', barra: '#0F1D38' },
  dark: { cor: '#E7B64C', variante: 'tonal-spot', barra: '#21386A' }
};
const ouvintes = new Set();
const sistema = typeof matchMedia === 'function' ? matchMedia('(prefers-color-scheme: dark)') : null;
let preferencia = 'light';

export function temaAtual() { return document.documentElement.dataset.s === 'dark' ? 'dark' : 'light'; }
export function preferenciaTema() { return preferencia; }

function aplicar() {
  const v = preferencia === 'auto' ? (sistema && sistema.matches ? 'dark' : 'light') : preferencia;
  document.documentElement.dataset.s = v;
  const meta = document.querySelector('meta[name=theme-color]');
  if (meta) meta.content = PALETA[v].barra;
  ouvintes.forEach(f => f(v));
}

export function definirTema(s) {
  preferencia = s === 'dark' || s === 'auto' ? s : 'light';
  try { localStorage.setItem('la7_tema', preferencia); } catch (e) {}
  aplicar();
}

export function aoMudarTema(f) { ouvintes.add(f); return () => ouvintes.delete(f); }

export function iniciarTema() {
  let s = null;
  try { s = localStorage.getItem('la7_tema'); } catch (e) {}
  preferencia = s === 'dark' || s === 'auto' ? s : 'light'; // padrão: claro; quem já escolheu mantém
  if (sistema) sistema.addEventListener('change', () => { if (preferencia === 'auto') aplicar(); });
  aplicar();
}
