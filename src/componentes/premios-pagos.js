import { LitElement, html } from 'lit';
import { t, idiomaAtual } from '../lib/i18n.js';
import { rpc } from '../lib/supabase.js';

// "Prêmios de Loterias Recebidos": total geral do app e bilhetes ganhadores (rpc pública, só números agregados).
// Mostrado na tela de entrada e na Página Inicial, como no app atual. Some se não houver total.
class LaPremiosPagos extends LitElement {
  static properties = { _total: { state: true }, _bilhetes: { state: true }, _mostrado: { state: true } };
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
    return html`
      <div class="premios-pagos" role="group" aria-label=${t('auth.premios_pagos_titulo')}>
        <div class="pp-icone" aria-hidden="true"><m3e-icon name="trophy"></m3e-icon></div>
        <div class="pp-titulo">${t('auth.premios_pagos_titulo')}</div>
        <div class="pp-valor num">${valor}</div>
        <div class="pp-bilhetes num"><m3e-icon name="confirmation_number" aria-hidden="true"></m3e-icon>${t('auth.bilhetes_ganhadores_n', { n: this._bilhetes.toLocaleString(loc) })}</div>
      </div>`;
  }
}
customElements.define('la-premios-pagos', LaPremiosPagos);
