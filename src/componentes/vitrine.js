import { LitElement, html } from 'lit';
import { t, idiomaAtual, moeda } from '../lib/i18n.js';
import { nomeLoteria } from '../lib/loterias.js';
import { puro } from '../lib/texto.js';
import { rpc } from '../lib/supabase.js';
import { regras, estiloLot } from '../lib/jogos.js';
import { historico } from '../lib/painel.js';
import { base, ORDEM, DIAS, AMERICANA } from '../telas/agenda.js';

// Página de apresentação da entrada em tela larga (web e Windows) — design aprovado em 15/12/2026: cabeçalho (marca, frase,
// navegação, Entrar), "PLATAFORMA COMPLETA", chamada com "loterias da Caixa" em dourado, abas das loterias (as outras,
// inclusive Powerball e Mega Millions, em "+ Loterias"), cartão da loteria escolhida com dados reais, números reais do app,
// bolas douradas na lateral e os quatro recursos. O cartão de entrada/cadastro vem de fora (propriedade `cartao`).
// O celular NÃO usa esta página (tem a tela própria).
const PRINCIPAIS = ['megasena', 'lotofacil', 'quina', 'lotomania', 'duplasena'];
const pad2 = n => String(n).padStart(2, '0');
const CHAVE_LOT = 'la7_painel_loteria';
const rolarPara = id => { const e = document.getElementById(id); if (e) e.scrollIntoView({ behavior: 'smooth', block: 'start' }); };

// Foto das bolas douradas (enviada pelo usuário em 15/12/2026): ocupa a lateral direita, com o botão ou o cartão de entrada por cima.
const FOTO_BOLAS = './imagens/bolas-douradas.webp';

class LaVitrine extends LitElement {
  static properties = { cartao: { attribute: false }, aberto: { type: Boolean }, _lot: { state: true }, _base: { state: true }, _ult: { state: true }, _pronto: { state: true }, _est: { state: true }, _menu: { state: true } };
  createRenderRoot() { return this; }
  constructor() {
    super();
    let l = null; try { l = localStorage.getItem(CHAVE_LOT); } catch (e) { /* ok */ }
    this._lot = ORDEM.includes(l) ? l : 'megasena';
    this._fechaMenu = e => { if (this._menu && !(e.target.closest && e.target.closest('.land-mais'))) this._menu = false; };
  }
  async connectedCallback() {
    super.connectedCallback();
    document.addEventListener('click', this._fechaMenu);
    await regras(); this._pronto = true;
    base().then(b => { this._base = b; }).catch(() => { this._base = {}; });
    rpc('rpc_estatisticas_publicas').then(d => { const l = Array.isArray(d) ? d[0] : d; this._est = { premios: Number(l && l.total_premios || 0), bilhetes: Number(l && l.bilhetes_ganhadores || 0) }; }, () => { this._est = { premios: 0, bilhetes: 0 }; });
    this._carregar();
  }
  disconnectedCallback() { document.removeEventListener('click', this._fechaMenu); super.disconnectedCallback(); }
  _escolher(l) { this._lot = l; this._menu = false; try { localStorage.setItem(CHAVE_LOT, l); } catch (e) { /* ok */ } this._carregar(); }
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
    const l = this._lot, b = this._base && this._base[l], est = this._est;
    const premio = b && b.est != null ? (AMERICANA[l] ? String(b.est) : moeda(b.est)) : '—';
    const prox = b && b.proxData ? b.proxData.toLocaleDateString(idiomaAtual(), { weekday: 'long' }) : '';
    const outras = ORDEM.filter(x => !PRINCIPAIS.includes(x)), nasOutras = outras.includes(l);
    const recursos = [['bar_chart', 'v7.land.r4'], ['groups', 'v7.land.r1'], ['casino', 'v7.land.r2'], ['notifications_active', 'v7.land.r3']];
    return html`
      <header class="land-topo">
        <a class="land-logo" href="#" @click=${e => { e.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); }}><img src="./icons/icon-192.png" alt="" width="52" height="52"><b><span>LOTTO</span> <em>ANALYTICS</em></b></a>
        <span class="land-frase">${t('v7.land.titulo')}</span>
        <nav class="land-nav" aria-label=${t('v7.nav.principal')}>
          <a href="#como-funciona" @click=${e => { e.preventDefault(); rolarPara('land-recursos'); }}>${t('v7.land.nav_como')}</a>
          <a href="#recursos" @click=${e => { e.preventDefault(); rolarPara('land-recursos'); }}>${t('v7.land.nav_recursos')}</a>
          <a href="#loterias" @click=${e => { e.preventDefault(); rolarPara('land-hero'); }}>${t('v7.land.nav_loterias')}</a>
          <a href="#planos" @click=${e => { e.preventDefault(); this.dispatchEvent(new CustomEvent('land-criar', { bubbles: true })); }}>${t('v7.land.nav_planos')}</a>
        </nav>
        <la-seletor-idioma></la-seletor-idioma>
        <button type="button" class="land-entrar" @click=${() => this.dispatchEvent(new CustomEvent('land-entrar', { bubbles: true }))}>${t('auth.entrar')}</button>
      </header>

      <section class="land-hero ${this.aberto ? '' : 'livre'}" id="land-hero">
        <div class="land-esq">
          <span class="land-eyebrow"><i></i>${t('v7.land.plataforma')}</span>
          <h1>${t('v7.land.h1_a')} <em>${t('v7.land.h1_b')}</em></h1>
          <p class="land-sub">${t('v7.land.sub')}</p>
          ${!this._pronto ? '' : html`
          <div class="land-abas" role="radiogroup" aria-label=${t('organizador.selecione_loteria')}>
            ${PRINCIPAIS.map(x => html`<button type="button" role="radio" aria-checked=${x === l ? 'true' : 'false'} class="${x === l ? 'on' : ''}" @click=${() => this._escolher(x)}><span class="la-ponto" style=${estiloLot(x)}></span>${nomeLoteria(x)}</button>`)}
            <span class="land-mais"><button type="button" class="${nasOutras ? 'on' : ''}" aria-haspopup="listbox" aria-expanded=${this._menu ? 'true' : 'false'} @click=${() => { this._menu = !this._menu; }}>${nasOutras ? nomeLoteria(l) : '+ ' + t('v7.land.nav_loterias')}<m3e-icon name="expand_more"></m3e-icon></button>
              ${this._menu ? html`<ul class="land-mais-lista" role="listbox">${outras.map(x => html`<li><button type="button" role="option" aria-selected=${x === l ? 'true' : 'false'} @click=${() => this._escolher(x)}><span class="la-ponto" style=${estiloLot(x)}></span>${nomeLoteria(x)}</button></li>`)}</ul>` : ''}</span>
          </div>
          <div class="land-dados">
            <article class="land-loteria" style=${estiloLot(l)}>
              <h2><span class="la-ponto"></span>${nomeLoteria(l)}${b && b.acumulou ? html`<span class="tag warn">${puro(t('dash.acumulou'))}</span>` : ''}</h2>
              <small>${t('dash.premio_estimado')}</small>
              <b class="land-premio">${this._base ? premio : '…'}</b>
              <span class="land-meta"><m3e-icon name="event"></m3e-icon>${b && b.proxNum ? t('v7.land.proximo', { n: b.proxNum }) : t('dash.proximo', { data: prox || '—' })}${prox ? html` <i></i> ${t('v7.land.sorteio_dia', { dia: prox })}` : ''}</span>
              ${this._ult ? html`<div class="land-ult"><small>${t('v7.dash.ultimo_resultado', { n: this._ult.c })}</small><span class="bolas">${this._bolas(l, this._ult)}</span></div>` : ''}
            </article>
            <div class="land-numeros">
              ${est && est.bilhetes > 0 ? html`<article><span class="ln-ico"><m3e-icon name="confirmation_number"></m3e-icon></span><div><small>${t('v7.land.stat_bilhetes')}</small><b>${est.bilhetes.toLocaleString(idiomaAtual())}</b></div></article>` : ''}
              ${est && est.premios > 0 ? html`<article><span class="ln-ico"><m3e-icon name="trophy"></m3e-icon></span><div><small>${t('v7.land.stat_premios')}</small><b>${est.premios.toLocaleString(idiomaAtual(), { style: 'currency', currency: 'BRL' })}</b></div></article>` : ''}
              <article><span class="ln-ico"><m3e-icon name="casino"></m3e-icon></span><div><small>${t('v7.land.stat_loterias')}</small><b>${ORDEM.length}</b></div></article>
            </div>
          </div>`}
        </div>
        <div class="land-dir"><img class="land-bolas" src=${FOTO_BOLAS} alt="" decoding="async">
          <div class="land-card ${this.aberto ? '' : 'botoes'}" id="land-login">${this.cartao || ''}</div>
        </div>
      </section>

      <section class="land-recursos" id="land-recursos">${recursos.map(([ic, k]) => html`<article><span class="lr-ico"><m3e-icon name=${ic}></m3e-icon></span>
        <div><h2>${t(k + '_t')}</h2><p>${t(k + '_d')}</p></div></article>`)}</section>
      <p class="land-aviso"><m3e-icon name="info"></m3e-icon>${t('v7.land.aviso')}</p>`;
  }
}
customElements.define('la-vitrine', LaVitrine);
