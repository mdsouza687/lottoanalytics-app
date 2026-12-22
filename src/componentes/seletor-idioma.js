import { LitElement, html } from 'lit';
import { t, IDIOMAS, idiomaAtual, definirIdioma } from '../lib/i18n.js';

// Seletor de idioma do topo (entrada e Página Inicial), como o menu de bandeiras do app atual.
let seq = 0;
const SIGLA = { 'pt-BR': 'PT', 'en-US': 'EN', 'en-GB': 'UK', 'es-ES': 'ES', 'it-IT': 'IT' };

class LaSeletorIdioma extends LitElement {
  createRenderRoot() { return this; }
  constructor() { super(); this._id = 'menu-idioma-' + (++seq); }
  render() {
    const atual = idiomaAtual();
    return html`
      <m3e-button variant="text" aria-label=${t('v7.idioma')} title=${t('v7.idioma')}>
        <m3e-icon slot="icon" name="language"></m3e-icon>
        <m3e-menu-trigger for=${this._id}><span class="idioma-sigla">${SIGLA[atual]}</span></m3e-menu-trigger>
      </m3e-button>
      <m3e-menu id=${this._id}>
        ${IDIOMAS.map(i => html`
          <m3e-menu-item @click=${() => definirIdioma(i.codigo)}>
            ${i.rotulo}${i.codigo === atual ? html`<m3e-icon slot="trailing-icon" name="check"></m3e-icon>` : ''}
          </m3e-menu-item>`)}
      </m3e-menu>`;
  }
}
customElements.define('la-seletor-idioma', LaSeletorIdioma);
