import { LitElement, html } from 'lit';
import { t, idiomaAtual, moeda, decimal, traduzirValor } from '../lib/i18n.js';
import { ir } from '../lib/rotas.js';
import { nomeLoteria, ordemVolante } from '../lib/loterias.js';
import { rico, puro } from '../lib/texto.js';
import { regras, R, corLoteria, estiloLot } from '../lib/jogos.js';
import { historico, desvioPausas, previsao, rotuloNumero } from '../lib/painel.js';
import { base, premioCurto, ORDEM, DIAS, AMERICANA } from '../telas/agenda.js';
import './premios-pagos.js';

// Página Inicial em tela larga (web e Windows): o conteúdo do painel do Desktop 6.2.1 — abertura com Gerar Jogos,
// Jogos Premiados e Bolões, resumo da loteria (prêmio estimado, concurso, próximo, acumulou, último resultado),
// Previsão, Desvio de frequência de pausas e Histórico de sorteios — em grade no padrão novo.
// A Análise dinâmica (ondas) do Desktop foi retirada a pedido do usuário (09/12).
// Diferenças pedidas/decididas: nada gira sozinho (sem carrossel): a loteria é escolhida no seletor e todos os
// cartões a seguem; Previsão e Desvio usam dados reais (no Desktop eram ilustrativos, gerados ao acaso).
// Versão enxuta pedida pelo usuário (09/12): Previsão com 3 jogos, Desvio só com os 6 números (a tabela fica para
// Análises), Histórico com 4 sorteios, aviso de garantia no rodapé.
const pad2 = n => String(n).padStart(2, '0');
const CHAVE_LOT = 'la7_painel_loteria';
const diaCurto = n => new Date(2024, 0, 7 + n).toLocaleDateString(idiomaAtual(), { weekday: 'short' }).replace('.', '');
const dataCurta = iso => { if (!iso) return ''; const [a, m, d] = String(iso).split('-'); return d + '/' + m + '/' + String(a).slice(2); };

class LaPainelInicio extends LitElement {
  static properties = { brilho: { type: Boolean }, _lot: { state: true }, _base: { state: true }, _hist: { state: true }, _prev: { state: true }, _erroHist: { state: true }, _pronto: { state: true } };
  createRenderRoot() { return this; }

  constructor() {
    super();
    let l = null; try { l = localStorage.getItem(CHAVE_LOT); } catch (e) { /* sem armazenamento */ }
    this._lot = ORDEM.includes(l) ? l : 'megasena';
  }
  async connectedCallback() {
    super.connectedCallback();
    await regras(); this._pronto = true;
    base().then(b => { this._base = b; }).catch(() => { this._base = {}; });
    this._carregarLoteria();
  }
  _escolher(l) {
    if (l === this._lot) return;
    this._lot = l; try { localStorage.setItem(CHAVE_LOT, l); } catch (e) { /* ok */ }
    this._carregarLoteria();
  }
  async _carregarLoteria() {
    const l = this._lot; this._hist = null; this._prev = null; this._erroHist = false;
    historico(l).then(h => { if (this._lot === l) this._hist = h; }).catch(() => { if (this._lot === l) { this._hist = []; this._erroHist = true; } });
    previsao(l).then(p => { if (this._lot === l) this._prev = p; }).catch(() => { if (this._lot === l) this._prev = []; });
  }

  _bolas(l, nums, extra) {
    if (l === 'supersete') return html`${nums.map((d, i) => html`<span class="ss-col"><small>${i + 1}</small><span class="bola lot">${d}</span></span>`)}`;
    return html`${ordemVolante(l, nums).map(n => html`<span class="bola lot">${pad2(n)}</span>`)}${extra || ''}`;
  }
  _extrasJogo(l, j) {
    const cfg = R().LOTERIA_CFG_PWA[l], ex = j.extras || {};
    return html`
      ${j.trevos && j.trevos.length ? html`<span class="meta">${t('jogo.trevo_abrev')}</span>${j.trevos.map(n => html`<span class="bola trevo">${n}</span>`)}` : ''}
      ${cfg.americano && ex.extra != null ? html`<span class="meta">+</span><span class="bola extra">${pad2(ex.extra)}</span>` : ''}
      ${cfg.temMes && ex.mes != null ? html`<span class="chip-lot">${R().MESES_PWA[ex.mes - 1]}</span>` : ''}
      ${cfg.temTime && ex.time != null ? html`<span class="chip-lot">${R().LA_TIMEMANIA_TIMES[ex.time]}</span>` : ''}`;
  }

  _extrasSorteio(h) {
    return html`${h.t && h.t.length ? html`<span class="meta">${t('jogo.trevo_abrev')}</span>${h.t.map(n => html`<span class="bola trevo">${n}</span>`)}` : ''}
      ${h.x != null ? html`<span class="meta">+</span><span class="bola extra">${pad2(h.x)}</span>` : ''}
      ${h.mt ? html`<span class="chip-lot">${h.mt}</span>` : ''}`;
  }

  _seletor() {
    return html`<div class="p-loterias" role="radiogroup" aria-label=${t('organizador.selecione_loteria')}>
      ${ORDEM.map(l => html`<button type="button" role="radio" aria-checked=${l === this._lot ? 'true' : 'false'} class="p-pilula ${l === this._lot ? 'on' : ''}"
        style=${estiloLot(l)} @click=${() => this._escolher(l)}>${nomeLoteria(l)}</button>`)}
    </div>`;
  }

  _hero() {
    const premiados = puro(t('boloes.trofeu_jogos_premiados'));
    return html`<section class="p-card p-hero">
      <h1 class="p-titulo">${rico(t('v7.dash.titulo'))}</h1>
      <p class="p-sub">${t('v7.dash.sub')}</p>
      <div class="p-hero-botoes">
        <m3e-button variant="filled" @click=${() => ir('/gerar')}><m3e-icon slot="icon" name="casino"></m3e-icon>${t('hero.gerar_jogos')}</m3e-button>
        <m3e-button variant="tonal" @click=${() => ir('/analises')}><m3e-icon slot="icon" name="insights"></m3e-icon>${t('nav.analises')}</m3e-button>
        <m3e-button variant="tonal" @click=${() => ir('/boloes')}><m3e-icon slot="icon" name="groups"></m3e-icon>${t('hero.boloes')}</m3e-button>
      </div>
      <button type="button" class="botao-premiados ${this.brilho ? 'tem-novidade' : ''}" @click=${() => ir('/premiados')}>
        <m3e-icon class="bp-ico" name="trophy" aria-hidden="true"></m3e-icon>
        <span class="bp-txt"><b>${premiados}</b><small>${t('perfil.sub_jogos_premiados')}</small></span>
      </button>
      <la-premios-pagos></la-premios-pagos>
    </section>`;
  }

  _resumo() {
    const l = this._lot, b = this._base && this._base[l];
    const premio = b && b.est != null ? (AMERICANA[l] ? traduzirValor(String(b.est)) : moeda(b.est)) : '—';
    const prox = b && b.proxData ? b.proxData.toLocaleDateString(idiomaAtual(), { weekday: 'short', day: '2-digit', month: '2-digit' }) : '';
    return html`<section class="p-card p-resumo clicavel" style=${estiloLot(l)} title=${puro(t('geral.ver_resultado_ultimo'))}
      @click=${() => ir('/resultado/' + l)}>
      <div class="p-resumo-nome"><span class="p-ponto"></span>${nomeLoteria(l)}</div>
      <p class="p-lbl">${t('dash.premio_estimado')}</p>
      <p class="p-premio">${this._base ? premio : '…'}</p>
      ${b && b.cash ? html`<p class="meta">${t('dash.cash_value')}: <b>${traduzirValor(b.cash)}</b></p>` : ''}
      <div class="p-resumo-meta">
        ${b && b.ultNum ? html`<span>${t('dash.concurso_num', { n: b.ultNum })}</span>` : ''}
        ${prox ? html`<span>${t('dash.proximo', { data: prox })}</span>` : ''}
        <span>${t('geral.sorteia_x', { dias: (DIAS[l] || []).map(diaCurto).join(', ') })}</span>
      </div>
      ${b && b.acumulou ? html`<span class="tag warn p-acum"><m3e-icon name="local_fire_department"></m3e-icon>${puro(t('dash.acumulou'))}</span>` : ''}
      ${this._hist && this._hist.length ? html`<div class="p-ultimo"><p class="p-lbl">${t('v7.dash.ultimo_resultado', { n: this._hist[0].c })}</p>
        <span class="bolas">${this._bolas(l, this._hist[0].n, this._extrasSorteio(this._hist[0]))}</span></div>` : ''}
    </section>`;
  }

  _carregando() { return html`<div class="centro p-carregando"><m3e-loading-indicator aria-label=${t('geral.carregando_pontos')}></m3e-loading-indicator></div>`; }
  _semHist() { return html`<p class="meta">${t('v7.dash.sem_historico')}</p>`; }

  _cardPrevisao() {
    const l = this._lot;
    return html`<section class="p-card p-prev" style=${estiloLot(l)}>
      <h2 class="p-cab"><span class="p-ponto r"></span>${t('dash.previsao')}<span class="meta">${nomeLoteria(l)}</span></h2>
      ${this._prev == null ? this._carregando() : !this._prev.length ? this._semHist() : html`<ul class="p-variantes">
        ${this._prev.map(p => html`<li><span class="p-motor">${puro(t('organizador.modo_' + p.motor))}</span>
          <span class="bolas">${this._bolas(l, l === 'supersete' && p.jogo.ssCols ? p.jogo.ssCols.map(c => c[0]) : p.jogo.numeros, this._extrasJogo(l, p.jogo))}</span></li>`)}
      </ul>`}
    </section>`;
  }

  _cardDesvio() {
    const l = this._lot, d = this._hist ? desvioPausas(l, this._hist) : null;
    return html`<section class="p-card p-desvio" style=${estiloLot(l)}>
      <h2 class="p-cab"><span class="p-ponto r"></span>${t('dash.desvio_pausas')}</h2>
      ${this._hist == null ? this._carregando() : !d ? this._semHist() : html`
        <p class="meta">${t('v7.dash.desvio_sub')}</p>
        <div class="p-desvio-top">${d.top.map(it => html`<div class="p-desvio-item" title="${t('v7.dash.atraso')}: ${it.atraso} · ${t('v7.dash.media')}: ${decimal(it.media, 1)}">
          <span class="bola lot">${l === 'supersete' ? it.v % 10 : rotuloNumero(l, it.v)}</span><b>${decimal(it.mult, 1)}×</b>
          ${l === 'supersete' ? html`<small class="meta">${t('v7.dash.coluna', { n: Math.floor(it.v / 10) + 1 })}</small>` : ''}</div>`)}</div>
`}
    </section>`;
  }

  _cardHistorico() {
    const l = this._lot;
    return html`<section class="p-card p-hist" style=${estiloLot(l)}>
      <h2 class="p-cab"><span class="p-ponto t"></span>${t('dash.historico_sorteios')}</h2>
      ${this._hist == null ? this._carregando() : !this._hist.length ? this._semHist() : html`<ul class="p-hist-lista">
        ${this._hist.slice(0, 4).map(h => html`<li><span class="p-hist-c"><b>#${h.c}</b><small>${dataCurta(h.d)}</small></span>
          <span class="bolas">${this._bolas(l, h.n, this._extrasSorteio(h))}</span></li>`)}
      </ul>`}
    </section>`;
  }

  render() {
    if (!this._pronto) return this._carregando();
    return html`
      ${this._seletor()}
      <div class="p-grade">
        ${this._hero()}
        ${this._resumo()}
        ${this._cardPrevisao()}
        ${this._cardDesvio()}
        ${this._cardHistorico()}
      </div>`;
  }
}
customElements.define('la-painel-inicio', LaPainelInicio);
