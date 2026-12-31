import { LitElement, html } from 'lit';
import { t, idiomaAtual } from '../lib/i18n.js';
import { sb } from '../lib/supabase.js';
import { ir } from '../lib/rotas.js';
import { aviso, confirmar, alertar } from '../lib/avisos.js';
import { regras, estiloLot, logoLoteria } from '../lib/jogos.js';
import { historico } from '../lib/painel.js';
import { nomeLoteria } from '../lib/loterias.js';
import { ultimosGerados } from '../lib/jogos-gerados.js';
import { iconeCab } from '../lib/cabecalho.js';
import { colunas } from '../lib/colunas.js';

// Análises gráficas — o módulo inteiro do app ativo (motor de cálculo + as 8 telas em SVG: Frequências, Freq. por bola,
// Ondas, Resultados, Pausas, Desvios, Matriz e Previsão), copiado por scripts/extrair-legado.mjs analises para
// src/legado/analises.js, para as contas e os gráficos ficarem idênticos ao celular. Aqui ficam a área da tela (o
// módulo desenha dentro dela) e a ligação "enviar como palpite" da Previsão com a tela de palpite do app novo.
let M = null;                                    // módulo instalado (uma vez)
// A folha de detalhes do módulo (#an-sheet) é posta no <body>, fora do tema: leva para dentro do m3e-theme para ela
// usar as mesmas cores do app.
new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => {
  if (n.id === 'an-sheet') { const tema = document.querySelector('m3e-theme'); if (tema) tema.appendChild(n); }
}))).observe(document.body, { childList: true });
const area = document.createElement('div');      // onde o módulo desenha (o "app" do ativo)
area.className = 'an-area';

// Espera a tela de palpite do app novo ficar pronta (o ativo abria a tela e já marcava os números).
async function telaPalpite() {
  for (let i = 0; i < 60; i++) {
    const c = document.querySelector('la-adicionar-jogos');
    if (c && c._pronto) return c;
    await new Promise(r => setTimeout(r, 100));
  }
  return null;
}

async function carregar() {
  if (M) return M;
  await regras(); // as análises usam o histórico e as cores das loterias do app ativo
  const { instalarAnalises } = await import('../legado/analises.js');
  M = instalarAnalises({
    t, sb, toast: m => aviso(String(m).replace(/<[^>]+>/g, '')), laConfirm: confirmar, laAlerta: alertar, _idiomaAtual: idiomaAtual,
    SUPABASE_CONFIG: { url: import.meta.env.VITE_SUPABASE_URL, key: import.meta.env.VITE_SUPABASE_KEY },
    app: area, navBar: () => '',
    // "Enviar como palpite" (anPvAbrirPalpite): abre a tela de palpite do bolão e marca os números da combinação
    renderInserirJogoOrganizador: async bolaoId => { ir('/bolao/' + bolaoId + '/palpite'); await telaPalpite(); },
    _ijTrocarLoteria: () => { const c = document.querySelector('la-adicionar-jogos'), s = document.getElementById('ij-loteria'); if (c && s) c._trocarLoteria(s.value); },
    _ijSelSet: () => { const c = document.querySelector('la-adicionar-jogos'); return c ? c.sel : new Set(); },
    _ijRenderGrade: () => { const c = document.querySelector('la-adicionar-jogos'); if (c) c._att(); },
    _ijAtualizarPreview: () => {
      const c = document.querySelector('la-adicionar-jogos'); if (!c) return;
      const me = document.getElementById('ij-mes'), te = document.getElementById('ij-time');
      if (me && me.value) c.mes = me.value;
      if (te && te.value) c.time = te.value;
      c._att();
    }
  });
  return M;
}

class LaAnalises extends LitElement {
  static properties = { ferr: { type: String }, _pronto: { state: true }, _erro: { state: true }, _escolher: { state: true }, _sel: { state: true }, _visao: { state: true } };
  createRenderRoot() { return this; }
  async connectedCallback() {
    super.connectedCallback();
    try { await carregar(); this._pronto = true; } catch (e) { this._erro = e.message; }
    // troca de idioma: o módulo das análises (HTML próprio) é redesenhado na hora, na análise que estiver aberta
    this._idioma = () => { if (this._pronto) M.renderAnalises(this._ferrAtual()); };
    window.addEventListener('la-idioma', this._idioma);
    // Cartão "Visão da loteria" (Figma): acompanha a loteria e o período escolhidos nos filtros do módulo das análises
    this._carregarVisao();
    this._mudou = () => { clearTimeout(this._tv); this._tv = setTimeout(() => this._carregarVisao(), 350); };
    this.addEventListener('change', this._mudou);
  }
  async _carregarVisao() {
    let st = {}; try { st = JSON.parse(localStorage.getItem('la_an') || 'null') || {}; } catch (e) { /* padrão */ }
    const l = st.l || 'megasena', p = st.p == null ? 24 : Number(st.p);
    try {
      const h = await historico(l, 300), n = p > 0 ? h.slice(0, p) : h;
      const nums = n.reduce((a, x) => a + x.n.length, 0);
      this._visao = { l, sorteios: n.length, numeros: nums, media: n.length ? nums / n.length : 0 };
    } catch (e) { this._visao = { l, sorteios: 0, numeros: 0, media: 0 }; }
  }
  disconnectedCallback() { super.disconnectedCallback(); window.removeEventListener('la-idioma', this._idioma); if (this._mudou) this.removeEventListener('change', this._mudou); clearTimeout(this._tv); }
  // "Enviar ao gerador" do Desktop (Desvios e Resultados): modo de escolha — tocar num número marca/desmarca (no lugar
  // de abrir o detalhe) e o botão leva ao Gerar Jogos com esses números já fixos.
  _ferrAtual() { const s = [...this.querySelectorAll('.an-host select')].find(x => /anSelFerr/.test(x.getAttribute('onchange') || '')); return s ? s.value : (this.ferr || ''); }
  _lotAtual() { try { return (JSON.parse(localStorage.getItem('la_an') || 'null') || {}).l || 'megasena'; } catch (e) { return 'megasena'; } }
  _clique(ev) {
    if (!this._escolher) return;
    const alvo = ev.target.closest('.an-lin, .an-ball'); if (!alvo || !this.querySelector('.an-host').contains(alvo)) return;
    const bola = alvo.classList.contains('an-ball') ? alvo : alvo.querySelector('.an-ball'); if (!bola) return;
    ev.preventDefault(); ev.stopPropagation();
    const n = parseInt(bola.textContent, 10); if (isNaN(n)) return;
    const s = new Set(this._sel || []); s.has(n) ? s.delete(n) : s.add(n); this._sel = s; this._pintar();
  }
  _pintar() { const s = this._sel || new Set(); this.querySelectorAll('.an-host .an-ball').forEach(b => b.classList.toggle('an-sel', this._escolher && s.has(parseInt(b.textContent, 10)))); }
  _enviar() {
    const nums = [...(this._sel || [])].sort((a, b) => a - b);
    if (!nums.length) { aviso(t('v7.fx.selecione_numero')); return; }
    try { sessionStorage.setItem('la7_fixos_gerador', JSON.stringify({ l: this._lotAtual(), nums })); } catch (e) {}
    aviso(t('v7.fx.toast_fixos', { n: nums.length }).replace(/^\S+\s/, ''));
    this._escolher = false; this._sel = new Set(); ir('/gerar');
  }
  firstUpdated() {
    this.addEventListener('click', e => this._clique(e), true);
    new MutationObserver(() => { if (this._escolher) this._pintar(); const f = this._ferrAtual(); if (f !== this._ferrVisto) { this._ferrVisto = f; if (!['desvios', 'resultados'].includes(f)) { this._escolher = false; } this.requestUpdate(); } }).observe(this, { childList: true, subtree: true });
  }

  updated(m) {
    if (!this._pronto) return;
    const alvo = this.querySelector('.an-host');
    if (alvo && area.parentNode !== alvo) alvo.appendChild(area);
    if (m.has('_pronto') || m.has('ferr')) M.renderAnalises(this.ferr || '');
  }
  render() {
    if (this._erro) return html`<div class="tela"><div class="erro" role="alert"><span>${this._erro}</span></div></div>`;
    if (!this._pronto) return html`<div class="centro"><m3e-loading-indicator aria-label=${t('geral.carregando_pontos')}></m3e-loading-indicator></div>`;
    // Facilidade de uso (10/12): as ferramentas sobre o histórico que o Desktop tem no gerador ficam também aqui, no
    // painel de Análises — um lugar só para estatística (o Gerar Jogos continua com os atalhos).
    const l = ultimosGerados.loteria || 'megasena';
    const extras = [['query_stats', 'v7.fx.estatisticas', 'v7.fx.estatisticas_sub', '/ferramentas/estatisticas/' + l],
      ['format_list_numbered', 'v7.fx.mais_sorteados', 'v7.fx.mais_sorteados_sub', '/ferramentas/mais-sorteados/' + l],
      ['pie_chart', 'v7.fx.padroes', 'v7.fx.padroes_sub', '/ferramentas/padroes/' + l],
      ['verified', 'v7.fx.painel_qualidade', 'v7.fx.qualidade_sub', '/qualidade/' + l],
      ['fact_check', 'v7.conf.titulo', 'v7.fx.conferir_sub', '/conferir/' + l]];
    const podeEscolher = ['desvios', 'resultados'].includes(this._ferrAtual());
    const v = this._visao, logo = v && logoLoteria(v.l);
    const visao = !this.ferr && v ? html`<section class="la-cartao an-visao" style=${estiloLot(v.l)}>
      <div class="an-visao-cab">${logo ? html`<span class="la-chip-lot g"><img src=${logo} alt=${nomeLoteria(v.l)} height="30"></span>` : html`<span class="la-icone-q"><m3e-icon name="insights"></m3e-icon></span>`}
        <div><b>${t('v7.an.visao')}</b><small class="la-linha-sub">${nomeLoteria(v.l)}</small></div></div>
      <div class="an-visao-nums">
        <div><small>${t('v7.an.numeros')}</small><b>${v.numeros.toLocaleString(idiomaAtual())}</b></div>
        <div><small>${t('v7.an.sorteios')}</small><b>${v.sorteios.toLocaleString(idiomaAtual())}</b></div>
        <div><small>${t('v7.an.media')}</small><b>${v.media.toLocaleString(idiomaAtual(), { maximumFractionDigits: 1 })}</b></div>
      </div></section>` : '';
    return html`<div class="tela analises"><header class="la-cab so-pc">${iconeCab('insights')}<div><h1>${t('an.titulo')}</h1><p>${t('an.sub')}</p></div></header>${visao}<div class="an-host"></div>
      ${podeEscolher ? html`<div class="an-escolher ${this._escolher ? 'on' : ''}">${this._escolher
        ? html`<span class="meta">${t('v7.fx.escolher_gerador_dica')}</span><div class="acoes"><m3e-button variant="text" @click=${() => { this._escolher = false; this._sel = new Set(); this._pintar(); }}>${t('geral.cancelar')}</m3e-button>
          <m3e-button variant="filled" @click=${() => this._enviar()}><m3e-icon slot="icon" name="send"></m3e-icon>${t('v7.fx.enviar_gerador')} (${(this._sel || new Set()).size})</m3e-button></div>`
        : html`<m3e-button variant="tonal" @click=${() => { this._escolher = true; this._sel = new Set(); }}><m3e-icon slot="icon" name="touch_app"></m3e-icon>${t('v7.fx.escolher_gerador')}</m3e-button>`}</div>` : ''}
      ${!this.ferr ? html`<section class="painel an-mais"><h2>${t('v7.fx.mais_ferramentas')}</h2>
        <m3e-action-list class="em-colunas" style=${colunas(extras.length, 5)}>${extras.map(([ic, tit, sub, rota]) => html`<m3e-list-action @click=${() => ir(rota)}><m3e-icon slot="leading" name=${ic}></m3e-icon>
          <span class="nm">${t(tit)}</span><span slot="supporting-text" class="sub">${t(sub)}</span><m3e-icon slot="trailing" name="chevron_right"></m3e-icon></m3e-list-action>`)}</m3e-action-list>
      </section>` : ''}</div>`;
  }
}
customElements.define('la-analises', LaAnalises);
