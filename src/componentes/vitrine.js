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

// Imagem das bolas (como no mockup): bolas perolizadas com anel dourado fino, números cinza-amarronzados, bolas desfocadas ao
// fundo e fita dourada com brilho. SVG desenhado aqui (nítido em qualquer tela, sem arquivo de imagem).
const imagemBolas = preencher => html`<svg class="land-bolas" viewBox="0 0 340 560" preserveAspectRatio=${preencher ? 'xMidYMid slice' : 'xMaxYMid meet'} aria-hidden="true" focusable="false">
  <defs>
    <radialGradient id="lb-perola" cx="36%" cy="28%" r="78%"><stop offset="0" stop-color="#ffffff"/><stop offset=".42" stop-color="#fbf6e9"/><stop offset=".8" stop-color="#e9dec2"/><stop offset="1" stop-color="#c9b685"/></radialGradient>
    <radialGradient id="lb-fundo" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#f7efd9"/><stop offset="1" stop-color="#d8c797"/></radialGradient>
    <linearGradient id="lb-ouro" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f6e3a1"/><stop offset=".35" stop-color="#d6a93e"/><stop offset=".7" stop-color="#b98818"/><stop offset="1" stop-color="#ecd488"/></linearGradient>
    <linearGradient id="lb-neblina" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#faf8f2" stop-opacity="0"/><stop offset=".5" stop-color="#f3ead3" stop-opacity=".55"/><stop offset="1" stop-color="#e9dcb7" stop-opacity=".8"/></linearGradient>
    <filter id="lb-desfoca" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="9"/></filter>
    <filter id="lb-sombra" x="-30%" y="-30%" width="170%" height="170%"><feGaussianBlur stdDeviation="9"/></filter>
    <filter id="lb-relevo" x="-10%" y="-10%" width="120%" height="120%"><feDropShadow dx="0" dy="2.2" stdDeviation=".6" flood-color="#ffffff" flood-opacity=".9"/><feDropShadow dx="0" dy="-1" stdDeviation=".5" flood-color="#5a4a2a" flood-opacity=".35"/></filter>
    <filter id="lb-brilho" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="7" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 1  0 0 0 0 .96  0 0 0 0 .78  0 0 0 11 -6.2" result="p"/><feComposite in="p" in2="SourceGraphic" operator="in" result="g"/><feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="g"/></feMerge></filter>
  </defs>
  <rect width="340" height="560" fill="url(#lb-neblina)"/>
  <g filter="url(#lb-desfoca)" opacity=".85"><circle cx="150" cy="60" r="62" fill="url(#lb-fundo)"/><circle cx="296" cy="150" r="70" fill="url(#lb-fundo)"/><circle cx="60" cy="250" r="56" fill="url(#lb-fundo)"/><circle cx="318" cy="330" r="66" fill="url(#lb-fundo)"/><circle cx="120" cy="520" r="60" fill="url(#lb-fundo)"/></g>
  <path d="M340 70 C 250 170, 120 300, 20 560" fill="none" stroke="#d6a93e" stroke-width="1.4" opacity=".75"/>
  <ellipse cx="176" cy="316" rx="90" ry="14" fill="#8a6d2a" opacity=".22" filter="url(#lb-sombra)"/>
  <g><circle cx="196" cy="188" r="104" fill="url(#lb-perola)"/><ellipse cx="196" cy="188" rx="82" ry="94" fill="none" stroke="#d6b45a" stroke-width="1.6" opacity=".55" transform="rotate(-14 196 188)"/>
    <ellipse cx="160" cy="132" rx="38" ry="20" fill="#fff" opacity=".7" transform="rotate(-28 160 132)" filter="url(#lb-desfoca)"/>
    <text x="196" y="226" text-anchor="middle" font-family="Manrope Variable, Manrope, sans-serif" font-size="92" font-weight="700" fill="#7f735d" opacity=".93" filter="url(#lb-relevo)" letter-spacing="-3">10</text></g>
  <path d="M340 250 C 280 300, 210 380, 150 470 L 120 520 C 200 440, 290 370, 340 345 Z" fill="url(#lb-ouro)" filter="url(#lb-brilho)" opacity=".96"/>
  <path d="M340 250 C 280 300, 210 380, 150 470" fill="none" stroke="#fff2c2" stroke-width="1.4" opacity=".8"/>
  <ellipse cx="150" cy="468" rx="96" ry="14" fill="#8a6d2a" opacity=".2" filter="url(#lb-sombra)"/>
  <g><circle cx="178" cy="396" r="116" fill="url(#lb-perola)"/><ellipse cx="178" cy="396" rx="92" ry="106" fill="none" stroke="#d6b45a" stroke-width="1.6" opacity=".55" transform="rotate(-18 178 396)"/>
    <ellipse cx="134" cy="334" rx="40" ry="20" fill="#fff" opacity=".7" transform="rotate(-30 134 334)" filter="url(#lb-desfoca)"/>
    <text x="178" y="436" text-anchor="middle" font-family="Manrope Variable, Manrope, sans-serif" font-size="100" font-weight="700" fill="#7f735d" opacity=".93" filter="url(#lb-relevo)" letter-spacing="-3">33</text></g>
  <path d="M340 520 C 250 470, 150 520, 60 560 L 340 560 Z" fill="#fbf8ef" opacity=".7"/>
</svg>`;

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
        ${imagemBolas(!this.aberto)}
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
        <div class="land-dir">
          <div class="land-card ${this.aberto ? '' : 'botoes'}" id="land-login">${this.cartao || ''}</div>
        </div>
      </section>

      <section class="land-recursos" id="land-recursos">${recursos.map(([ic, k]) => html`<article><span class="lr-ico"><m3e-icon name=${ic}></m3e-icon></span>
        <div><h2>${t(k + '_t')}</h2><p>${t(k + '_d')}</p></div></article>`)}</section>
      <p class="land-aviso"><m3e-icon name="info"></m3e-icon>${t('v7.land.aviso')}</p>`;
  }
}
customElements.define('la-vitrine', LaVitrine);
