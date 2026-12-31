import { LitElement, html } from 'lit';
import { t, moeda } from '../lib/i18n.js';
import { rpc } from '../lib/supabase.js';
import { jogosAoVivo, marcarPremiadosVistos } from '../lib/premiados.js';
import { jogoHtml } from '../componentes/jogos-bolao.js';
import { regras, estiloLot } from '../lib/jogos.js';
import { tr, puro, rico } from '../lib/texto.js';
import { iconeCab } from '../lib/cabecalho.js';
import { colunas } from '../lib/colunas.js';

// Jogos Premiados, igual ao app ativo (renderJogosPremiados): busca os jogos dos bolões ativados, marca os
// premiados como vistos (apaga o brilho do botão da Página Inicial), filtro Ativos (n) | Inativos (n),
// somatório por bolão e a lista dos jogos premiados do sorteio mais recente para o mais antigo.
let filtro = 'ativos';
const ordenavel = s => { const m = /^(\d{2})\/(\d{2})\/(\d{4})/.exec(s || ''); return m ? Number(m[3] + m[2] + m[1]) : -1; };

class LaPremiados extends LitElement {
  static properties = { _por: { state: true }, _erro: { state: true } };
  createRenderRoot() { return this; }
  connectedCallback() { super.connectedCallback(); regras().then(() => this.requestUpdate(), () => {}); this._carregar(); }

  async _carregar() {
    try {
      const lista = (await rpc('rpc_participante_meus_boloes', undefined, 20000)) || [];
      const eleg = lista.filter(b => b.convite_status !== 'pendente' && b.ativado_em);
      this._por = await Promise.all(eleg.map(async b => ({ bolao: b, premiados: ((await jogosAoVivo(b.bolao_id).catch(() => null)) || []).filter(j => j.premiado) })));
      const ids = []; this._por.forEach(x => x.premiados.forEach(j => { if (j.id != null) ids.push(String(j.id)); }));
      marcarPremiadosVistos(ids);
      this._erro = '';
    } catch (e) { this._erro = e.message === 'tempo' ? t('boloes.tempo_esgotado') : e.message; this._por = []; }
  }

  render() {
    const titulo = puro(t('boloes.trofeu_jogos_premiados'));
    let corpo;
    if (!this._por) corpo = html`<div class="la-esqueleto" style="height:200px"></div>`;
    else if (this._erro) corpo = html`<div class="erro" role="alert"><span>${t('boloes.erro_carregar_boloes', { msg: this._erro })}</span><m3e-button variant="outlined" @click=${() => this._carregar()}>${t('geral.tentar_de_novo')}</m3e-button></div>`;
    else {
      const com = this._por.filter(x => x.premiados.length);
      if (!com.length) corpo = html`<div class="la-cartao la-vazio"><m3e-icon name="trophy"></m3e-icon><span>${tr('boloes.nenhum_jogo_premiado_em_nenhum_bolao')}</span></div>`;
      else {
        const ativos = com.filter(x => !x.bolao.encerrado), inativos = com.filter(x => x.bolao.encerrado);
        const atual = filtro === 'inativos' ? inativos : ativos;
        const todos = [];
        atual.forEach(x => x.premiados.forEach(j => todos.push({ bolao: x.bolao, jogo: j })));
        todos.sort((a, b) => ordenavel(b.jogo.dataSorteio) - ordenavel(a.jogo.dataSorteio));
        corpo = html`
          <div class="la-abas" role="tablist">
            <button type="button" role="tab" aria-selected=${filtro === 'ativos'} class=${filtro === 'ativos' ? 'on' : ''} @click=${() => { filtro = 'ativos'; this.requestUpdate(); }}>${t('boloes.ativos_n', { n: ativos.length })}</button>
            <button type="button" role="tab" aria-selected=${filtro === 'inativos'} class=${filtro === 'inativos' ? 'on' : ''} @click=${() => { filtro = 'inativos'; this.requestUpdate(); }}>${t('boloes.inativos_n', { n: inativos.length })}</button>
          </div>
          ${atual.length ? html`<div class="solto em-colunas" style=${colunas(atual.length, 3)}>${atual.map(x => {
            const total = x.premiados.reduce((a, j) => a + Number(j.valor || 0), 0);
            return html`<section class="la-cartao"><div class="la-secao-cab"><h2>${x.bolao.nome}</h2></div><p class="la-linha-sub" style="white-space:normal">${rico(t('boloes.somatorio_premios_total_x', { valor: moeda(total), n: x.premiados.length, s: x.premiados.length !== 1 ? 's' : '' }))}</p></section>`;
          })}</div>` : html`<div class="la-cartao la-vazio"><span>${tr('boloes.nenhum_jogo_premiado_em_nenhum_bolao')}</span></div>`}
          ${todos.length ? html`<div class="la-secao-cab"><h2>${titulo}</h2></div><div class="solto em-colunas" style=${colunas(todos.length, 2, 1)}>${todos.map((x, i) => html`<div class="la-cartao premiado-item" style=${estiloLot(x.jogo.loteria)}><span class="meta">${x.bolao.nome}</span>${jogoHtml(x.jogo, i)}</div>`)}</div>` : ''}`;
      }
    }
    return html`<div class="pr"><header class="la-cab">${iconeCab('trophy')}<div><h1>${titulo}</h1><p>${t('v7.pr.sub')}</p></div></header>${corpo}</div>`;
  }
}
customElements.define('la-premiados', LaPremiados);
