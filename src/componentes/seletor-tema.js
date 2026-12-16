import { LitElement, html } from 'lit';
import { t } from '../lib/i18n.js';
import { preferenciaTema, definirTema } from '../lib/tema.js';

// Tema claro, escuro ou automático só com ícones; o nome fica na dica e no leitor de tela.
class LaSeletorTema extends LitElement {
  createRenderRoot() { return this; }
  render() {
    const tema = preferenciaTema();
    return html`
      <m3e-segmented-button class="seletor-tema" aria-label=${t('v7.tema')}
        @click=${e => { const s = e.target.closest('m3e-button-segment'); if (s) definirTema(s.getAttribute('value')); }}>
        <m3e-button-segment value="light" ?checked=${tema === 'light'} aria-label=${t('v7.tema.claro')} title=${t('v7.tema.claro')}><m3e-icon name="light_mode"></m3e-icon></m3e-button-segment>
        <m3e-button-segment value="dark" ?checked=${tema === 'dark'} aria-label=${t('v7.tema.escuro')} title=${t('v7.tema.escuro')}><m3e-icon name="dark_mode"></m3e-icon></m3e-button-segment>
        <m3e-button-segment value="auto" ?checked=${tema === 'auto'} aria-label=${t('v7.tema.auto')} title=${t('v7.tema.auto')}><m3e-icon name="brightness_auto"></m3e-icon></m3e-button-segment>
      </m3e-segmented-button>`;
  }
}
customElements.define('la-seletor-tema', LaSeletorTema);
