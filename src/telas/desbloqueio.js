import { LitElement, html } from 'lit';
import { t } from '../lib/i18n.js';
import { aviso } from '../lib/avisos.js';
import { desbloquear, entrarComSenha } from '../lib/biometria.js';
import { topoAcesso, rodapeAcesso, cartaoAcesso } from '../componentes/acesso.js';

// Tela de desbloqueio por biometria (renderGateBiometria do celular): marca do app, cadeado, "Usar biometria" e
// "Entrar com e-mail e senha" (este só depois de 2 tentativas sem sucesso — pedido de 12/12/2026). Aparece ao abrir o app com a biometria ligada e o prazo de 30 minutos vencido.
class LaDesbloqueio extends LitElement {
  static properties = { _ocupado: { state: true }, _falhas: { state: true } };
  constructor() { super(); this._falhas = 0; }
  createRenderRoot() { return this; }
  firstUpdated() { setTimeout(() => this._tentar(), 300); } // como o celular: já oferece a digital ao abrir
  async _tentar() {
    if (this._ocupado) return; this._ocupado = true;
    try { if (!await desbloquear()) { this._falhas++; aviso(t('biometria.nao_verificou')); } }
    finally { this._ocupado = false; }
  }
  render() {
    const corpo = html`
      <button type="button" class="la-btn ouro" ?disabled=${this._ocupado} @click=${() => this._tentar()}><m3e-icon name="fingerprint"></m3e-icon>${t('v7.ac.usar_bio')}</button>
      ${this._falhas >= 2 ? html`<button type="button" class="la-btn" @click=${() => entrarComSenha()}>${t('biometria.entrar_email_senha')}</button>` : ''}`;
    return html`<div class="ac">${topoAcesso()}${cartaoAcesso('lock', t('biometria.desbloqueie_titulo'), t('v7.ac.bio_sub'), corpo)}${rodapeAcesso()}</div>`;
  }
}
customElements.define('la-desbloqueio', LaDesbloqueio);
