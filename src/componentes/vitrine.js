import { LitElement, html } from 'lit';
import { t, idiomaAtual, moeda } from '../lib/i18n.js';
import { nomeLoteria } from '../lib/loterias.js';
import { puro } from '../lib/texto.js';
import { regras, estiloLot } from '../lib/jogos.js';
import { historico } from '../lib/painel.js';
import { base, ORDEM, DIAS, AMERICANA } from '../telas/agenda.js';
import './marca.js';

// Vitrine da entrada em tela larga (web e Windows), ao lado do formulário de login: a marca e a frase do app, o seletor
// de loteria, o cartão da loteria escolhida com dados reais (prêmio estimado, acumulou, último resultado, próximo
// sorteio) e três benefícios. Os resultados são públicos, então aparecem antes do login — como o painel do Desktop,
// mas sem carrossel (decisões do usuário em 09/12).
const pad2 = n => String(n).padStart(2, '0');
const diaCurto = n => new Date(2024, 0, 7 + n).toLocaleDateString(idiomaAtual(), { weekday: 'short' }).replace('.', '');
const CHAVE_LOT = 'la7_painel_loteria';

class LaVitrine extends LitElement {
  static properties = { _lot: { state: true }, _base: { state: true }, _ult: { state: true }, _pronto: { state: true } };
  createRenderRoot() { return this; }
  constructor() {
    super();
    let l = null; try { l = localStorage.getItem(CHAVE_LOT); } catch (e) { /* ok */ }
    this._lot = ORDEM.includes(l) ? l : 'megasena';
  }
  async connectedCallback() {
    super.connectedCallback();
    await regras(); this._pronto = true;
    base().then(b => { this._base = b; }).catch(() => { this._base = {}; });
    this._carregar();
  }
  _escolher(l) { this._lot = l; try { localStorage.setItem(CHAVE_LOT, l); } catch (e) { /* ok */ } this._carregar(); }
  _carregar() {
    const l = this._lot; this._ult = undefined;
    historico(l, 1).then(h => { if (this._lot === l) this._ult = h[0] || null; }).catch(() => { if (this._lot === l) this._ult = null; });
  }

  _bolas(l, h) {
    if (l === 'supersete') return h.n.map((d, i) => html`<span class="ss-col"><small>${i + 1}</small><span class="bola lot">${d}</span></span>`);
    return html`${h.n.map(n => html`<span class="bola lot">${pad2(n)}</span>`)}
      ${h.t && h.t.length ? html`<span class="meta">${t('jogo.trevo_abrev')}</span>${h.t.map(n => html`<span class="bola trevo">${n}</span>`)}` : ''}
      ${h.x != null ? html`<span class="meta">+</span><span class="bola extra">${pad2(h.x)}</span>` : ''}
      ${h.mt ? html`<span class="chip-lot">${h.mt}</span>` : ''}`;
  }

  render() {
    const l = this._lot, b = this._base && this._base[l];
    const premio = b && b.est != null ? (AMERICANA[l] ? String(b.est) : moeda(b.est)) : '—';
    const prox = b && b.proxData ? b.proxData.toLocaleDateString(idiomaAtual(), { weekday: 'long', day: '2-digit', month: '2-digit' }) : '';
    const beneficios = [['insights', 'v7.vitrine.b4'], ['casino', 'v7.vitrine.b1'], ['groups', 'v7.vitrine.b2'], ['emoji_events', 'v7.vitrine.b3']];
    return html`
      <div class="vitrine">
        <div class="vitrine-marca"><la-marca></la-marca></div>
        ${!this._pronto ? '' : html`
        <div class="p-loterias" role="radiogroup" aria-label=${t('organizador.selecione_loteria')}>
          ${ORDEM.map(x => html`<button type="button" role="radio" aria-checked=${x === l ? 'true' : 'false'} class="p-pilula ${x === l ? 'on' : ''}"
            style=${estiloLot(x)} @click=${() => this._escolher(x)}>${nomeLoteria(x)}</button>`)}
        </div>
        <section class="vitrine-cartao" style=${estiloLot(l)}>
          <div class="p-resumo-nome"><span class="p-ponto"></span>${nomeLoteria(l)}
            ${b && b.acumulou ? html`<span class="tag warn p-acum"><m3e-icon name="local_fire_department"></m3e-icon>${puro(t('dash.acumulou'))}</span>` : ''}</div>
          <p class="p-lbl">${t('dash.premio_estimado')}</p>
          <p class="p-premio">${this._base ? premio : '…'}</p>
          <p class="meta">${prox ? t('dash.proximo', { data: prox }) + ' · ' : ''}${t('geral.sorteia_x', { dias: (DIAS[l] || []).map(diaCurto).join(', ') })}</p>
          ${this._ult ? html`<div class="p-ultimo"><p class="p-lbl">${t('v7.dash.ultimo_resultado', { n: this._ult.c })}</p>
            <span class="bolas">${this._bolas(l, this._ult)}</span></div>` : ''}
        </section>`}
        <ul class="vitrine-beneficios">
          ${beneficios.map(([ic, k]) => html`<li><span class="vb-ico"><m3e-icon name=${ic}></m3e-icon></span><span>${t(k)}</span></li>`)}
        </ul>
      </div>`;
  }
}
customElements.define('la-vitrine', LaVitrine);
