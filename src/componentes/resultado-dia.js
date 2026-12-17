import { LitElement, html } from 'lit';
import { ifDefined } from 'lit/directives/if-defined.js';
import { svg } from 'lit';
import { t } from '../lib/i18n.js';

// Carrossel dos resultados do dia da Página Inicial ("Último resultado").
// Recebe a lista pronta (`itens`) e uma função que desenha cada item (`renderItem`); aqui fica só o que é do carrossel:
//  · todos os resultados ficam empilhados no mesmo lugar (só o atual aparece): a altura é a do maior, então a página não pula na troca;
//  · troca sozinho a cada INTERVALO ms, na ordem recebida, voltando ao primeiro depois do último;
//  · para enquanto o mouse está em cima ou o foco está dentro, e quando a aba está escondida ou o cartão fora da tela;
//  · botão Pausar/Continuar (a pessoa decide) e bolinhas para ir direto a um resultado (clicar reinicia a contagem);
//  · quem pediu "menos movimento" no aparelho começa pausado (sem fade) e troca à mão pelas bolinhas;
//  · um único resultado: sem bolinhas, sem botão, sem timer.
// Acessibilidade (padrão de carrossel da WAI-ARIA): região com nome, leitura automática só quando está parado, bolinhas
// com nome ("Resultado 2 de 4: Quina") e aria-current na atual.
const INTERVALO = 7000;
const sem = s => String(s);
// Ícones de pausa e de continuar em SVG próprio (não dependem da fonte de ícones do app)
const ICONE_PAUSA = svg`<path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/>`;
const ICONE_TOCAR = svg`<path d="M8 5.5v13l11-6.5z"/>`;

class LaResultadoDia extends LitElement {
  static properties = {
    itens: { attribute: false }, renderItem: { attribute: false },
    _i: { state: true }, _manual: { state: true }, _hover: { state: true }, _escondido: { state: true }, _fora: { state: true },
  };
  createRenderRoot() { return this; }

  constructor() {
    super();
    this.itens = null; this._i = 0; this._hover = false; this._escondido = document.hidden; this._fora = false;
    this._menosMovimento = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this._manual = this._menosMovimento; // pausado pelo usuário (ou pelo aparelho)
    this._timer = null;
    this._aoVisibilidade = () => { this._escondido = document.hidden; };
  }

  connectedCallback() {
    super.connectedCallback();
    document.addEventListener('visibilitychange', this._aoVisibilidade);
    if ('IntersectionObserver' in window) {
      this._io = new IntersectionObserver(es => { this._fora = !es[es.length - 1].isIntersecting; }, { threshold: 0.2 });
      this._io.observe(this);
    }
  }
  disconnectedCallback() {
    super.disconnectedCallback();
    document.removeEventListener('visibilitychange', this._aoVisibilidade);
    if (this._io) this._io.disconnect();
    clearTimeout(this._timer);
  }

  get _n() { return Array.isArray(this.itens) ? this.itens.length : 0; }
  get _rodando() { return this._n > 1 && !this._manual && !this._hover && !this._escondido && !this._fora; }

  updated(m) {
    // lista nova (ex.: depois de Atualizar resultados): volta ao primeiro, sem sair do lugar se o índice ainda existe
    if (m.has('itens') && this._i >= this._n) this._i = 0;
    this._agendar();
  }
  // Uma troca por vez: cada render reprograma o próximo salto só se estiver rodando.
  _agendar() {
    clearTimeout(this._timer);
    if (!this._rodando) return;
    this._timer = setTimeout(() => { this._i = (this._i + 1) % this._n; }, INTERVALO);
  }

  _ir(i) { this._i = i; this._agendar(); }
  _alternar() { this._manual = !this._manual; }

  render() {
    const cab = html`<div class="la-secao-cab"><h2>${t('v7.ini.ultimo')}</h2></div>`;
    if (this.itens == null) return html`${cab}<div class="la-bolas" aria-hidden="true">${[1, 2, 3, 4, 5, 6].map(() => html`<span class="la-bola la-esqueleto"></span>`)}</div>`;
    if (!this._n) return html`${cab}<p class="la-vazio">${t('v7.dash.sem_historico')}</p>`;
    const n = this._n, i = Math.min(this._i, n - 1), varios = n > 1;
    const rodando = this._rodando;
    return html`<div class="ru" role="region" aria-roledescription=${ifDefined(varios ? 'carousel' : undefined)} aria-label=${t('v7.ini.res_regiao')}
        @pointerenter=${e => { if (e.pointerType === 'mouse') this._hover = true; }} @pointerleave=${e => { if (e.pointerType === 'mouse') this._hover = false; }}
        @focusin=${e => { if (e.target.matches(':focus-visible')) this._hover = true; }} @focusout=${() => { this._hover = false; }}>
      <div class="ru-slides" aria-live=${rodando ? 'off' : 'polite'} aria-atomic="false">
        ${this.itens.map((x, k) => html`<div class="ru-slide ${k === i ? 'ativo' : ''}" ?inert=${k !== i} aria-hidden=${k === i ? 'false' : 'true'}>${this.renderItem(x)}</div>`)}
      </div>
      ${varios ? html`<div class="ru-ctl">
        <div class="ru-pontos" role="group" aria-label=${t('v7.ini.res_regiao')}>${this.itens.map((x, k) => html`<button type="button" class="ru-ponto ${k === i ? 'ativo' : ''}"
          aria-label=${sem(t('v7.ini.res_n_de_total', { n: k + 1, total: n, nome: x.nome || '' }))} aria-current=${k === i ? 'true' : 'false'} @click=${() => this._ir(k)}></button>`)}</div>
        <button type="button" class="ru-pausa" aria-label=${this._manual ? t('v7.ini.res_continuar') : t('v7.ini.res_pausar')} aria-pressed=${this._manual ? 'true' : 'false'}
          title=${this._manual ? t('v7.ini.res_continuar') : t('v7.ini.res_pausar')} @click=${() => this._alternar()}>
          <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true">${this._manual ? ICONE_TOCAR : ICONE_PAUSA}</svg></button>
      </div>` : ''}
    </div>`;
  }
}
customElements.define('la-resultado-dia', LaResultadoDia);
