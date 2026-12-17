import { LitElement, html } from 'lit';
import { t, idiomaAtual } from '../lib/i18n.js';
import { rpc } from '../lib/supabase.js';

// "Prêmios de Loterias Recebidos": total geral do app e bilhetes ganhadores (rpc pública, só números agregados).
// Mostrado na tela de entrada e na Página Inicial, como no app atual. Some se não houver total.
class LaPremiosPagos extends LitElement {
  static properties = { rico: { type: Boolean }, _total: { state: true }, _bilhetes: { state: true }, _boloes: { state: true }, _mostrado: { state: true } };
  createRenderRoot() { return this; }
  async connectedCallback() {
    super.connectedCallback();
    // total de bolões ativos de TODOS os organizadores (indicador geral, nada pessoal); se falhar, o selo simplesmente não aparece
    rpc('rpc_boloes_ativos_publico').then(n => { this._boloes = Number(n || 0); }, () => {});
    try {
      const d = await rpc('rpc_estatisticas_publicas');
      const l = Array.isArray(d) ? d[0] : d;
      this._total = Number(l && l.total_premios || 0);
      this._bilhetes = Number(l && l.bilhetes_ganhadores || 0);
    } catch (e) { this._total = 0; }
  }
  // O valor "sobe" de zero até o total quando aparece (contador), como um placar; sem animação para quem pediu menos movimento.
  updated(m) {
    if (!m.has('_total') || !(this._total > 0)) return;
    const alvo = this._total;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { this._mostrado = alvo; return; }
    const ini = performance.now(), dur = 1400;
    const passo = agora => {
      const p = Math.min(1, (agora - ini) / dur), e = 1 - Math.pow(1 - p, 3);
      this._mostrado = alvo * e;
      if (p < 1) requestAnimationFrame(passo);
    };
    requestAnimationFrame(passo);
  }

  render() {
    if (!(this._total > 0)) return html``;
    const loc = idiomaAtual();
    const valor = (this._mostrado ?? 0).toLocaleString(loc, { style: 'currency', currency: 'BRL', minimumFractionDigits: 2, maximumFractionDigits: 2 });
    // Versão da Página Inicial (atributo "rico"): o total em destaque e, embaixo, os dois números do app lado a lado
    // (bilhetes ganhadores e bolões ativos de todos os organizadores), cada um com seu ícone.
    if (this.rico) {
      const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
      const rotBilhetes = cap(String(t('auth.bilhetes_ganhadores_n', { n: '' })).replace(/\s+/g, ' ').trim());
      return html`
        <div class="premios-pagos pp-rico" role="group" aria-label=${t('auth.premios_pagos_titulo')}>
          <div class="pp-r-cab"><span class="pp-r-ico" aria-hidden="true"><m3e-icon name="trophy" filled></m3e-icon></span><span class="pp-r-tit">${t('auth.premios_pagos_titulo')}</span></div>
          <div class="pp-r-valor num">${valor}</div>
          <div class="pp-r-stats">
            <div class="pp-r-stat"><span class="pp-r-sico" aria-hidden="true"><m3e-icon name="confirmation_number"></m3e-icon></span>
              <div><b class="num">${this._bilhetes.toLocaleString(loc)}</b><small>${rotBilhetes}</small></div></div>
            ${this._boloes > 0 ? html`<div class="pp-r-stat"><span class="pp-r-sico" aria-hidden="true"><m3e-icon name="groups"></m3e-icon></span>
              <div><b class="num">${this._boloes.toLocaleString(loc)}</b><small>${t('v7.ini.boloes_todos')}</small></div></div>` : ''}
          </div>
        </div>`;
    }
    return html`
      <div class="premios-pagos" role="group" aria-label=${t('auth.premios_pagos_titulo')}>
        <div class="pp-icone" aria-hidden="true"><m3e-icon name="trophy"></m3e-icon></div>
        <div class="pp-titulo">${t('auth.premios_pagos_titulo')}</div>
        <div class="pp-valor num">${valor}</div>
        <div class="pp-chips">
          <div class="pp-bilhetes num"><m3e-icon name="confirmation_number" aria-hidden="true"></m3e-icon>${t('auth.bilhetes_ganhadores_n', { n: this._bilhetes.toLocaleString(loc) })}</div>
          ${this._boloes > 0 ? html`<div class="pp-bilhetes num"><m3e-icon name="groups" aria-hidden="true"></m3e-icon>${this._boloes.toLocaleString(loc)} ${t('v7.land.stat_boloes').toLowerCase()}</div>` : ''}
        </div>
      </div>`;
  }
}
customElements.define('la-premios-pagos', LaPremiosPagos);
