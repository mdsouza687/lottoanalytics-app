import { LitElement, html } from 'lit';
import { t } from '../lib/i18n.js';
import { aviso } from '../lib/avisos.js';
import { desbloquear, entrarComSenha } from '../lib/biometria.js';
import '../componentes/marca.js';

// Tela de desbloqueio por biometria (renderGateBiometria do celular): marca do app, cadeado, "Usar biometria" e
// "Entrar com e-mail e senha". Aparece ao abrir o app com a biometria ligada e o prazo de 30 minutos vencido.
class LaDesbloqueio extends LitElement {
  static properties = { _ocupado: { state: true } };
  createRenderRoot() { return this; }
  firstUpdated() { setTimeout(() => this._tentar(), 300); } // como o celular: já oferece a digital ao abrir
  async _tentar() {
    if (this._ocupado) return; this._ocupado = true;
    try { if (!await desbloquear()) aviso(t('biometria.nao_verificou')); }
    finally { this._ocupado = false; }
  }
  render() {
    return html`<div class="abertura desbloqueio">
      <la-marca></la-marca>
      <section class="abertura-form desbloqueio-cartao">
        <m3e-icon name="lock" class="desbloqueio-ico"></m3e-icon>
        <h2>${t('biometria.desbloqueie_titulo')}</h2>
        <m3e-button variant="filled" ?disabled=${this._ocupado} @click=${() => this._tentar()}><m3e-icon slot="icon" name="fingerprint"></m3e-icon>${t('biometria.usar_biometria')}</m3e-button>
        <m3e-button variant="text" @click=${() => entrarComSenha()}>${t('biometria.entrar_email_senha')}</m3e-button>
      </section>
    </div>`;
  }
}
customElements.define('la-desbloqueio', LaDesbloqueio);
