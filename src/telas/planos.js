import { LitElement, html } from 'lit';
import { t, idiomaAtual } from '../lib/i18n.js';
import { conta, aoMudarConta, carregarConta } from '../lib/conta.js';
import { EMAIL_SUPORTE } from '../lib/site.js';

// Planos: o que a pessoa tem hoje (PRO ativo, teste gratuito com os dias que faltam, ou sem acesso PRO) e o aviso de que a
// troca de plano pelo app chega em breve. Os planos e preços ainda não foram definidos, então nada é inventado aqui:
// quando existirem, entram nesta tela (e o pagamento junto). Dados: a mesma conta da casca (lib/conta.js).
const DIA = 864e5;
const dataLonga = iso => new Date(iso).toLocaleDateString(idiomaAtual(), { day: '2-digit', month: 'long', year: 'numeric' });

class LaPlanos extends LitElement {
  static properties = { _c: { state: true } };
  createRenderRoot() { return this; }

  connectedCallback() {
    super.connectedCallback();
    this._c = conta();
    this._off = aoMudarConta(c => { this._c = { ...c }; });
    if (!conta().carregado) carregarConta().catch(() => {});
  }
  disconnectedCallback() { super.disconnectedCallback(); this._off && this._off(); }

  _meuPlano(c) {
    if (!c || !c.carregado) return html`<div class="la-esqueleto" style="height:64px"></div>`;
    const p = c.pro;
    if (p && p.tipo === 'ativo') return html`
      <div class="pl-plano">
        <span class="la-selo ok"><m3e-icon name="verified" aria-hidden="true"></m3e-icon>PRO</span>
        <p class="pl-texto">${t('v7.planos.pro_ativo')}</p>
      </div>`;
    if (p && p.tipo === 'teste') {
      const dias = Math.max(0, Math.ceil((new Date(p.ate).getTime() - Date.now()) / DIA));
      return html`
        <div class="pl-plano">
          <span class="la-selo alerta"><m3e-icon name="hourglass_top" aria-hidden="true"></m3e-icon>${t('v7.planos.teste_gratis')}</span>
          <p class="pl-destaque"><b>${dias}</b> ${t(dias === 1 ? 'v7.planos.dia_restante' : 'v7.planos.dias_restantes')}</p>
          <p class="pl-texto">${t('v7.planos.teste_ate', { data: dataLonga(p.ate) })}</p>
        </div>`;
    }
    return html`
      <div class="pl-plano">
        <span class="la-selo"><m3e-icon name="lock" aria-hidden="true"></m3e-icon>${t('v7.planos.sem_pro')}</span>
        <p class="pl-texto">${t('v7.planos.sem_pro_txt')}</p>
      </div>`;
  }

  render() {
    const c = this._c;
    return html`
      <div class="pl">
        <header class="la-cab"><div><h1>${t('v7.planos.titulo')}</h1><p>${t('v7.planos.sub')}</p></div></header>
        <div class="pl-colunas">
          <section class="la-cartao">
            <div class="la-secao-cab"><h2>${t('v7.planos.meu_plano')}</h2></div>
            ${this._meuPlano(c)}
          </section>
          <section class="la-cartao">
            <div class="la-secao-cab"><h2>${t('v7.planos.trocar')}</h2><span class="la-selo"><m3e-icon name="schedule" aria-hidden="true"></m3e-icon>${t('v7.planos.em_breve')}</span></div>
            <p class="pl-texto">${t('v7.planos.trocar_txt')}</p>
            <div><a class="la-btn" href=${'mailto:' + EMAIL_SUPORTE}><m3e-icon name="mail" aria-hidden="true"></m3e-icon>${t('v7.planos.falar_suporte')}</a></div>
          </section>
        </div>
      </div>`;
  }
}
customElements.define('la-planos', LaPlanos);
