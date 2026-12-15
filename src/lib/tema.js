// Cores derivadas do ícone oficial (aprovado em 08/12/2026):
//  claro  = moeda marinho (#272e3e) como base + dourado (#face4b) nos destaques (ajustes em base.css);
//  escuro = gerado do dourado do ícone (#face4b, variante fidelity): fundo quase-preto quente, creme e dourado.
export const PALETA = {
  light: { cor: '#272e3e', variante: 'tonal-spot', barra: '#272e3e' },
  dark: { cor: '#face4b', variante: 'fidelity', barra: '#16130b' }
};
const ouvintes = new Set();

export function temaAtual() { return document.documentElement.dataset.s === 'dark' ? 'dark' : 'light'; }

export function definirTema(s) {
  const v = s === 'dark' ? 'dark' : 'light';
  document.documentElement.dataset.s = v;
  try { localStorage.setItem('la7_tema', v); } catch (e) {}
  const meta = document.querySelector('meta[name=theme-color]');
  if (meta) meta.content = PALETA[v].barra;
  ouvintes.forEach(f => f(v));
}

export function aoMudarTema(f) { ouvintes.add(f); return () => ouvintes.delete(f); }

export function iniciarTema() {
  let s = null;
  try { s = localStorage.getItem('la7_tema'); } catch (e) {}
  if (s !== 'dark' && s !== 'light') s = 'light'; // padrão: tema claro (pedido de 15/12/2026); quem já escolheu o escuro mantém
  definirTema(s);
}
