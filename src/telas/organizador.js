import { LitElement, html } from 'lit';
import { t, idiomaAtual } from '../lib/i18n.js';
import { sb } from '../lib/supabase.js';
import { ir } from '../lib/rotas.js';
import { conta, aoMudarConta } from '../lib/conta.js';
import { iconeBolao } from '../lib/loterias.js';
import { puro } from '../lib/texto.js';

// Área do organizador. Painel (renderOrganizadorHub do app ativo): os mesmos 8 atalhos, na mesma ordem, e o painel de
// administração para admins. "Meus bolões" do organizador (renderMeusBoloesOrganizador): Criar bolão + a lista.

/** Bolões do usuário como organizador (cópia de _meusBoloesOrganizador, com o mesmo cache de 30 s). */
let cache = null;
export async function meusBoloesOrganizador(forcar) {
  const { data } = await sb.auth.getUser();
  const uid = data && data.user && data.user.id;
  if (!uid) return [];
  if (!forcar && cache && cache.uid === uid && Date.now() - cache.t < 30000) return cache.lista.slice();
  const r = await sb.from('boloes').select('id,nome,icone').eq('user_id', uid).is('deleted_at', null).order('nome');
  if (r.error) throw r.error;
  cache = { uid, t: Date.now(), lista: r.data || [] };
  return cache.lista.slice();
}
export function esquecerBoloesOrganizador() { cache = null; }

/** Palpites pendentes por bolão (cópia de _contarPalpitesPendentes). */
export async function contarPalpitesPendentes(ids) {
  const out = { total: 0, porBolao: {} };
  if (!ids || !ids.length) return out;
  try {
    const r = await sb.from('palpites').select('bolao_id').in('bolao_id', ids).eq('status', 'pendente');
    ((r && r.data) || []).forEach(p => { out.porBolao[p.bolao_id] = (out.porBolao[p.bolao_id] || 0) + 1; out.total++; });
  } catch (e) { /* sem contagem */ }
  return out;
}

// "Você organiza {n} {palavra}" — a palavra por idioma, como no ativo.
function palavraBoloes(n) {
  const l = idiomaAtual(), um = n === 1;
  if (l === 'es-ES') return um ? 'grupo' : 'grupos';
  if (l === 'it-IT') return um ? 'gruppo' : 'gruppi';
  if (l === 'en-US') return um ? 'pool' : 'pools';
  if (l === 'en-GB') return um ? 'syndicate' : 'syndicates';
  return um ? 'bolão' : 'bolões';
}

class LaOrganizador extends LitElement {
  static properties = { _lista: { state: true }, _palp: { state: true }, _erro: { state: true } };
  createRenderRoot() { return this; }
  connectedCallback() {
    super.connectedCallback();
    this._off = aoMudarConta(() => this.requestUpdate());
    this._carregar();
  }
  disconnectedCallback() { super.disconnectedCallback(); this._off && this._off(); }
  async _carregar() {
    try {
      this._lista = await meusBoloesOrganizador();
      this._palp = await contarPalpitesPendentes(this._lista.map(b => b.id));
    } catch (e) { this._erro = e.message; }
  }
  render() {
    const c = conta();
    if (c.carregado && !c.organizador && !c.admin) { ir('/boloes'); return ''; }
    if (this._erro) return html`<div class="tela"><div class="erro" role="alert"><span>${this._erro}</span></div></div>`;
    if (!this._lista) return html`<div class="centro"><m3e-loading-indicator aria-label=${t('geral.carregando_pontos')}></m3e-loading-indicator></div>`;
    const n = this._lista.length, pend = (this._palp && this._palp.total) || 0;
    const atalhos = [
      ['dashboard', t('organizador.meus_boloes_titulo'), '/organizador/boloes'],
      ['casino', t('organizador.gerar_jogos_titulo'), '/gerar'],
      ['mail', t('palpite.recebidos_btn') + (pend > 0 ? ' (' + pend + ')' : ''), '/organizador/palpites'],
      ['groups', t('organizador.cadastro_geral_titulo'), '/organizador/participantes'],
      ['folder', t('listas.btn_gerenciar'), '/organizador/listas'],
      ['campaign', t('boloes.enviar_mensagem'), '/organizador/enviar-mensagem'],
      ['forum', t('perfil.mensagens_participantes'), '/organizador/mensagens'],
      ['bookmark', t('organizador.jogos_salvos_titulo'), '/organizador/jogos-salvos'],
      ['document_scanner', t('organizador.testar_bilhete_titulo'), '/organizador/testar-bilhete']
    ];
    return html`
      <div class="tela" style="max-width:720px">
        <header><h1>${t('perfil.organizador')}</h1>
          <p class="meta">${puro(t('perfil.voce_organiza_n', { n, palavra: palavraBoloes(n) }))}</p></header>
        <m3e-action-list class="painel">
          ${atalhos.map(([ic, txt, rota]) => html`
            <m3e-list-action @click=${() => ir(rota)}>
              <m3e-icon slot="leading" name=${ic}></m3e-icon><span class="nm">${puro(txt)}</span>
              <m3e-icon slot="trailing" name="chevron_right"></m3e-icon>
            </m3e-list-action>`)}
        </m3e-action-list>
        ${c.admin ? html`<m3e-button variant="tonal" @click=${() => ir('/admin')}><m3e-icon slot="icon" name="settings"></m3e-icon>${c.superAdmin ? 'Painel de Administração' : 'Painel do Gestor'}</m3e-button>` : ''}
      </div>`;
  }
}
customElements.define('la-organizador', LaOrganizador);

class LaOrganizadorBoloes extends LitElement {
  static properties = { _lista: { state: true }, _erro: { state: true } };
  createRenderRoot() { return this; }
  async connectedCallback() {
    super.connectedCallback();
    try {
      this._lista = await meusBoloesOrganizador(true);
    } catch (e) { this._erro = e.message; }
  }
  render() {
    if (this._erro) return html`<div class="tela"><div class="erro" role="alert"><span>${this._erro}</span></div></div>`;
    if (!this._lista) return html`<div class="centro"><m3e-loading-indicator aria-label=${t('geral.carregando_pontos')}></m3e-loading-indicator></div>`;
    return html`
      <div class="tela" style="max-width:720px">
        <header class="cabeca">
          <m3e-icon-button aria-label=${t('geral.voltar')} @click=${() => ir('/organizador')}><m3e-icon name="arrow_back"></m3e-icon></m3e-icon-button>
          <div class="cabeca-txt"><h1>${puro(t('organizador.meus_boloes_titulo'))}</h1></div>
        </header>
        <m3e-button variant="filled" @click=${() => ir('/organizador/criar-bolao')}><m3e-icon slot="icon" name="add"></m3e-icon>${puro(t('organizador.criar_bolao_titulo'))}</m3e-button>
        ${!this._lista.length ? html`<section class="painel"><div class="vazio"><m3e-icon name="info"></m3e-icon><span>${t('organizador.nenhum_bolao_proprio')}</span></div></section>` : html`
          <m3e-action-list class="painel">
            ${this._lista.map(b => html`
              <m3e-list-action @click=${() => ir('/organizador/bolao/' + b.id)}>
                <span slot="leading" class="selo-icone"><m3e-icon name=${iconeBolao(b.icone)}></m3e-icon></span>
                <span class="nm">${b.nome}</span>
                <m3e-icon slot="trailing" name="chevron_right"></m3e-icon>
              </m3e-list-action>`)}
          </m3e-action-list>`}
      </div>`;
  }
}
customElements.define('la-organizador-boloes', LaOrganizadorBoloes);
