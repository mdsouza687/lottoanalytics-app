// Regras de jogos do app ativo (configuração das loterias, custo, validação, teimosinha, concurso vigente, aviso de
// aposta acima do mínimo, motor de geração) — copiadas por `scripts/extrair-legado.mjs jogos` para src/legado/jogos.js
// e carregadas sob demanda. As telas do app novo chamam estas funções; as regras ficam idênticas às do ativo.
import { t, idiomaAtual, traduzirValor } from './i18n.js';
import { sb } from './supabase.js';
import { aviso, confirmar, alertar } from './avisos.js';
import { todosOsSorteios } from './base-sorteios.js';
import { LOTERIA_DO_SORTEIO, SORTEIOS_ESPECIAIS, CONCURSOS_ESPECIAIS, CONCURSOS_ESPECIAIS_DATA, proximoEspecialConhecido } from './especiais.js';

let L = null;
/** Carrega (uma vez) e devolve as regras do app ativo. */
export async function regras() {
  if (L) return L;
  const { instalarJogos } = await import('../legado/jogos.js');
  L = instalarJogos({
    t, sb, toast: m => aviso(String(m).replace(/<[^>]+>/g, '')), laConfirm: confirmar, laAlerta: alertar, _idiomaAtual: idiomaAtual,
    SUPABASE_CONFIG: { url: import.meta.env.VITE_SUPABASE_URL, key: import.meta.env.VITE_SUPABASE_KEY }, versao: __VERSAO__,
    todosOsSorteios: loteria => todosOsSorteios(loteria, L)
  });
  // Valores que estas funções devolvem prontos ("R$ 1.234,56"): em inglês saem com os separadores do idioma; nos outros, iguais.
  const { _fmtBRL, _bMoney, _bMoneyLot } = L;
  L._fmtBRL = v => traduzirValor(_fmtBRL(v));
  L._bMoney = v => traduzirValor(_bMoney(v));
  L._bMoneyLot = (l, v) => { const s = _bMoneyLot(l, v); return s.startsWith('US$') ? s : traduzirValor(s); };
  return L;
}
/** Regras já carregadas (use depois de `await regras()`). */
export const R = () => L;

/** Base "só sorteios especiais" (Desktop 6.2.1: opção ⭐ da base estatística): só existe nas loterias que têm sorteio especial
 *  (Mega da Virada, Quina de São João, Lotofácil da Independência, Dupla Sena de Páscoa). Devolve o texto da opção ou null. */
export function rotuloBaseEspecial(loteria) {
  const s = SORTEIOS_ESPECIAIS.find(x => x.loteria === loteria);
  return s && CONCURSOS_ESPECIAIS[loteria] ? '⭐ ' + t('boloes.sorteio_' + s.valor) : null;
}
/** Histórico da base escolhida, sempre da lista completa guardada no aparelho (base-sorteios.js). 'especial' = só os sorteios
 *  especiais já realizados da loteria (Mega da Virada, Quina de São João etc.); as demais = os últimos N ou todos. */
export async function historicoDaBase(loteria, base) {
  const LL = L || await regras();
  if (base === 'especial') {
    const esp = CONCURSOS_ESPECIAIS[loteria];
    return esp ? (await LL._historicoBuscarLotePWA(loteria, 3000)).filter(h => esp.has(h.concurso)) : [];
  }
  return LL._historicoBuscarLotePWA(loteria, base === 'historica' || base === '0' ? 3000 : parseInt(base, 10) || 12);
}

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

/** Jogos devolvidos por rpc_vincular_jogos_bolao sem a marca aguarda_bilhete ganham a marca. O servidor reaproveita o
 *  jogo que já estava em "salvos" (mesmas dezenas) sem atualizar o extras: sem isto o custo nunca entraria com o bilhete. */
export async function garantirAguardaBilhete(linhas) {
  for (const r of linhas || []) {
    if (!r || !r.id || (r.extras && r.extras.aguarda_bilhete)) continue;
    const { error } = await sb.from('jogos').update({ extras: Object.assign({}, r.extras || {}, { aguarda_bilhete: true }) }).eq('id', r.id);
    if (error) throw error;
  }
}

/** Jogos que já estão no bolão, por chave (loteria | concurso | dezenas | trevos): é o que o bilhete recebido atende.
 *  Substitui a _jogosDoBolaoPorChave do app antigo, que deixava a Aposta espelho de fora — o bilhete dela ficava solto (sem
 *  jogo e sem custo) e sobrava no bolão quando a rodada era excluída (Private Club, Dia de Sorte 1381, 24/12/2026). */
export async function jogosDoBolaoPorChave(bolaoId, itens) {
  const mapa = {}; if (!itens || !itens.length) return mapa;
  const lots = [...new Set(itens.map(i => i.loteria))], concs = [...new Set(itens.map(i => i.concurso_ref))];
  for (let de = 0; ; de += 1000) {
    const { data, error } = await sb.from('jogos').select('id,loteria,concurso_ref,numeros,trevos,extras,duplicata_num').eq('bolao_id', bolaoId)
      .is('deleted_at', null).in('loteria', lots).in('concurso_ref', concs).order('id').range(de, de + 999);
    if (error) throw error;
    (data || []).forEach(j => { if (!(j.duplicata_num || 0)) mapa[L._chaveJogoBilhete(j.loteria, j.concurso_ref, j.numeros, j.trevos)] = j; });
    if ((data || []).length < 1000) return mapa;
  }
}

/** Concurso vigente (número) da loteria, ou null. */
export async function concursoVigente(loteria) {
  try { const v = await L._concursoVigenteCachePWA(loteria); return v && v.concursoNum ? Number(v.concursoNum) : null; } catch (e) { return null; }
}

/** Concurso certo para vincular jogos a um bolão (igual ao Desktop 6.2.1, _proximoEspecialConhecido no vínculo):
 *  bolão de sorteio especial (Mega da Virada, Lotofácil da Independência…) trava no número e na data da edição especial,
 *  não no concurso do dia a dia. Devolve { num, data, especial }. Correção pedida em 12/12/2026 (bolão da Virada caiu no 3098). */
const _sorteioBolao = {};
export async function concursoDoBolao(bolaoId, loteria) {
  const Lr = await regras();
  let v = null; try { v = await Lr._concursoVigenteCachePWA(loteria); } catch (e) { /* sem resultado */ }
  const num = v && v.concursoNum ? Number(v.concursoNum) : null, data = v && v.concursoData && v.concursoData !== '—' ? v.concursoData : null;
  if (bolaoId) {
    if (!(bolaoId in _sorteioBolao)) {
      const r = await sb.rpc('rpc_bolao_sorteio', { p_bolao_id: bolaoId }).then(x => x, () => null); // participante também lê
      _sorteioBolao[bolaoId] = (r && !r.error && r.data) || 'normal';
    }
    const sorteio = _sorteioBolao[bolaoId];
    if (sorteio && sorteio !== 'normal' && LOTERIA_DO_SORTEIO[sorteio] === loteria) {
      const esp = proximoEspecialConhecido(loteria, num ? num - 1 : 0);
      if (esp) return { num: esp, data: (CONCURSOS_ESPECIAIS_DATA[loteria] || {})[esp] || null, especial: true };
    }
  }
  return { num, data, especial: false };
}

/** Cores das loterias = tokens do Figma (design/tokens-figma.json, coleção "Loterias"; 16/12/2026).
 *  base: cor da marca da loteria (igual nos dois temas); chip-fundo/chip-texto: mudam com o tema (styles/tokens.css). */
import TOKENS from '../../design/tokens-figma.json';
const SLUG = { megasena: 'mega-sena', lotofacil: 'lotofacil', quina: 'quina', lotomania: 'lotomania', duplasena: 'dupla-sena',
  timemania: 'timemania', diasorte: 'dia-de-sorte', supersete: 'super-sete', maismilionaria: 'mais-milionaria',
  powerball: 'powerball', megamillions: 'mega-millions' };
const tokenLot = l => SLUG[l] && TOKENS.Loterias[SLUG[l]];
// Antes das regras carregarem (primeiro desenho de uma tela), usa a cor padrão em vez de quebrar.
export const corLoteria = l => (tokenLot(l) && tokenLot(l).base[0]) || (L && L.LOTERIA_COR[l] && L.LOTERIA_COR[l].bg) || '#209869';

/** Cor do texto sobre a cor da loteria: escuro nas loterias de cor clara (Super Sete, Dia de Sorte…), branco nas demais. */
export function corTextoLoteria(l) {
  const h = corLoteria(l).replace('#', ''), n = parseInt(h.length === 3 ? h.split('').map(c => c + c).join('') : h, 16);
  const lin = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
  const lum = 0.2126 * lin((n >> 16) & 255) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255);
  return lum > 0.4 ? '#1d1b16' : '#ffffff';
}
/** Cor do número quando a bolinha é só contorno: o texto do chip da loteria (legível nos dois temas, spec 2.2). */
export const corNumeroLoteria = l => SLUG[l] ? `var(--la-lot-${SLUG[l]}-chip-texto)` : corLoteria(l);
/** Variáveis CSS da loteria para style="": --cor-lot (base), --cor-lot-txt (texto sobre a base), --cor-lot-num e
 *  --cor-lot-chip/--cor-lot-chip-txt (chip do Figma, mudam com o tema). */
export const estiloLot = l => '--cor-lot:' + corLoteria(l) + ';--cor-lot-txt:' + corTextoLoteria(l) + ';--cor-lot-num:' + corNumeroLoteria(l)
  + (SLUG[l] ? `;--cor-lot-claro:var(--la-lot-${SLUG[l]}-chip-texto);--cor-lot-chip:var(--la-lot-${SLUG[l]}-chip-fundo);--cor-lot-chip-txt:var(--la-lot-${SLUG[l]}-chip-texto)` : '');
/** Logo oficial da loteria (faixa 16:3 em public/loterias, spec 2.5). */
export const logoLoteria = l => SLUG[l] ? `./loterias/${l}.webp` : '';
