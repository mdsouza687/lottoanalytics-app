import { LitElement, html } from 'lit';
import { t, idiomaAtual, traduzirValor } from '../lib/i18n.js';
import { sb } from '../lib/supabase.js';
import { ir } from '../lib/rotas.js';
import { nomeLoteria } from '../lib/loterias.js';
import { parseDataBR } from '../lib/semanas.js';
import { rico } from '../lib/texto.js';
import { ultimoDeResultados } from '../lib/ultimo-resultado.js';
import { estiloLot, logoLoteria } from '../lib/jogos.js';
import { aguardandoResultado } from '../lib/aguardando.js';
import { iconeCab } from '../lib/cabecalho.js';
import { colunas } from '../lib/colunas.js';

// Agenda de sorteios, com as regras do app ativo (renderAgenda / _agSorteios / _agFeriado / _agPremio):
// a partir do último e do próximo concurso de cada loteria, projeta os sorteios da semana (as da Caixa pulam
// feriados nacionais, fixos e móveis pela Páscoa); dias em abas, aviso de feriado, prêmio estimado curto,
// "hora de Nova York" nas americanas (com Cash), 4 semanas para frente; tocar abre o resultado da loteria.
export const ORDEM = ['megasena', 'lotofacil', 'quina', 'lotomania', 'duplasena', 'diasorte', 'supersete', 'timemania', 'maismilionaria', 'powerball', 'megamillions'];
export const DIAS = { megasena: [2, 4, 0], lotofacil: [1, 2, 3, 4, 5, 0], quina: [1, 2, 3, 4, 5, 0], lotomania: [1, 3, 5], duplasena: [1, 3, 5],
  diasorte: [1, 2, 3, 4, 5, 0], supersete: [1, 3, 5], timemania: [2, 4, 0], maismilionaria: [3, 5], powerball: [1, 3, 6], megamillions: [2, 5] };
export const AMERICANA = { powerball: true, megamillions: true };
const dia = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const hoje = () => { const n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate()); };
const segunda = d => dia(d, d.getDay() === 0 ? -6 : 1 - d.getDay());
const chave = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
function pascoa(ano) {
  const a = ano % 19, b = Math.floor(ano / 100), c = ano % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3),
    h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  return new Date(ano, Math.floor((h + l - 7 * m + 114) / 31) - 1, ((h + l - 7 * m + 114) % 31) + 1);
}
export function feriado(d) {
  const m = d.getMonth() + 1, x = d.getDate();
  if ([[4, 21], [5, 1], [9, 7], [10, 12], [11, 2], [11, 15], [11, 20], [12, 25]].some(f => f[0] === m && f[1] === x)) return true;
  const p = pascoa(d.getFullYear());
  return [-48, -47, -2, 60].some(n => dia(p, n).getTime() === d.getTime());
}
const proximo = (d, dias, pulaFeriado) => { let x = d; for (let i = 0; i < 20; i++) { x = dia(x, 1); if (dias.includes(x.getDay()) && !(pulaFeriado && feriado(x))) return x; } return x; };

function sorteios(k, b, h, fim) {
  const dias = DIAS[k], out = [], br = !AMERICANA[k];
  let cur, num;
  if (b.proxData && b.proxNum && b.proxData >= h) {
    cur = b.proxData; num = b.proxNum; out.push({ data: cur, num, est: b.est, cash: b.cash });
    // Sorteio ANTECIPADO pela Caixa (ex.: o de domingo feito no sábado 19/12/2026): a data oficial vem antes do próximo dia regular da
    // tabela e ocupa o lugar dele. A projeção continua a partir desse dia regular, senão ele reaparecia como um sorteio que não existe.
    if (b.ultData) { const reg = proximo(b.ultData, dias, false); if (cur < reg) cur = reg; }
  }
  else if (b.ultData && b.ultNum) { cur = b.ultData; num = b.ultNum; let g = 0; do { cur = proximo(cur, dias, br); num++; } while (cur < h && ++g < 400); out.push({ data: cur, num, est: b.est, cash: b.cash }); }
  else return out;
  for (let i = 0; i < 60; i++) { cur = proximo(cur, dias, br); num++; if (cur > fim) break; out.push({ data: cur, num, est: null }); }
  return out.filter(s => s.data <= fim);
}

export function premioCurto(est, k) {
  if (AMERICANA[k]) return typeof est === 'string' ? traduzirValor(est) : '';
  const v = Number(est); if (!(v > 0)) return '';
  const f = x => x.toLocaleString(idiomaAtual(), { maximumFractionDigits: 1 });
  if (v >= 1e9) return t(Math.round(v / 1e8) / 10 < 2 ? 'agenda.valor_bi_um' : 'agenda.valor_bi', { v: f(v / 1e9) });
  if (v >= 1e6) return t(Math.round(v / 1e5) / 10 < 2 ? 'agenda.valor_mi_um' : 'agenda.valor_mi', { v: f(v / 1e6) });
  return t('agenda.valor_mil', { v: f(v / 1e3) });
}

/** "Aguardando resultado" de uma loteria, a partir da base (carrossel da Página Inicial e cartões de prêmio estimado). */
export function esperaResultado(l, b, ultISO = b && ((b.ult && b.ult.d) || (b.ultData ? chave(b.ultData) : null)), agora = new Date()) {
  if (!b) return { aguardando: false, dataSorteio: null };
  return aguardandoResultado({ americana: !!AMERICANA[l], dias: DIAS[l], proxData: b.proxData, ultISO: ultISO || null, feriado }, agora);
}

let cacheBase = null, cacheEm = 0, emVoo = null;
/** Último e próximo concurso, prêmio estimado, se acumulou e o último resultado já pronto para o carrossel (`ult`), por loteria
 *  (cache de 5 min; `forcar` ignora o cache — usado enquanto se espera um resultado). Chamadas ao mesmo tempo dividem a mesma busca. */
export function base(forcar = false) {
  if (!forcar && cacheBase && Date.now() - cacheEm < 300000) return Promise.resolve(cacheBase);
  if (emVoo) return emVoo;
  emVoo = buscarBase().finally(() => { emVoo = null; });
  return emVoo;
}
async function buscarBase() {
  const [br, us] = await Promise.all([sb.from('resultados').select('loteria,dados'), sb.from('us_jackpots').select('loteria,jackpot,cash')]);
  if (br.error) throw br.error;
  const out = {};
  (br.data || []).forEach(x => {
    if (!DIAS[x.loteria]) return;
    const d = Object.assign({}, x.dados || {});
    if (d.numero == null && d.concurso != null) d.numero = d.concurso;
    if (!d.dataApuracao && d.data) d.dataApuracao = d.data;
    if (d.numeroConcursoProximo == null && d.proximoConcurso != null) d.numeroConcursoProximo = d.proximoConcurso;
    const est = Number(d.valorEstimadoProximoConcurso);
    out[x.loteria] = { ultNum: parseInt(d.numero, 10) || 0, ultData: parseDataBR(d.dataApuracao), proxNum: parseInt(d.numeroConcursoProximo, 10) || 0, proxData: parseDataBR(d.dataProximoConcurso), est: est > 0 ? est : null, acumulou: !!d.acumulado, ult: ultimoDeResultados(x.dados) };
  });
  (us.data || []).forEach(x => { if (out[x.loteria]) { out[x.loteria].est = x.jackpot || null; out[x.loteria].cash = x.cash || null; } });
  cacheBase = out; cacheEm = Date.now();
  return out;
}

class LaAgenda extends LitElement {
  static properties = { _semana: { state: true }, _dados: { state: true }, _sel: { state: true }, _erro: { state: true } };
  createRenderRoot() { return this; }
  constructor() { super(); this._semana = 0; }
  connectedCallback() { super.connectedCallback(); this._montar(); }

  async _montar() {
    this._erro = false; this._dados = null; this._sel = null;
    try {
      const b = await base(), h = hoje(), seg = dia(segunda(h), 7 * this._semana), dom = dia(seg, 6), ini = this._semana === 0 ? h : seg, por = {};
      ORDEM.forEach(k => { if (!b[k]) return; sorteios(k, b[k], h, dom).forEach(s => { if (s.data < ini || s.data > dom) return; (por[chave(s.data)] = por[chave(s.data)] || []).push({ k, ...s }); }); });
      const dias = [];
      for (let d = ini; d <= dom; d = dia(d, 1)) { const c = chave(d), f = feriado(d); if (por[c] || f) dias.push({ data: d, chave: c, itens: por[c] || [], feriado: f }); }
      this._dados = { seg, dom, dias, hoje: h };
    } catch (e) { this._erro = true; }
  }

  render() {
    const loc = idiomaAtual();
    if (this._erro) return html`<div class="tela"><div class="erro" role="alert"><span>${t('agenda.sem_dados')}</span><m3e-button variant="outlined" @click=${() => this._montar()}>${t('geral.tentar_de_novo')}</m3e-button></div></div>`;
    if (!this._dados) return html`<div class="ag"><div class="la-esqueleto" style="height:260px"></div></div>`;
    const S = this._dados, hT = S.hoje.getTime();
    const sem = this._semana;
    const sel = S.dias.find(d => d.chave === this._sel) || S.dias.find(d => d.data.getTime() === hT) || S.dias[0];
    const abrev = d => d.data.toLocaleDateString(loc, { weekday: 'short' }).replace(/\./g, '').toUpperCase();
    return html`
      <div class="ag">
        <header class="la-cab">${iconeCab('calendar_month')}<div><h1>${t('agenda.titulo')}</h1><p>${S.seg.toLocaleDateString(loc, { day: 'numeric', month: 'short' })} — ${S.dom.toLocaleDateString(loc, { day: 'numeric', month: 'short', year: 'numeric' })}</p></div>
          <div class="la-cab-acoes">
            <button type="button" class="la-btn" ?disabled=${sem <= 0} @click=${() => { this._semana--; this._montar(); }}><m3e-icon name="chevron_left"></m3e-icon>${t('agenda.semana_anterior')}</button>
            <button type="button" class="la-btn" ?disabled=${sem >= 3} @click=${() => { this._semana++; this._montar(); }}>${t('agenda.proxima_semana')}<m3e-icon name="chevron_right"></m3e-icon></button>
          </div></header>
        ${!sel ? html`<div class="la-cartao la-vazio"><span>${t('agenda.sem_sorteios')}</span></div>` : html`
          <section class="la-cartao ag-cartao">
            <div class="la-abas ag-dias" role="tablist">${S.dias.map(d => html`
              <button type="button" role="tab" aria-selected=${d === sel} class="${d === sel ? 'on' : ''} ${d.data.getTime() === hT ? 'hoje' : ''}"
                aria-label=${d.data.toLocaleDateString(loc, { weekday: 'long', day: 'numeric', month: 'long' })} @click=${() => { this._sel = d.chave; }}>
                <span>${abrev(d)}</span><b>${d.data.getDate()}</b></button>`)}</div>
            <div class="la-secao-cab ag-titulo"><h2>${sel.data.toLocaleDateString(loc, { weekday: 'long', day: 'numeric', month: 'long' })}</h2></div>
            ${sel.feriado ? html`<div class="ac-nota"><m3e-icon name="warning" aria-hidden="true"></m3e-icon><span>${t('agenda.feriado')}</span></div>` : ''}
            <div class="ag-grade em-colunas" style=${colunas(sel.itens.length, 6, 4)} role="tabpanel">${sel.itens.map(it => { const p = premioCurto(it.est, it.k); const logo = logoLoteria(it.k); return html`
              <button type="button" class="ag-sorteio" style=${estiloLot(it.k)} title=${t('geral.ver_resultado_ultimo')} @click=${() => ir('/resultado/' + it.k)}>
                <span class="ag-l1">${logo ? html`<span class="la-chip-lot"><img src=${logo} alt=${nomeLoteria(it.k)} height="20"></span>` : html`<span class="la-selo">${nomeLoteria(it.k)}</span>`}
                  <span class="ag-conc">${t('resultado.concurso_n', { n: it.num })}</span></span>
                <span class="ag-l2">${p ? html`${String(t('geral.premio_estimado')).replace(/<[^>]+>/g, '').replace(/:\s*$/, '')}: <b class="num">${p}</b>` : ''}${AMERICANA[it.k] ? html` <span class="ag-nota">${t('agenda.hora_ny')}${it.cash ? ' · Cash ' + traduzirValor(it.cash) : ''}</span>` : ''}</span>
              </button>`; })}</div>
          </section>`}
        <p class="la-linha-sub" style="white-space:normal">${rico(t('agenda.aviso'))}</p>
      </div>`;
  }
}
customElements.define('la-agenda', LaAgenda);
