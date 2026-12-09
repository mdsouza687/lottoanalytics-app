import { LitElement, html } from 'lit';
import { t, idiomaAtual } from '../lib/i18n.js';
import { rpc } from '../lib/supabase.js';

// "Prêmios de Loterias Recebidos": total geral do app e bilhetes ganhadores (rpc pública, só números agregados).
// Mostrado na tela de entrada e na Página Inicial, como no app atual. Some se não houver total.
class LaPremiosPagos extends LitElement {
  static properties = { _total: { state: true }, _bilhetes: { state: true } };
  createRenderRoot() { return this; }
  async connectedCallback() {
    super.connectedCallback();
    try {
      const d = await rpc('rpc_estatisticas_publicas');
      const l = Array.isArray(d) ? d[0] : d;
      this._total = Number(l && l.total_premios || 0);
      this._bilhetes = Number(l && l.bilhetes_ganhadores || 0);
    } catch (e) { this._total = 0; }
  }
  render() {
    if (!(this._total > 0)) return html``;
    const loc = idiomaAtual() === 'en-GB' ? 'en-GB' : idiomaAtual();
    const valor = this._total.toLocaleString(loc, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    return html`
      <div class="premios-pagos" role="group" aria-label=${t('auth.premios_pagos_titulo')}>
        <div class="pp-titulo">${t('auth.premios_pagos_titulo')}</div>
        <div class="pp-valor num"><span class="pp-moeda">R$</span>${[...valor].map(c => /\d/.test(c) ? html`<span class="pp-dig">${c}</span>` : html`<span class="pp-sep">${c}</span>`)}</div>
        <div class="pp-bilhetes num">${t('auth.bilhetes_ganhadores_n', { n: this._bilhetes.toLocaleString(loc) })}</div>
      </div>`;
  }
}
customElements.define('la-premios-pagos', LaPremiosPagos);
