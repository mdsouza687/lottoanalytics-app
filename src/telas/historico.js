import { LitElement, html } from 'lit';
import { t, moeda } from '../lib/i18n.js';
import { rpc } from '../lib/supabase.js';
import { ir } from '../lib/rotas.js';
import { iconeBolao } from '../lib/loterias.js';
import { tr } from '../lib/texto.js';

// Histórico, igual ao app ativo (renderHistorico): filtro Ativos (n) | Inativos (n), total ganho no topo,
// uma linha por participação (ícone do bolão, nome, cotas, Pago/Pendente, valor ganho) que abre o bolão,
// e o atalho para Relatórios no fim.
let filtro = 'ativos';

class LaHistorico extends LitElement {
  static properties = { _ativas: { state: true }, _inativas: { state: true }, _erro: { state: true } };
  createRenderRoot() { return this; }
  connectedCallback() { super.connectedCallback(); this._carregar(); }

  async _carregar() {
    try {
      const [hist, boloes] = await Promise.all([rpc('rpc_participante_meu_historico', undefined, 20000), rpc('rpc_participante_meus_boloes', undefined, 20000)]);
      const mapa = {}; (boloes || []).forEach(b => { mapa[b.bolao_id] = { encerrado: !!b.encerrado, icone: b.icone }; });
      const ativas = [], inativas = [];
      ((hist && hist.participacoes) || []).forEach(p => { p._icone = (mapa[p.bolao_id] || {}).icone; ((mapa[p.bolao_id] || { encerrado: true }).encerrado ? inativas : ativas).push(p); });
      this._ativas = ativas; this._inativas = inativas; this._erro = '';
    } catch (e) { this._erro = t('historico.erro_carregar'); this._ativas = []; this._inativas = []; }
  }

  render() {
    let corpo;
    if (!this._ativas) corpo = html`<div class="centro" style="min-height:30dvh"><m3e-loading-indicator></m3e-loading-indicator></div>`;
    else if (this._erro) corpo = html`<div class="erro" role="alert"><span>${this._erro}</span><m3e-button variant="outlined" @click=${() => this._carregar()}>${t('geral.tentar_de_novo')}</m3e-button></div>`;
    else {
      const lista = filtro === 'inativos' ? this._inativas : this._ativas;
      const total = lista.reduce((a, p) => a + Number(p.valor_ganho || 0), 0);
      corpo = html`
        <m3e-segmented-button class="largo" @click=${e => { const s = e.target.closest('m3e-button-segment'); if (s) { filtro = s.getAttribute('value'); this.requestUpdate(); } }}>
          <m3e-button-segment value="ativos" ?checked=${filtro === 'ativos'}>${t('boloes.ativos_n', { n: this._ativas.length })}</m3e-button-segment>
          <m3e-button-segment value="inativos" ?checked=${filtro === 'inativos'}>${t('boloes.inativos_n', { n: this._inativas.length })}</m3e-button-segment>
        </m3e-segmented-button>
        ${!lista.length ? html`<div class="vazio"><m3e-icon name="history"></m3e-icon><span>${filtro === 'inativos' ? tr('historico.nenhuma_part_inativa') : tr('historico.nenhuma_part_ativa')}</span></div>` : html`
          ${total > 0 ? html`<div class="total-ganho num"><m3e-icon name="trophy"></m3e-icon>${moeda(total)}</div>` : ''}
          <m3e-action-list>${lista.map(p => {
            const pago = p.status_pag === 'pago', ganho = Number(p.valor_ganho || 0);
            return html`<m3e-list-action @click=${() => ir('/bolao/' + p.bolao_id)}>
              <span slot="leading" class="selo-icone"><m3e-icon name=${iconeBolao(p._icone)}></m3e-icon></span>
              <span class="nm">${p.nome}</span>
              <span slot="supporting-text" class="sub">${t('boloes.th_cotas')} ${p.cotas} · <span class=${pago ? 'ok' : 'warn'}>${pago ? t('boloes.check_pago').replace(/^✓\s*/, '') : t('geral.pendente')}</span></span>
              ${ganho > 0 ? html`<b slot="trailing" class="num ok"><m3e-icon name="trophy"></m3e-icon> ${moeda(ganho)}</b>` : ''}
            </m3e-list-action>`;
          })}</m3e-action-list>
          <m3e-button variant="text" @click=${() => ir('/relatorios')}><m3e-icon slot="icon" name="description"></m3e-icon>${t('nav.relatorios')}</m3e-button>`}`;
    }
    return html`<div class="tela" style="max-width:760px"><header><h1>${t('nav.historico')}</h1></header>${corpo}</div>`;
  }
}
customElements.define('la-historico', LaHistorico);
