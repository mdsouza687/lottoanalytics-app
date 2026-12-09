import { LitElement, html } from 'lit';
import { t } from '../lib/i18n.js';
import { temaAtual, definirTema } from '../lib/tema.js';

// Tema claro/escuro só com ícones (sol e lua); o nome fica na dica e no leitor de tela.
class LaSeletorTema extends LitElement {
  createRenderRoot() { return this; }
  render() {
    const tema = temaAtual();
    return html`
      <m3e-segmented-button class="seletor-tema" aria-label=${t('v7.tema')}
        @click=${e => { const s = e.target.closest('m3e-button-segment'); if (s) definirTema(s.getAttribute('value')); }}>
        <m3e-button-segment value="light" ?checked=${tema === 'light'} aria-label=${t('v7.tema.claro')} title=${t('v7.tema.claro')}><m3e-icon name="light_mode"></m3e-icon></m3e-button-segment>
        <m3e-button-segment value="dark" ?checked=${tema === 'dark'} aria-label=${t('v7.tema.escuro')} title=${t('v7.tema.escuro')}><m3e-icon name="dark_mode"></m3e-icon></m3e-button-segment>
      </m3e-segmented-button>`;
  }
}
customElements.define('la-seletor-tema', LaSeletorTema);
