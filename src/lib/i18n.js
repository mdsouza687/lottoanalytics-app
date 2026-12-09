// Idiomas: pt-BR (base), en-US, en-GB (derivado do en-US), es-ES, it-IT.
// Os textos vêm do app atual (scripts/extrair-i18n.mjs) + os textos novos da v7 (src/i18n/v7.js).
import ptBR from '../i18n/pt-BR.json';
import enUS from '../i18n/en-US.json';
import esES from '../i18n/es-ES.json';
import itIT from '../i18n/it-IT.json';
import enGB from '../i18n/en-GB.json';
import { V7 } from '../i18n/v7.js';

export const IDIOMAS = [
  { codigo: 'pt-BR', rotulo: 'Português (Brasil)' },
  { codigo: 'en-US', rotulo: 'English (US)' },
  { codigo: 'en-GB', rotulo: 'English (UK)' },
  { codigo: 'es-ES', rotulo: 'Español' },
  { codigo: 'it-IT', rotulo: 'Italiano' }
];

const BASE = { 'pt-BR': ptBR, 'en-US': enUS, 'en-GB': enGB, 'es-ES': esES, 'it-IT': itIT };
let atual = 'pt-BR';
const ouvintes = new Set();

function detectar() {
  try { const s = localStorage.getItem('la7_idioma'); if (s && IDIOMAS.some(i => i.codigo === s)) return s; } catch (e) {}
  const nav = (navigator.language || 'pt-BR');
  if (nav.startsWith('pt')) return 'pt-BR';
  if (nav === 'en-GB') return 'en-GB';
  if (nav.startsWith('en')) return 'en-US';
  if (nav.startsWith('es')) return 'es-ES';
  if (nav.startsWith('it')) return 'it-IT';
  return 'pt-BR';
}

function busca(idioma, chave) {
  const v7 = V7[idioma] && V7[idioma][chave];
  if (v7 != null) return v7;
  const b = BASE[idioma] && BASE[idioma][chave];
  if (b != null) return b;
  return null;
}

/** Texto traduzido. Ordem: idioma → en-US (para en-GB) → pt-BR → a própria chave. */
export function t(chave, vars) {
  let s = busca(atual, chave);
  if (s == null && atual === 'en-GB') s = busca('en-US', chave);
  if (s == null) s = busca('pt-BR', chave);
  if (s == null) s = chave;
  if (vars) s = s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] != null ? vars[k] : m));
  return s;
}

export function idiomaAtual() { return atual; }

export function definirIdioma(codigo) {
  atual = codigo;
  document.documentElement.lang = codigo;
  try { localStorage.setItem('la7_idioma', codigo); } catch (e) {}
  ouvintes.forEach(f => f(codigo));
}

export function aoMudarIdioma(f) { ouvintes.add(f); return () => ouvintes.delete(f); }

export function iniciarIdioma() { definirIdioma(detectar()); }

/** Valor em moeda conforme o idioma (BRL por padrão). */
export function moeda(v, codigoMoeda = 'BRL') {
  return new Intl.NumberFormat(atual === 'en-GB' ? 'en-GB' : atual, { style: 'currency', currency: codigoMoeda }).format(v || 0);
}
