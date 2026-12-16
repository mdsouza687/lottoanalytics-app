import { LitElement, html } from 'lit';
import { unsafeHTML } from 'lit/directives/unsafe-html.js';
import { t } from '../lib/i18n.js';
import { rpc } from '../lib/supabase.js';
import { ir } from '../lib/rotas.js';
import { nomeLoteria, iconeBolao } from '../lib/loterias.js';
import { estiloLot, logoLoteria } from '../lib/jogos.js';
import { conta } from '../lib/conta.js';
import '../componentes/premios-estimados.js';

// Meus Bolões, com tudo o que a tela do app ativo tem (renderMeusBoloes / _bolaoCardHtml):
// aviso dos convites que estão na Página Inicial · filtro Ativos (n) | Inativos (n) · cartão por bolão com
// ícone do organizador, nome, loteria · concurso (ou Multi-Loteria), nº das cotas, "Aguardando ativação" e a situação.
// Vazios e erro com "Tentar de novo". Embaixo, os prêmios estimados (tocar abre o resultado), como no ativo.
let filtro = 'ativos'; // lembrado enquanto o app está aberto, como no ativo

class LaBoloes extends LitElement {
  static properties = { _lista: { state: true }, _erro: { state: true } };
  createRenderRoot() { return this; }
  connectedCallback() { super.connectedCallback(); this._carregar(); }

  async _carregar() {
    this._erro = ''; this._lista = null;
    try { this._lista = (await rpc('rpc_participante_meus_boloes', undefined, 20000)) || []; }
    catch (e) { this._erro = e.message === 'tempo' ? t('boloes.tempo_esgotado') : e.message; }
  }

  _cota(b) {
    if (b.cota_inicio == null || b.cota_fim == null) return '';
    return b.cota_inicio === b.cota_fim ? t('boloes.cota_no', { n: b.cota_inicio }) : t('boloes.cotas_no_a', { ini: b.cota_inicio, fim: b.cota_fim });
  }

  _cartao(b) {
    const situacao = t('boloes.status_' + b.convite_status);
    const loteria = b.multi_loteria ? html`<span class="la-selo ouro"><m3e-icon name="layers"></m3e-icon>${t('boloes.multi_loteria')}</span>` : this._chip(b.loteria);
    const ativo = b.ativado_em;
    return html`
      <button type="button" class="la-cartao bol-card ${b.encerrado ? 'encerrado' : ''}" @click=${() => ir('/bolao/' + b.bolao_id)}>
        <span class="bol-titulo"><span class="la-icone-q"><m3e-icon name=${iconeBolao(b.icone)}></m3e-icon></span><b>${b.nome}</b>
          ${!ativo ? html`<span class="la-selo alerta">${t('boloes.aguardando_ativacao')}</span>`
            : html`<span class="la-selo ${b.convite_status === 'aceito' ? 'ok' : ''}">${situacao.startsWith('boloes.') ? b.convite_status : situacao}</span>`}</span>
        <span class="bol-chips">${loteria}</span>
        <span class="bol-dados">
          ${!b.multi_loteria && b.concurso ? html`<span><small>${t('v7.bol.concurso')}</small><b>${b.concurso}</b></span>` : ''}
          ${this._cota(b) ? html`<span><small>${t('v7.bol.sua_participacao')}</small><b>${this._cota(b)}</b></span>` : ''}
        </span>
      </button>`;
  }

  _chip(l) { const src = logoLoteria(l); return src ? html`<span class="la-chip-lot" style=${estiloLot(l)}><img src=${src} alt=${nomeLoteria(l)} height="20"></span>` : html`<span class="la-selo">${nomeLoteria(l)}</span>`; }

  render() {
    let corpo;
    const c = conta();
    if (this._erro) corpo = html`
      <div class="la-cartao la-vazio" role="alert"><m3e-icon name="cloud_off"></m3e-icon><span>${t('boloes.erro_carregar_boloes', { msg: this._erro })}</span>
        <button type="button" class="la-btn" @click=${() => this._carregar()}>${t('geral.tentar_de_novo')}</button></div>`;
    else if (!this._lista) corpo = html`<div class="la-esqueleto" style="height:156px"></div>`;
    else {
      const pendentes = this._lista.filter(b => b.convite_status === 'pendente');
      const lista = this._lista.filter(b => b.convite_status !== 'pendente'); // convites pendentes ficam na Página Inicial
      const ativos = lista.filter(b => !b.encerrado), inativos = lista.filter(b => b.encerrado);
      const mostrar = filtro === 'inativos' ? inativos : ativos;
      corpo = html`
        ${pendentes.length ? html`
          <div class="bol-convite"><m3e-icon name="mail"></m3e-icon>
            <span>${pendentes.length === 1 ? t('boloes.convite_na_inicial_um') : t('boloes.convites_na_inicial', { n: pendentes.length })}</span>
            <button type="button" class="la-btn escuro" @click=${() => ir('/inicio')}>${t('v7.bol.ver')}</button></div>` : ''}
        ${!lista.length ? html`<div class="la-cartao la-vazio"><m3e-icon name="groups"></m3e-icon><span>${unsafeHTML(t('boloes.nenhum_bolao_ainda'))}</span></div>` : html`
          <div class="la-abas" role="tablist">
            <button type="button" role="tab" aria-selected=${filtro === 'ativos'} class=${filtro === 'ativos' ? 'on' : ''} @click=${() => { filtro = 'ativos'; this.requestUpdate(); }}>${t('boloes.ativos_n', { n: ativos.length })}</button>
            <button type="button" role="tab" aria-selected=${filtro === 'inativos'} class=${filtro === 'inativos' ? 'on' : ''} @click=${() => { filtro = 'inativos'; this.requestUpdate(); }}>${t('boloes.inativos_n', { n: inativos.length })}</button>
          </div>
          ${mostrar.length ? html`<div class="bol-lista">${mostrar.map(b => this._cartao(b))}</div>`
            : html`<div class="la-cartao la-vazio"><m3e-icon name="groups"></m3e-icon><span>${filtro === 'inativos' ? t('boloes.nenhum_inativo') : t('boloes.nenhum_ativo')}</span></div>`}`}`;
    }
    return html`<div class="bol">
      <header class="la-cab"><div><h1>${t('boloes.meus_boloes')}</h1><p>${t('v7.bol.sub')}</p></div>
        ${c.organizador ? html`<div class="la-cab-acoes"><button type="button" class="la-btn ouro" @click=${() => ir('/organizador/criar-bolao')}><m3e-icon name="add"></m3e-icon>${t('v7.bol.criar')}</button></div>` : ''}</header>
      ${corpo}
      <la-premios-estimados></la-premios-estimados>
    </div>`;
  }
}
customElements.define('la-boloes', LaBoloes);
