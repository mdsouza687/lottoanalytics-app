import { LitElement, html } from 'lit';
import { unsafeHTML } from 'lit/directives/unsafe-html.js';
import { t } from '../lib/i18n.js';
import { rpc } from '../lib/supabase.js';
import { ir } from '../lib/rotas.js';
import { nomeLoteria, iconeBolao } from '../lib/loterias.js';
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
    const meta = [b.multi_loteria ? t('boloes.multi_loteria') : nomeLoteria(b.loteria) + (b.concurso ? ' · ' + t('boloes.concurso_esc', { n: b.concurso }) : ''), this._cota(b)].filter(Boolean).join(' · ');
    const situacao = t('boloes.status_' + b.convite_status);
    return html`
      <m3e-list-action class=${b.encerrado ? 'encerrado' : ''} @click=${() => ir('/bolao/' + b.bolao_id)}>
        <span slot="leading" class="selo-icone"><m3e-icon name=${iconeBolao(b.icone)}></m3e-icon></span>
        <span class="nm">${b.nome}</span>
        <span slot="supporting-text" class="sub">${meta}</span>
        ${!b.ativado_em ? html`<span slot="supporting-text" class="sub aguardando"><m3e-icon name="schedule"></m3e-icon>${t('boloes.aguardando_ativacao')}</span>` : ''}
        <span slot="trailing" class="tag ${b.convite_status === 'aceito' ? 'ok' : 'neutra'}">${situacao.startsWith('boloes.') ? b.convite_status : situacao}</span>
      </m3e-list-action>`;
  }

  render() {
    let corpo;
    if (this._erro) corpo = html`
      <div class="erro" role="alert"><span>${t('boloes.erro_carregar_boloes', { msg: this._erro })}</span>
        <m3e-button variant="outlined" @click=${() => this._carregar()}>${t('geral.tentar_de_novo')}</m3e-button></div>`;
    else if (!this._lista) corpo = html`<div class="centro" style="min-height:30dvh"><m3e-loading-indicator aria-label=${t('boloes.carregando_seus_boloes')}></m3e-loading-indicator></div>`;
    else {
      const pendentes = this._lista.filter(b => b.convite_status === 'pendente');
      const lista = this._lista.filter(b => b.convite_status !== 'pendente'); // convites pendentes ficam na Página Inicial
      const ativos = lista.filter(b => !b.encerrado), inativos = lista.filter(b => b.encerrado);
      const mostrar = filtro === 'inativos' ? inativos : ativos;
      corpo = html`
        ${pendentes.length ? html`
          <div class="aviso-convites"><m3e-icon name="mail"></m3e-icon>
            <span>${pendentes.length === 1 ? t('boloes.convite_na_inicial_um') : t('boloes.convites_na_inicial', { n: pendentes.length })}</span>
            <m3e-button variant="text" @click=${() => ir('/inicio')}>${t('boloes.ver_convites')}</m3e-button></div>` : ''}
        ${!lista.length ? html`<div class="vazio"><m3e-icon name="groups"></m3e-icon><span>${unsafeHTML(t('boloes.nenhum_bolao_ainda'))}</span></div>` : html`
          <m3e-segmented-button class="largo" @click=${e => { const s = e.target.closest('m3e-button-segment'); if (s) { filtro = s.getAttribute('value'); this.requestUpdate(); } }}>
            <m3e-button-segment value="ativos" ?checked=${filtro === 'ativos'}>${t('boloes.ativos_n', { n: ativos.length })}</m3e-button-segment>
            <m3e-button-segment value="inativos" ?checked=${filtro === 'inativos'}>${t('boloes.inativos_n', { n: inativos.length })}</m3e-button-segment>
          </m3e-segmented-button>
          ${mostrar.length
            ? html`<m3e-action-list>${mostrar.map(b => this._cartao(b))}</m3e-action-list>`
            : html`<div class="vazio"><m3e-icon name="groups"></m3e-icon><span>${filtro === 'inativos' ? t('boloes.nenhum_inativo') : t('boloes.nenhum_ativo')}</span></div>`}`}`;
    }
    return html`<div class="tela" style="max-width:760px"><header><h1>${t('boloes.meus_boloes')}</h1></header>${corpo}<la-premios-estimados></la-premios-estimados></div>`;
  }
}
customElements.define('la-boloes', LaBoloes);
