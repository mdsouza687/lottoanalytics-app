// Idiomas: pt-BR (base), en-US, en-GB (derivado do en-US), es-ES, it-IT.
// Os textos vêm do app atual (scripts/extrair-i18n.mjs) + os textos novos da v7 (src/i18n/v7.js).
import ptBR from '../i18n/pt-BR.json';
import enUS from '../i18n/en-US.json';
import esES from '../i18n/es-ES.json';
import itIT from '../i18n/it-IT.json';
import enGB from '../i18n/en-GB.json';
import { V7 } from '../i18n/v7.js';
import { paraBritanico } from './britanico.js';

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

// en-GB sem texto próprio: o en-US convertido para o britânico (com cache)
const _gb = new Map();
function britanico(chave, s) { if (!_gb.has(chave)) _gb.set(chave, paraBritanico(s)); return _gb.get(chave); }

/** Texto traduzido. Ordem: idioma → en-US (para en-GB) → pt-BR → a própria chave. */
export function t(chave, vars) {
  let s = busca(atual, chave);
  if (s == null && atual === 'en-GB') { s = busca('en-US', chave); if (s != null) s = britanico(chave, s); }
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
// O navegador, em espanhol e italiano, escreveria "117,00 BRL"; o app, os documentos e os manuais usam sempre "R$ 117,00".
export function moeda(v, codigoMoeda = 'BRL') {
  return new Intl.NumberFormat(codigoMoeda === 'BRL' && (atual === 'es-ES' || atual === 'it-IT') ? 'pt-BR' : atual, { style: 'currency', currency: codigoMoeda }).format(v || 0);
}

/** Número com a vírgula ou o ponto do idioma: decimal(12.5) → "12,5" ou "12.5"; com casas fixas: decimal(3, 2) → "3,00". */
export function decimal(v, casas) {
  const n = Number(v);
  if (v == null || v === '' || !Number.isFinite(n)) return String(v ?? '');
  return n.toLocaleString(atual, casas == null ? { maximumFractionDigits: 2 } : { minimumFractionDigits: casas, maximumFractionDigits: casas });
}

// Faixas de prêmio vêm da Caixa em português ("6 acertos", "5 acertos + 1 ou nenhum trevo", "Time do Coração"…):
// em outro idioma, traduz na hora de mostrar (os dados e as contas continuam em português).
const FAIXA_TR = {
  en: { acertos: n => n + (n === '1' ? ' match' : ' matches'), trevos: n => n + ' clovers', trevo: '1 clover', nenhum: '1 or no clover', time: 'Favorite Team', mes: 'Lucky Month' },
  es: { acertos: n => n + (n === '1' ? ' acierto' : ' aciertos'), trevos: n => n + ' tréboles', trevo: '1 trébol', nenhum: '1 o ningún trébol', time: 'Equipo del Corazón', mes: 'Mes de la Suerte' },
  it: { acertos: n => n + (n === '1' ? ' punto' : ' punti'), trevos: n => n + ' trifogli', trevo: '1 trifoglio', nenhum: '1 o nessun trifoglio', time: 'Squadra del Cuore', mes: 'Mese della Fortuna' },
};
export function traduzirFaixa(desc) {
  const tr = FAIXA_TR[String(idiomaAtual()).slice(0, 2)];
  if (!tr || !desc) return desc;
  return String(desc)
    .replace(/1 ou nenhum trevo/gi, tr.nenhum)
    .replace(/(\d+) trevos/gi, (m, n) => tr.trevos(n))
    .replace(/\b1 trevo\b/gi, tr.trevo)
    .replace(/(\d+) acertos?/gi, (m, n) => tr.acertos(n))
    .replace(/time do cora[çc][ãa]o/gi, tr.time)
    .replace(/m[êe]s da sorte/gi, tr.mes);
}

// Memória de cálculo do relatório (gravada pelo servidor em português): traduz na hora de mostrar.
const MEM_TR = {
  en: (c, p, pct, modo, tx) => `${c} share${c === '1' ? '' : 's'} of ${p} paid · ${pct}% of the prize (${modo === 'manual' ? 'manual' : 'automatic'})` + (tx ? ` · ${tx}% administration fee already deducted from the gross prize` : ''),
  es: (c, p, pct, modo, tx) => `${c} cuota${c === '1' ? '' : 's'} de ${p} pagadas · ${pct}% del premio (${modo === 'manual' ? 'manual' : 'automático'})` + (tx ? ` · tasa administrativa del ${tx}% ya descontada del premio bruto` : ''),
  it: (c, p, pct, modo, tx) => `${c} quot${c === '1' ? 'a' : 'e'} su ${p} pagate · ${pct}% del premio (${modo === 'manual' ? 'manuale' : 'automatico'})` + (tx ? ` · commissione amministrativa del ${tx}% già detratta dal premio lordo` : ''),
};
export function traduzirMemoria(s) {
  const tr = MEM_TR[String(idiomaAtual()).slice(0, 2)];
  const m = tr && /^(\d+) cotas? de (\d+) pagas · ([\d.,]+)% do prêmio \((automático|manual)\)(?: · taxa administrativa de ([\d.,]+)% já descontada do prêmio bruto)?$/.exec(String(s || '').trim());
  if (!m) return idiomaAtual() === 'pt-BR' ? String(s || '').replace(/(\d)\.(\d+)%/g, '$1,$2%') : s;
  const n = x => x && (idiomaAtual().startsWith('en') ? x.replace(',', '.') : x.replace('.', ','));
  return tr(m[1], m[2], n(m[3]), m[4], n(m[5]));
}

// Valores que chegam prontos em português ("US$ 20,9 Milhões", "R$ 16.000.000,00"): traduz a palavra e, em inglês, troca os
// separadores (16,000,000.00). Só para mostrar, e uma vez só: o texto já em inglês não pode passar de novo por aqui.
const VALOR_TR = {
  en: [[/\d{1,3}(?:\.\d{3})+(?:,\d+)?|\d+,\d+/g, n => n.replace(/[.,]/g, c => (c === '.' ? ',' : '.'))], [/milh(ões|ão)/gi, 'Million'], [/bilh(ões|ão)/gi, 'Billion']],
  es: [[/milhões/gi, 'Millones'], [/milhão/gi, 'Millón'], [/bilhões/gi, 'Mil Millones'], [/bilhão/gi, 'Mil Millones']],
  it: [[/milhões/gi, 'Milioni'], [/milhão/gi, 'Milione'], [/bilhões/gi, 'Miliardi'], [/bilhão/gi, 'Miliardo']],
};
export function traduzirValor(s) {
  const tr = VALOR_TR[String(idiomaAtual()).slice(0, 2)];
  if (!tr || s == null) return s;
  let v = String(s); for (const [re, novo] of tr) v = v.replace(re, novo); return v;
}
