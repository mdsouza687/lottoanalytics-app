import { LitElement, html } from 'lit';
import { t, moeda } from '../lib/i18n.js';
import { rpc } from '../lib/supabase.js';
import { ir } from '../lib/rotas.js';
import { iconeBolao } from '../lib/loterias.js';
import { tr } from '../lib/texto.js';
import { iconeCab } from '../lib/cabecalho.js';
import { colunas } from '../lib/colunas.js';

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
    if (!this._ativas) corpo = html`<div class="la-esqueleto" style="height:240px"></div>`;
    else if (this._erro) corpo = html`<div class="la-cartao la-vazio" role="alert"><m3e-icon name="cloud_off"></m3e-icon><span>${this._erro}</span><button type="button" class="la-btn" @click=${() => this._carregar()}>${t('geral.tentar_de_novo')}</button></div>`;
    else {
      const lista = filtro === 'inativos' ? this._inativas : this._ativas;
      const total = lista.reduce((a, p) => a + Number(p.valor_ganho || 0), 0);
      corpo = html`
        <div class="la-abas" role="tablist">
          <button type="button" role="tab" aria-selected=${filtro === 'ativos'} class=${filtro === 'ativos' ? 'on' : ''} @click=${() => { filtro = 'ativos'; this.requestUpdate(); }}>${t('boloes.ativos_n', { n: this._ativas.length })}</button>
          <button type="button" role="tab" aria-selected=${filtro === 'inativos'} class=${filtro === 'inativos' ? 'on' : ''} @click=${() => { filtro = 'inativos'; this.requestUpdate(); }}>${t('boloes.inativos_n', { n: this._inativas.length })}</button>
        </div>
        ${!lista.length ? html`<div class="la-cartao la-vazio"><m3e-icon name="history"></m3e-icon><span>${filtro === 'inativos' ? tr('historico.nenhuma_part_inativa') : tr('historico.nenhuma_part_ativa')}</span></div>` : html`
          ${total > 0 ? html`<div class="hi-total"><m3e-icon name="trophy"></m3e-icon><span>${t('v7.hi.total_ganho')}</span><b class="num">${moeda(total)}</b></div>` : ''}
          <section class="la-cartao hi-lista"><div class="solto em-colunas em-linhas" style=${colunas(lista.length, 3)}>${lista.map(p => {
            const pago = p.status_pag === 'pago', ganho = Number(p.valor_ganho || 0);
            return html`<button type="button" class="la-linha" @click=${() => ir('/bolao/' + p.bolao_id)}>
              <span class="la-icone-q"><m3e-icon name=${iconeBolao(p._icone)}></m3e-icon></span>
              <span class="la-linha-txt"><span class="la-linha-tit">${p.nome}</span><span class="la-linha-sub">${t('boloes.th_cotas')} ${p.cotas}</span></span>
              <span class="la-selo ${pago ? 'ok' : 'alerta'}">${pago ? t('boloes.check_pago').replace(/^✓\s*/, '') : t('geral.pendente')}</span>
              ${ganho > 0 ? html`<b class="hi-ganho num"><m3e-icon name="trophy"></m3e-icon>${moeda(ganho)}</b>` : html`<span class="hi-ganho vazio">—</span>`}
            </button>`;
          })}</div></section>
          <div><button type="button" class="la-btn" @click=${() => ir('/relatorios')}><m3e-icon name="description"></m3e-icon>${t('nav.relatorios')}</button></div>`}`;
    }
    return html`<div class="hi"><header class="la-cab">${iconeCab('history')}<div><h1>${t('nav.historico')}</h1><p>${t('v7.hi.sub')}</p></div></header>${corpo}</div>`;
  }
}
customElements.define('la-historico', LaHistorico);
