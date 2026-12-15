import { LitElement, html } from 'lit';
import { t, idiomaAtual, moeda } from '../lib/i18n.js';
import { nomeLoteria } from '../lib/loterias.js';
import { puro } from '../lib/texto.js';
import { rpc } from '../lib/supabase.js';
import { regras, estiloLot } from '../lib/jogos.js';
import { historico } from '../lib/painel.js';
import { base, ORDEM, DIAS, AMERICANA } from '../telas/agenda.js';
import { VIDEO_GERAL, abrirVideo, temVideoGeral } from '../lib/videos.js';

// Página de apresentação da entrada em tela larga (web e Windows) — design de 15/12/2026: cabeçalho com navegação,
// chamada principal com "Criar conta gratuita" / "Ver demonstração", janela ilustrativa do app com o cartão de entrada por
// cima, loterias, números reais do app e os quatro recursos. O celular NÃO usa esta página (tem a tela própria).
// Dados reais: prêmio estimado, próximo sorteio e último resultado da loteria escolhida; prêmios recebidos e bilhetes
// ganhadores (rpc pública). A tabela da janela é uma ILUSTRAÇÃO com nomes de exemplo.
const pad2 = n => String(n).padStart(2, '0');
const diaCurto = n => new Date(2024, 0, 7 + n).toLocaleDateString(idiomaAtual(), { weekday: 'short' }).replace('.', '');
const CHAVE_LOT = 'la7_painel_loteria';
const rolarPara = id => { const e = document.getElementById(id); if (e) e.scrollIntoView({ behavior: 'smooth', block: 'start' }); };

class LaVitrine extends LitElement {
  static properties = { cartao: { attribute: false }, _lot: { state: true }, _base: { state: true }, _ult: { state: true }, _pronto: { state: true }, _est: { state: true } };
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
    rpc('rpc_estatisticas_publicas').then(d => { const l = Array.isArray(d) ? d[0] : d; this._est = { premios: Number(l && l.total_premios || 0), bilhetes: Number(l && l.bilhetes_ganhadores || 0) }; }, () => { this._est = { premios: 0, bilhetes: 0 }; });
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

  // janela ilustrativa do app (nomes de exemplo)
  _janela() {
    const linhas = [['Amigos da Sorte', 'megasena', 12, 24], ['Empresa ABC', 'lotofacil', 28, 56], ['Família', 'quina', 8, 16], ['Grupo da Segunda', 'duplasena', 10, 20]];
    const menu = [['home', 'crumb.home', true], ['groups', 'nav.boloes'], ['casino', 'boloes.aba_jogos'], ['history', 'nav.historico'], ['insights', 'nav.analises']];
    const barras = [18, 26, 22, 34, 30, 44, 38, 54];
    return html`<div class="land-janela" aria-hidden="true">
      <div class="lj-barra"><i></i><i></i><i></i><span class="lj-url"><m3e-icon name="lock"></m3e-icon>LottoAnalytics</span></div>
      <div class="lj-corpo">
        <nav class="lj-menu"><b class="lj-marca"><span>LOTTO</span> <em>ANALYTICS</em></b>
          ${menu.map(([ic, k, on]) => html`<span class="${on ? 'on' : ''}"><m3e-icon name=${ic}></m3e-icon>${t(k)}</span>`)}</nav>
        <div class="lj-tela">
          <div class="lj-cab"><b>${t('v7.land.mock_titulo')}</b><span class="lj-novo">+ ${t('v7.land.mock_novo')}</span></div>
          <table class="lj-tab"><thead><tr><th>${t('v7.land.col_bolao')}</th><th>${t('v7.land.col_loteria')}</th><th>${t('v7.land.col_part')}</th><th>${t('v7.land.col_cotas')}</th><th>${t('v7.land.col_sit')}</th></tr></thead>
            <tbody>${linhas.map(([n, l, p, c]) => html`<tr><td>${n}</td><td><span class="lj-lot" style=${estiloLot(l)}>${nomeLoteria(l)}</span></td><td>${p}</td><td>${c}</td><td><span class="lj-ativo">${t('v7.land.mock_ativo')}</span></td></tr>`)}</tbody></table>
          <div class="lj-duo">
            <div><small>${t('v7.land.mock_ultimo')}</small><span class="lj-bolas">${['10', '19', '33', '40', '41', '01'].map(n => html`<i>${n}</i>`)}</span></div>
            <div><small>${t('v7.land.mock_stats')}</small><span class="lj-barras">${barras.map(h => html`<i style=${'height:' + h + 'px'}></i>`)}</span></div>
          </div>
        </div>
      </div>
    </div>`;
  }

  render() {
    const l = this._lot, b = this._base && this._base[l], est = this._est;
    const premio = b && b.est != null ? (AMERICANA[l] ? String(b.est) : moeda(b.est)) : '—';
    const prox = b && b.proxData ? b.proxData.toLocaleDateString(idiomaAtual(), { weekday: 'long', day: '2-digit', month: '2-digit' }) : '';
    const numeros = [];
    if (est && est.premios > 0) numeros.push(['trophy', est.premios.toLocaleString(idiomaAtual(), { style: 'currency', currency: 'BRL' }), t('auth.premios_pagos_titulo')]);
    if (est && est.bilhetes > 0) numeros.push(['confirmation_number', est.bilhetes.toLocaleString(idiomaAtual()), t('v7.land.stat_bilhetes')]);
    numeros.push(['casino', String(ORDEM.length), t('v7.land.stat_loterias')]);
    const recursos = [['groups', 'v7.land.r1'], ['casino', 'v7.land.r2'], ['notifications_active', 'v7.land.r3'], ['insights', 'v7.land.r4']];
    return html`
      <header class="land-topo">
        <a class="land-logo" href="#" @click=${e => { e.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); }}><img src="./icons/icon-192.png" alt="" width="48" height="48"><b><span>LOTTO</span> <em>ANALYTICS</em></b></a>
        <nav class="land-nav" aria-label=${t('v7.nav.principal')}>
          <a href="#como-funciona" @click=${e => { e.preventDefault(); rolarPara('land-recursos'); }}>${t('v7.land.nav_como')}</a>
          <a href="#recursos" @click=${e => { e.preventDefault(); rolarPara('land-recursos'); }}>${t('v7.land.nav_recursos')}</a>
          <a href="#loterias" @click=${e => { e.preventDefault(); rolarPara('land-loterias'); }}>${t('v7.land.nav_loterias')}</a>
        </nav>
        <div class="land-topo-dir"><la-seletor-idioma></la-seletor-idioma>
          <button type="button" class="land-entrar" @click=${() => this.dispatchEvent(new CustomEvent('land-entrar', { bubbles: true }))}><m3e-icon name="person"></m3e-icon>${t('auth.entrar')}</button></div>
      </header>

      <section class="land-hero">
        <div class="land-texto">
          <span class="land-traco"></span>
          <h1>${t('v7.land.titulo')}</h1>
          <p>${t('v7.land.sub')}</p>
          <div class="land-cta">
            <button type="button" class="land-btn-ouro" @click=${() => this.dispatchEvent(new CustomEvent('land-criar', { bubbles: true }))}>${t('v7.land.cta_criar')}</button>
            ${temVideoGeral() ? html`<button type="button" class="land-btn-contorno" @click=${() => abrirVideo(VIDEO_GERAL[idiomaAtual()] || VIDEO_GERAL['en-US'])}><m3e-icon name="play_arrow"></m3e-icon>${t('v7.land.cta_demo')}</button>` : ''}
          </div>
        </div>
        <div class="land-visual">${this._janela()}<div class="land-card" id="land-login">${this.cartao || ''}</div></div>
      </section>

      <section class="land-loterias" id="land-loterias">
        <p class="land-loterias-rot">${t('v7.land.loterias_rot')}</p>
        ${!this._pronto ? '' : html`<div class="p-loterias" role="radiogroup" aria-label=${t('organizador.selecione_loteria')}>
          ${ORDEM.map(x => html`<button type="button" role="radio" aria-checked=${x === l ? 'true' : 'false'} class="p-pilula ${x === l ? 'on' : ''}"
            style=${estiloLot(x)} @click=${() => this._escolher(x)}>${nomeLoteria(x)}</button>`)}</div>`}
      </section>
      ${!this._pronto ? '' : html`<section class="land-dados" style=${estiloLot(l)}>
        <div><small>${t('dash.premio_estimado')}</small><b class="p-premio">${this._base ? premio : '…'}</b>
          <span class="meta">${prox ? t('dash.proximo', { data: prox }) + ' · ' : ''}${t('geral.sorteia_x', { dias: (DIAS[l] || []).map(diaCurto).join(', ') })}${b && b.acumulou ? ' · ' + puro(t('dash.acumulou')) : ''}</span></div>
        ${this._ult ? html`<div><small>${t('v7.dash.ultimo_resultado', { n: this._ult.c })}</small><span class="bolas">${this._bolas(l, this._ult)}</span></div>` : ''}
      </section>`}

      <section class="land-numeros">${numeros.map(([ic, v, r]) => html`<div><m3e-icon name=${ic}></m3e-icon><span><b>${v}</b><small>${r}</small></span></div>`)}</section>

      <section class="land-recursos" id="land-recursos">${recursos.map(([ic, k]) => html`<article><span class="lr-ico"><m3e-icon name=${ic}></m3e-icon></span>
        <div><h2>${t(k + '_t')}</h2><p>${t(k + '_d')}</p></div></article>`)}</section>

      <p class="land-aviso"><m3e-icon name="info"></m3e-icon>${t('v7.land.aviso')}</p>`;
  }
}
customElements.define('la-vitrine', LaVitrine);
