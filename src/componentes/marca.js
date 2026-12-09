import { LitElement, html } from 'lit';
import { t } from '../lib/i18n.js';

// Marca do app: ícone original + LOTTO|ANALYTICS + frase de abertura (como na entrada e na Página Inicial atuais).
class LaMarca extends LitElement {
  static properties = { compacta: { type: Boolean } };
  createRenderRoot() { return this; }
  render() {
    return html`
      <div class="marca ${this.compacta ? 'compacta' : ''}">
        <img class="marca-icone" src="./icons/icon-512.png" alt="" width="96" height="96">
        <div class="marca-nome" aria-label="LottoAnalytics"><span>LOTTO</span><span class="marca-a">ANALYTICS</span></div>
        <p class="marca-sub">${t('auth.abertura_sub')}</p>
      </div>`;
  }
}
customElements.define('la-marca', LaMarca);
