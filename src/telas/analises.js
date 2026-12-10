import { LitElement, html } from 'lit';
import { t, idiomaAtual } from '../lib/i18n.js';
import { sb } from '../lib/supabase.js';
import { ir } from '../lib/rotas.js';
import { aviso, confirmar, alertar } from '../lib/avisos.js';
import { regras } from '../lib/jogos.js';
import { ultimosGerados } from '../lib/jogos-gerados.js';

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
  static properties = { ferr: { type: String }, _pronto: { state: true }, _erro: { state: true } };
  createRenderRoot() { return this; }
  async connectedCallback() {
    super.connectedCallback();
    try { await carregar(); this._pronto = true; } catch (e) { this._erro = e.message; }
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
    return html`<div class="tela analises" style="max-width:880px"><div class="an-host"></div>
      ${!this.ferr ? html`<section class="painel an-mais"><h2>${t('v7.fx.mais_ferramentas')}</h2>
        <m3e-action-list>${extras.map(([ic, tit, sub, rota]) => html`<m3e-list-action @click=${() => ir(rota)}><m3e-icon slot="leading" name=${ic}></m3e-icon>
          <span class="nm">${t(tit)}</span><span slot="supporting-text" class="sub">${t(sub)}</span><m3e-icon slot="trailing" name="chevron_right"></m3e-icon></m3e-list-action>`)}</m3e-action-list>
      </section>` : ''}</div>`;
  }
}
customElements.define('la-analises', LaAnalises);
