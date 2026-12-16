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
    if (this._erro) return html`<div class="org"><div class="la-cartao la-vazio" role="alert"><m3e-icon name="cloud_off"></m3e-icon><span>${this._erro}</span></div></div>`;
    if (!this._lista) return html`<div class="org"><div class="la-esqueleto" style="height:60px"></div><div class="la-esqueleto" style="height:260px"></div></div>`;
    const n = this._lista.length, pend = (this._palp && this._palp.total) || 0, porBolao = (this._palp && this._palp.porBolao) || {};
    const atalhos = [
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
      <div class="org">
        <header class="la-cab"><div><h1>${t('perfil.organizador')}</h1><p>${puro(t('perfil.voce_organiza_n', { n, palavra: palavraBoloes(n) }))}</p></div>
          <div class="la-cab-acoes">
            ${c.admin ? html`<button type="button" class="la-btn" @click=${() => ir('/admin')}><m3e-icon name="settings"></m3e-icon>${c.superAdmin ? t('v7.fx.painel_admin').replace(/<[^>]+>/g, '') : t('v7.fx.painel_gestor').replace(/<[^>]+>/g, '')}</button>` : ''}
            <button type="button" class="la-btn ouro" @click=${() => ir('/organizador/criar-bolao')}><m3e-icon name="add"></m3e-icon>${puro(t('organizador.criar_bolao_titulo'))}</button></div></header>
        <section class="la-cartao">
          <div class="la-secao-cab"><h2>${puro(t('organizador.meus_boloes_titulo'))}</h2></div>
          ${!n ? html`<div class="la-vazio"><m3e-icon name="info"></m3e-icon><span>${t('organizador.nenhum_bolao_proprio')}</span></div>`
            : html`<div>${this._lista.map(b => html`<button type="button" class="la-linha" @click=${() => ir('/organizador/bolao/' + b.id)}>
                <span class="la-icone-q"><m3e-icon name=${iconeBolao(b.icone)}></m3e-icon></span>
                <span class="la-linha-txt"><span class="la-linha-tit">${b.nome}</span></span>
                ${porBolao[b.id] ? html`<span class="la-selo alerta"><m3e-icon name="mail"></m3e-icon>${porBolao[b.id]}</span>` : ''}
                <m3e-icon name="chevron_right" aria-hidden="true"></m3e-icon></button>`)}</div>`}
        </section>
        <section class="org-ferr">
          <div class="la-secao-cab"><h2>${t('v7.org.ferramentas')}</h2></div>
          <div class="la-atalhos">${atalhos.map(([ic, txt, rota]) => html`<button type="button" class="la-atalho" @click=${() => ir(rota)}>
            <span class="la-icone-q"><m3e-icon name=${ic}></m3e-icon></span><b>${puro(txt)}</b></button>`)}</div>
        </section>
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
    if (this._erro) return html`<div class="org"><div class="la-cartao la-vazio" role="alert"><m3e-icon name="cloud_off"></m3e-icon><span>${this._erro}</span></div></div>`;
    if (!this._lista) return html`<div class="org"><div class="la-esqueleto" style="height:200px"></div></div>`;
    return html`
      <div class="org">
        <header class="la-cab"><div><h1>${puro(t('organizador.meus_boloes_titulo'))}</h1></div>
          <div class="la-cab-acoes"><button type="button" class="la-btn ouro" @click=${() => ir('/organizador/criar-bolao')}><m3e-icon name="add"></m3e-icon>${puro(t('organizador.criar_bolao_titulo'))}</button></div></header>
        ${!this._lista.length ? html`<section class="la-cartao la-vazio"><m3e-icon name="info"></m3e-icon><span>${t('organizador.nenhum_bolao_proprio')}</span></section>` : html`
          <section class="la-cartao">${this._lista.map(b => html`<button type="button" class="la-linha" @click=${() => ir('/organizador/bolao/' + b.id)}>
            <span class="la-icone-q"><m3e-icon name=${iconeBolao(b.icone)}></m3e-icon></span>
            <span class="la-linha-txt"><span class="la-linha-tit">${b.nome}</span></span>
            <m3e-icon name="chevron_right" aria-hidden="true"></m3e-icon></button>`)}</section>`}
      </div>`;
  }
}
customElements.define('la-organizador-boloes', LaOrganizadorBoloes);
