import { LitElement, html } from 'lit';
import { t, idiomaAtual, traduzirValor } from '../lib/i18n.js';
import { sb } from '../lib/supabase.js';
import { ir } from '../lib/rotas.js';
import { nomeLoteria } from '../lib/loterias.js';
import { parseDataBR } from '../lib/semanas.js';
import { rico } from '../lib/texto.js';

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
  if (b.proxData && b.proxNum && b.proxData >= h) { cur = b.proxData; num = b.proxNum; out.push({ data: cur, num, est: b.est, cash: b.cash }); }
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

let cacheBase = null, cacheEm = 0;
/** Último e próximo concurso, prêmio estimado e se acumulou, por loteria (cache de 5 min). */
export async function base() {
  if (cacheBase && Date.now() - cacheEm < 300000) return cacheBase;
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
    out[x.loteria] = { ultNum: parseInt(d.numero, 10) || 0, ultData: parseDataBR(d.dataApuracao), proxNum: parseInt(d.numeroConcursoProximo, 10) || 0, proxData: parseDataBR(d.dataProximoConcurso), est: est > 0 ? est : null, acumulou: !!d.acumulado };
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
    if (!this._dados) return html`<div class="centro"><m3e-loading-indicator></m3e-loading-indicator></div>`;
    const S = this._dados, hT = S.hoje.getTime();
    const sel = S.dias.find(d => d.chave === this._sel) || S.dias.find(d => d.data.getTime() === hT) || S.dias[0];
    return html`
      <div class="tela" style="max-width:760px">
        <header><h1>${t('agenda.titulo')}</h1><p class="meta">${S.seg.toLocaleDateString(loc, { day: 'numeric', month: 'short' })} — ${S.dom.toLocaleDateString(loc, { day: 'numeric', month: 'short', year: 'numeric' })}</p></header>
        ${!sel ? html`<div class="vazio"><span>${t('agenda.sem_sorteios')}</span></div>` : html`
          <div class="dias-agenda" role="tablist">
            ${S.dias.map(d => html`<button type="button" role="tab" class="dia-agenda ${d.chave === sel.chave ? 'sel' : ''} ${d.data.getTime() === hT ? 'hoje' : ''}"
              aria-label=${d.data.toLocaleDateString(loc, { weekday: 'long', day: 'numeric', month: 'long' })} @click=${() => { this._sel = d.chave; }}>
              <small>${d.data.toLocaleDateString(loc, { weekday: 'short' }).replace(/\./g, '').toUpperCase()}</small><b>${d.data.getDate()}</b></button>`)}
          </div>
          ${sel.feriado ? html`<div class="faixa warn"><m3e-icon name="warning"></m3e-icon><span>${t('agenda.feriado')}</span></div>` : ''}
          <div class="grade-agenda">
            ${sel.itens.map(it => { const p = premioCurto(it.est, it.k); return html`
              <button type="button" class="cartao-sorteio" title=${t('geral.ver_resultado_ultimo')} @click=${() => ir('/resultados/' + it.k)}>
                <span class="sorteio-loteria">${nomeLoteria(it.k)}</span>
                <b>${t('resultado.concurso_n', { n: it.num })}</b>
                ${AMERICANA[it.k] ? html`<span class="meta">${t('agenda.hora_ny')}</span>` : ''}
                ${p ? html`<span class="meta">${t('geral.premio_estimado')}</span><b class="num">${p}</b>` : ''}
                ${AMERICANA[it.k] && it.cash ? html`<span class="ok num">Cash ${traduzirValor(it.cash)}</span>` : ''}
              </button>`; })}
          </div>`}
        <div class="aviso-garantia" style="text-align:left;display:flex;gap:6px"><m3e-icon name="warning"></m3e-icon><span>${rico(t('agenda.aviso'))}</span></div>
        <div class="nav-semanas">
          ${this._semana > 0 ? html`<m3e-button variant="text" @click=${() => { this._semana--; this._montar(); }}><m3e-icon slot="icon" name="chevron_left"></m3e-icon>${t('agenda.semana_anterior')}</m3e-button>` : html`<span></span>`}
          ${this._semana < 3 ? html`<m3e-button variant="text" @click=${() => { this._semana++; this._montar(); }}>${t('agenda.proxima_semana')}<m3e-icon slot="trailing-icon" name="chevron_right"></m3e-icon></m3e-button>` : ''}
        </div>
      </div>`;
  }
}
customElements.define('la-agenda', LaAgenda);
