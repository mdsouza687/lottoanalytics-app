import { LitElement, html, nothing } from 'lit';
import { t, idiomaAtual, moeda } from '../lib/i18n.js';
import { nomeLoteria } from '../lib/loterias.js';
import { rpc } from '../lib/supabase.js';
import { regras, estiloLot, logoLoteria } from '../lib/jogos.js';
import { base, ORDEM, AMERICANA, DIAS } from '../telas/agenda.js';
import { rodandoInstalado } from '../lib/pwa.js';
import { VIDEO_GERAL, abrirVideo } from '../lib/videos.js';

// Entrada do app (Figma "Entrada", 16/12/2026): a MESMA página no computador (web e Windows) e no celular.
// Barra de cima (marca, frase, navegação, idioma, Entrar; no celular: Entrar + menu), "PLATAFORMA COMPLETA", chamada,
// abas das loterias com o logo oficial (as outras, inclusive Powerball e Mega Millions, em "+ Loterias"), cartão do prêmio
// estimado da loteria escolhida (dados reais), os números reais do app, os quatro recursos e o aviso.
// O cartão "Acesse sua conta" vem de fora (propriedade `cartao`) e só aparece depois de tocar em Entrar.
// `larga` (tela larga) ou não (celular) é decidido por quem usa a página: o layout muda por classe, não por media query,
// porque celulares que montam a página como computador passam pelo zoom automático (lib/escala.js).
const PRINCIPAIS = ['megasena', 'lotofacil', 'quina', 'lotomania', 'duplasena'];
const CHAVE_LOT = 'la7_painel_loteria';
const API_RELEASE = 'https://api.github.com/repos/mdsouza687/lottoanalytics-app/releases/latest';
const PAGINA_RELEASE = 'https://github.com/mdsouza687/lottoanalytics-app/releases/latest';
const CHAVE_WIN = 'la7_win_release';
const rolarPara = id => { const e = document.getElementById(id); if (e) e.scrollIntoView({ behavior: 'smooth', block: 'start' }); };

class LaVitrine extends LitElement {
  static properties = { cartao: { attribute: false }, aberto: { type: Boolean }, modo: { type: String }, larga: { type: Boolean }, _lot: { state: true }, _base: { state: true }, _pronto: { state: true }, _est: { state: true }, _menu: { state: true }, _win: { state: true }, _painel: { state: true } };
  createRenderRoot() { return this; }
  constructor() {
    super();
    let l = null; try { l = localStorage.getItem(CHAVE_LOT); } catch (e) { /* ok */ }
    this._lot = ORDEM.includes(l) ? l : 'megasena';
    this._tecla = e => { if (e.key === 'Escape' && this._painel) this._painel = null; };
    this._fecha = e => {
      const alvo = e.target.closest ? e.target : e.target.parentElement;
      if (this._menu && !(alvo && alvo.closest('.land-mais'))) this._menu = false;
    };
  }
  async connectedCallback() {
    super.connectedCallback();
    document.addEventListener('click', this._fecha);
    document.addEventListener('keydown', this._tecla);
    if (!rodandoInstalado()) this._carregarWin();
    await regras(); this._pronto = true;
    base().then(b => { this._base = b; }).catch(() => { this._base = {}; });
    rpc('rpc_estatisticas_publicas').then(d => { const l = Array.isArray(d) ? d[0] : d; this._est = { ...this._est, premios: Number(l && l.total_premios || 0), bilhetes: Number(l && l.bilhetes_ganhadores || 0) }; }, () => { this._est = { ...this._est, premios: 0, bilhetes: 0 }; });
    // total de bolões ativos de todos os organizadores (se o servidor ainda não tiver a função, o cartão simplesmente não aparece)
    rpc('rpc_boloes_ativos_publico').then(n => { this._est = { ...this._est, boloes: Number(n || 0) }; }, () => { /* sem o cartão */ });
  }
  // versão e tamanho do instalador do Windows: vem do release mais recente no GitHub (repositório público); sem rede/limite, cai no link da página do release
  async _carregarWin() {
    // o instalador desta versão tem endereço previsível: o botão já nasce com ele; a consulta ao GitHub só acrescenta o tamanho (e corrige o endereço se mudar)
    const padrao = { v: __VERSAO__, mb: null, url: `https://github.com/mdsouza687/lottoanalytics-app/releases/download/v${__VERSAO__}/LottoAnalytics-Setup-${__VERSAO__}.exe` };
    this._win = padrao;
    try { const c = sessionStorage.getItem(CHAVE_WIN); if (c) { this._win = JSON.parse(c); return; } } catch (e) { /* ok */ }
    try {
      const r = await fetch(API_RELEASE, { headers: { Accept: 'application/vnd.github+json' } });
      if (!r.ok) throw new Error('release ' + r.status);
      const j = await r.json(), a = (j.assets || []).find(x => /\.exe$/i.test(x.name));
      if (!a) throw new Error('sem instalador');
      this._win = { v: String(j.tag_name || '').replace(/^v/, ''), mb: Math.round(a.size / 1048576), url: a.browser_download_url };
      try { sessionStorage.setItem(CHAVE_WIN, JSON.stringify(this._win)); } catch (e) { /* ok */ }
    } catch (e) { /* fica o endereço padrão */ }
  }
  _diasLista(x) {
    const nome = d => new Date(2024, 0, 7 + d).toLocaleDateString(idiomaAtual(), { weekday: 'short' }).replace(/\.$/, '');
    return (DIAS[x] || []).slice().sort((a, b) => (a || 7) - (b || 7)).map(nome);
  }
  disconnectedCallback() { document.removeEventListener('click', this._fecha); document.removeEventListener('keydown', this._tecla); document.documentElement.style.overflow = ''; super.disconnectedCallback(); }
  updated(mudou) { if (mudou.has('_painel')) document.documentElement.style.overflow = this._painel ? 'hidden' : ''; }
  _escolher(l) { this._lot = l; this._menu = false; try { localStorage.setItem(CHAVE_LOT, l); } catch (e) { /* ok */ } }
  _evento(nome, detail) { this._painel = null; this.dispatchEvent(new CustomEvent(nome, { bubbles: true, detail })); }
  // botões da barra: "Como funciona", "Loterias" e "Baixar" abrem o seu painel logo abaixo da barra (tocar de novo fecha); "Recursos" rola até os cartões
  _nav(tipo, alvo) {
    if (tipo === 'rolar') { this._painel = null; rolarPara(alvo); return; }
    this._painel = this._painel === alvo ? null : alvo;
    if (this._painel) this.updateComplete.then(() => { const x = this.querySelector('.lpn-fechar'); if (x) x.focus({ preventScroll: true }); });
  }
  _itemNav(k, tipo, alvo) {
    const on = tipo === 'painel' && this._painel === alvo;
    return html`<a role="button" href="#" class=${on ? 'on' : ''} aria-expanded=${tipo === 'painel' ? (on ? 'true' : 'false') : nothing} @click=${e => { e.preventDefault(); this._nav(tipo, alvo); }}>${t(k)}</a>`;
  }
  _renderPainel(instalado, win) {
    const p = this._painel;
    const passos = [['person_add', 'v7.land.como_1'], ['groups', 'v7.land.como_2'], ['notifications_active', 'v7.land.como_3']];
    const cab = (tt, sub) => html`<div class="lpn-cab"><div><h2 id="lpn-tit">${t(tt)}</h2><p>${t(sub)}</p></div>
      <button type="button" class="lpn-fechar" aria-label=${t('geral.fechar')} title=${t('geral.fechar')} @click=${() => { this._painel = null; }}><m3e-icon name="close"></m3e-icon></button></div>`;
    let corpo = '';
    if (p === 'como') {
      corpo = html`${cab('v7.land.como_t', 'v7.land.como_sub')}
        <div class="lpn-passos">${passos.map(([ic, k], i) => html`<article><span class="lpn-num">${i + 1}</span><span class="lr-ico"><m3e-icon name=${ic}></m3e-icon></span>
          <h3>${t(k + '_t')}</h3><p>${t(k + '_d')}</p></article>`)}</div>`;
    } else if (p === 'loterias') {
      corpo = html`${cab('v7.land.lot_t', 'v7.land.lot_sub')}
        <div class="lpn-lot">${ORDEM.map(x => html`<article style=${estiloLot(x)}>
          <img src=${logoLoteria(x)} alt="" width="117" height="22" decoding="async">
          <h3>${nomeLoteria(x)}</h3>
          <div class="lpn-dias" aria-label=${t('v7.land.lot_dias')}>${this._diasLista(x).map(d => html`<span>${d}</span>`)}</div>
          ${AMERICANA[x] ? html`<small>${t('v7.land.lot_eua')}</small>` : ''}</article>`)}</div>`;
    } else if (p === 'baixar' && !instalado) {
      corpo = html`${cab('v7.land.baixar_t', 'v7.land.baixar_sub')}
        <div class="lpn-baixar">
          <article>
            <span class="lr-ico"><m3e-icon name="desktop_windows"></m3e-icon></span>
            <div class="lb-corpo">
              <h3>${t('v7.land.win_t')}</h3>
              <p>${t('v7.land.win_d')}</p>
              ${!win ? html`<span class="lb-info">${t('v7.land.win_carregando')}</span>`
                : html`<a class="land-btn ouro lb-btn" href=${win.url} rel="noopener"><m3e-icon name="download"></m3e-icon>${t('v7.land.win_btn')}</a>
                  <span class="lb-info">${win.mb ? t('v7.land.win_info', { v: win.v, mb: win.mb }) : t('v7.land.win_versao', { v: win.v })}</span>
                  <a class="lb-link" href=${PAGINA_RELEASE} target="_blank" rel="noopener">${t('v7.land.win_fallback_btn')}<m3e-icon name="open_in_new"></m3e-icon></a>`}
              <small class="lb-aviso">${t('v7.land.win_aviso')}</small>
            </div>
          </article>
          <article>
            <span class="lr-ico"><m3e-icon name="smartphone"></m3e-icon></span>
            <div class="lb-corpo">
              <h3>${t('v7.land.cel_t')}</h3>
              <p>${t('v7.land.cel_d')}</p>
              <ul><li>${t('v7.land.cel_android')}</li><li>${t('v7.land.cel_iphone')}</li></ul>
              <a class="lb-link" href="./manual/participante/manual-participante.html" target="_blank" rel="noopener">${t('v7.land.cel_manual')}<m3e-icon name="open_in_new"></m3e-icon></a>
            </div>
          </article>
        </div>`;
    }
    return html`<div class="land-pop" @click=${e => { if (e.target === e.currentTarget) this._painel = null; }}>
      <section class="land-painel" id="land-painel" role="dialog" aria-modal="true" aria-labelledby="lpn-tit"><div class="lpn-int">${corpo}</div></section></div>`;
  }
  _aba(x, l) {
    return html`<button type="button" role="radio" aria-checked=${x === l ? 'true' : 'false'} aria-label=${nomeLoteria(x)} class="${x === l ? 'on' : ''}" @click=${() => this._escolher(x)}>
      <img src=${logoLoteria(x)} alt="" width="117" height="22" decoding="async"></button>`;
  }

  // vídeo "Visão geral" do idioma, antes do login (en-GB sem vídeo próprio usa o en-US)
  _botaoVideo() {
    const l = idiomaAtual(), url = VIDEO_GERAL[l] || (l === 'en-GB' ? VIDEO_GERAL['en-US'] : null);
    return url ? html`<button type="button" class="land-video" @click=${() => abrirVideo(url)}><m3e-icon name="play_arrow"></m3e-icon><span>${t('v7.land.video')}</span></button>` : '';
  }

  render() {
    const l = this._lot, b = this._base && this._base[l], est = this._est;
    const premio = b && b.est != null ? (AMERICANA[l] ? String(b.est) : moeda(b.est)) : '—';
    const prox = b && b.proxData ? b.proxData.toLocaleDateString(idiomaAtual(), { weekday: 'long' }) : '';
    const outras = ORDEM.filter(x => !PRINCIPAIS.includes(x)), nasOutras = outras.includes(l);
    const recursos = [['bar_chart', 'v7.land.r4'], ['groups', 'v7.land.r1'], ['casino', 'v7.land.r2'], ['notifications_active', 'v7.land.r3']];
    const concurso = b && b.proxNum
      ? (this.larga ? t('v7.land.proximo', { n: b.proxNum }) : t('dash.concurso_num', { n: b.proxNum })) : t('dash.proximo', { data: prox || '—' });
    const instalado = rodandoInstalado(), win = this._win;
    const navegacao = [['v7.land.nav_como', 'painel', 'como'], ['v7.land.nav_loterias', 'painel', 'loterias'], ...(instalado ? [] : [['v7.land.nav_baixar', 'painel', 'baixar']])];
    // celular: Como funciona e Baixar também ficam à vista na página (no computador estão na barra de cima); "Loterias" não entra: as abas das loterias já estão logo abaixo
    const atalhos = navegacao.filter(([, tipo, alvo]) => tipo === 'painel' && alvo !== 'loterias').map(([k, , alvo]) => [k, alvo, { como: 'help', baixar: 'download' }[alvo]]);
    const passos = [['person_add', 'v7.land.como_1'], ['groups', 'v7.land.como_2'], ['notifications_active', 'v7.land.como_3']];
    return html`
      <header class="land-topo">
        <a class="land-logo" href="#" @click=${e => { e.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); }}><img src="./icons/icon-192.png" alt="" width="48" height="48"><b><span>LOTTO</span> <em>ANALYTICS</em></b></a>
        <span class="land-frase">${t('v7.land.titulo')}</span>
        <nav class="land-nav" aria-label=${t('v7.nav.principal')}>
          ${navegacao.map(([k, tipo, alvo]) => this._itemNav(k, tipo, alvo))}
          <a href="#planos" @click=${e => { e.preventDefault(); this._evento('land-criar', { fixo: true }); }}>${t('v7.land.nav_planos')}</a>
        </nav>
        <la-seletor-idioma class="land-idioma"></la-seletor-idioma>
        <button type="button" class="land-entrar ${this.modo === 'entrar' ? 'on' : ''}" aria-expanded=${this.modo === 'entrar' ? 'true' : 'false'} aria-controls="land-login" @click=${() => this._evento('land-entrar')}>${t('auth.entrar')}</button>
      </header>

      <section class="land-hero ${this.aberto ? 'aberto' : ''}" id="land-hero">
        <div class="land-esq">
          <span class="land-eyebrow"><i></i>${t('v7.land.plataforma')}</span>
          <h1>${t('v7.land.h1_a')} <em>${t('v7.land.h1_b')}</em></h1>
          <p class="land-sub">${t('v7.land.sub')}</p>
          ${this.larga ? '' : html`<button type="button" class="land-btn ouro land-cta ${this.modo === 'criar' ? 'on' : ''}" aria-expanded=${this.modo === 'criar' ? 'true' : 'false'} aria-controls="land-login" @click=${() => this._evento('land-criar')}>${t('v7.land.cta_criar_cartao')}</button>`}
          ${this.larga ? '' : this._botaoVideo()}
          ${this.larga ? '' : html`<div class="land-atalhos">${atalhos.map(([k, alvo, ic]) => html`<button type="button" @click=${() => this._nav('painel', alvo)}><m3e-icon name=${ic}></m3e-icon><span>${t(k)}</span></button>`)}</div>`}
          ${!this._pronto ? '' : html`
          <div class="land-abas" role="radiogroup" aria-label=${t('organizador.selecione_loteria')}>
            ${PRINCIPAIS.map(x => this._aba(x, l))}
            <span class="land-mais">${nasOutras ? html`<button type="button" class="on" aria-haspopup="listbox" aria-expanded=${this._menu ? 'true' : 'false'} @click=${() => { this._menu = !this._menu; }}><img src=${logoLoteria(l)} alt="" width="117" height="22" decoding="async"></button>`
              : html`<button type="button" class="texto" aria-haspopup="listbox" aria-expanded=${this._menu ? 'true' : 'false'} @click=${() => { this._menu = !this._menu; }}>${'+ ' + t('v7.land.nav_loterias')}</button>`}
              ${this._menu ? html`<ul class="land-mais-lista" role="listbox">${outras.map(x => html`<li><button type="button" role="option" aria-selected=${x === l ? 'true' : 'false'} @click=${() => this._escolher(x)}><img src=${logoLoteria(x)} alt="" width="117" height="22" decoding="async"><span>${nomeLoteria(x)}</span></button></li>`)}</ul>` : ''}
            </span>
          </div>
          <div class="land-dados">
            <article class="land-loteria" style=${estiloLot(l)}>
              <span class="land-chip"><i></i>${nomeLoteria(l)}</span>
              <small>${t('dash.premio_estimado')}</small>
              <b class="land-premio">${this._base ? premio : '…'}</b>
              <span class="land-meta"><m3e-icon name="event"></m3e-icon>${concurso}${prox ? html` <i></i> ${t('v7.land.sorteio_dia', { dia: prox })}` : ''}</span>
            </article>
            <div class="land-numeros">
              ${est && est.boloes > 0 ? html`<article><span class="ln-ico"><m3e-icon name="groups"></m3e-icon></span><div><small>${t('v7.land.stat_boloes')}</small><b>${est.boloes.toLocaleString(idiomaAtual())}</b></div></article>` : ''}
              ${est && est.bilhetes > 0 ? html`<article><span class="ln-ico"><m3e-icon name="confirmation_number"></m3e-icon></span><div><small>${t('v7.land.stat_bilhetes')}</small><b>${est.bilhetes.toLocaleString(idiomaAtual())}</b></div></article>` : ''}
              ${est && est.premios > 0 ? html`<article><span class="ln-ico"><m3e-icon name="trophy"></m3e-icon></span><div><small>${t('v7.land.stat_premios')}</small><b>${est.premios.toLocaleString(idiomaAtual(), { style: 'currency', currency: 'BRL' })}</b></div></article>` : ''}
            </div>
          </div>`}
        </div>
        ${this.aberto ? html`<div class="land-card" id="land-login"><button type="button" class="land-fechar" aria-label=${t('geral.fechar')} title=${t('geral.fechar')} @click=${() => this._evento('land-fechar')}><m3e-icon name="close"></m3e-icon></button>${this.cartao || ''}</div>`
          : this.larga ? html`<div class="land-card convite">
              <h2 class="land-card-tit">${t('v7.land.comece_titulo')}</h2>
              <p class="land-card-sub">${t('v7.land.teste30')}</p>
              <button type="button" class="land-btn ouro" @click=${() => this._evento('land-criar')}>${t('v7.land.cta_criar_cartao')}</button>
              ${this._botaoVideo()}
            </div>` : ''}
      </section>

      <section class="land-recursos" id="land-recursos">${recursos.map(([ic, k]) => html`<article><span class="lr-ico"><m3e-icon name=${ic}></m3e-icon></span>
        <div><h2>${t(k + '_t')}</h2><p>${t(k + '_d')}</p></div></article>`)}</section>

      <p class="land-aviso">${t('v7.land.aviso')}</p>
      ${this._painel ? this._renderPainel(instalado, win) : ''}`;
  }
}
customElements.define('la-vitrine', LaVitrine);
