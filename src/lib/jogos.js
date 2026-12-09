// Regras de jogos do app ativo (configuração das loterias, custo, validação, teimosinha, concurso vigente, aviso de
// aposta acima do mínimo, motor de geração) — copiadas por `scripts/extrair-legado.mjs jogos` para src/legado/jogos.js
// e carregadas sob demanda. As telas do app novo chamam estas funções; as regras ficam idênticas às do ativo.
import { t, idiomaAtual } from './i18n.js';
import { sb } from './supabase.js';
import { aviso, confirmar, alertar } from './avisos.js';

let L = null;
/** Carrega (uma vez) e devolve as regras do app ativo. */
export async function regras() {
  if (L) return L;
  const { instalarJogos } = await import('../legado/jogos.js');
  L = instalarJogos({
    t, sb, toast: m => aviso(String(m).replace(/<[^>]+>/g, '')), laConfirm: confirmar, laAlerta: alertar, _idiomaAtual: idiomaAtual,
    SUPABASE_CONFIG: { url: import.meta.env.VITE_SUPABASE_URL, key: import.meta.env.VITE_SUPABASE_KEY }, versao: __VERSAO__
  });
  return L;
}
/** Regras já carregadas (use depois de `await regras()`). */
export const R = () => L;

export const MOTORES = ['normal', 'urna', 'crypto', 'seed', 'score', 'ia'];
export const QTDS_SURPRESINHA = [1, 2, 3, 4, 5, 6, 8, 10, 15, 20, 30, 50, 100];

/** Embaralhador do motor (cópia de _ijSurpShuffle). Devolve { shuf, semente } — a semente usada quando vazia. */
function embaralhador(motor, semente) {
  if (motor === 'crypto') return { shuf: L._shuffleCryptoPWA, semente };
  if (motor === 'seed') {
    let tx = String(semente || '').trim();
    if (!tx) tx = String(Math.floor(Math.random() * 1e9));
    const nm = /^-?\d+$/.test(tx) ? (parseInt(tx) >>> 0) : L._seedFromStringPWA(tx);
    const rng = L._mulberry32PWA(nm);
    return { shuf: a => L._shuffleSeededPWA(a, rng), semente: tx };
  }
  return { shuf: L._shuffleArr, semente };
}

/** Gera `qty` jogos da Surpresinha (cópia de _ijSurpGerarJogos). Devolve { jogos, semente }. */
export async function gerarSurpresinha(loteria, numDez, qty, motor, semente) {
  const cfg = L.LOTERIA_CFG_PWA[loteria];
  const e = embaralhador(motor, semente), shuf = e.shuf;
  let sorteados = new Set(), filtros = null, jogos = null;
  if (motor === 'normal' || motor === 'score' || motor === 'ia') {
    try { sorteados = await L._gjObterSorteadosCacheadoPWA(loteria); filtros = await L._gjCalcFiltrosEstatCacheadoPWA(loteria, '24', numDez); }
    catch (er) { sorteados = new Set(); filtros = null; }
  }
  try {
    if (motor === 'normal' && filtros) jogos = L._gjGerarEstatPWA(loteria, numDez, [], [], qty, filtros, sorteados);
    else if (motor === 'score' && filtros && filtros.scoreGlobalPorNum) {
      const rk = L._calcularScoreRankingPWA(loteria, filtros, [], cfg.min + 8);
      if (rk && rk.topDez.length >= numDez) jogos = L._topCombosPWA(rk.topDez, qty, numDez, [], filtros);
    } else if (motor === 'ia') {
      const h = L._gjHistoricoDoCachePWA(); if (h.length) jogos = L._gerarComIAPWA(loteria, numDez, [], [], qty, h, sorteados);
    }
  } catch (er) { jogos = null; }
  if (!jogos || !jogos.length) jogos = L._gjGerarUrna(loteria, numDez, [], [], qty, (motor === 'crypto' || motor === 'seed') ? shuf : L._shuffleArr, sorteados);
  if (!jogos) return { jogos: [], semente: e.semente };
  return {
    semente: e.semente,
    jogos: jogos.map(j => ({ numeros: Array.from(j), ssCols: j._ssCols || null, extras: L._gjSortearExtras(loteria, shuf), trevos: L._gjSortearTrevos(cfg, shuf) }))
  };
}

/** Concurso vigente (número) da loteria, ou null. */
export async function concursoVigente(loteria) {
  try { const v = await L._concursoVigenteCachePWA(loteria); return v && v.concursoNum ? Number(v.concursoNum) : null; } catch (e) { return null; }
}

/** Cor da loteria (volante e bolinhas), como no app ativo. */
export const corLoteria = l => (L.LOTERIA_COR[l] && L.LOTERIA_COR[l].bg) || '#3a9b4e';
