import { LitElement, html } from 'lit';
import { t } from '../lib/i18n.js';

class LaEmBreve extends LitElement {
  static properties = { titulo: {} };
  createRenderRoot() { return this; }
  render() {
    return html`<div class="tela" style="max-width:760px"><header><h1>${this.titulo}</h1></header>
      <div class="vazio"><span class="material-symbols-outlined" aria-hidden="true">construction</span><span>${t('v7.inicio.em_construcao')}</span></div></div>`;
  }
}
customElements.define('la-em-breve', LaEmBreve);
