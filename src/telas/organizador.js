import { LitElement, html } from 'lit';
import { t, idiomaAtual, moeda } from '../lib/i18n.js';
import { sb } from '../lib/supabase.js';
import { ir } from '../lib/rotas.js';
import { conta, aoMudarConta } from '../lib/conta.js';
import { iconeBolao, nomeLoteria } from '../lib/loterias.js';
import { estiloLot, logoLoteria } from '../lib/jogos.js';
import { puro } from '../lib/texto.js';
import { bolaoEncerrou } from '../lib/datas.js';
import { abasBoloes, abaVazia, separar } from '../componentes/abas-boloes.js';
import { iconeCab } from '../lib/cabecalho.js';
import { colunas } from '../lib/colunas.js';

// Área do organizador. Painel (renderOrganizadorHub do app ativo): os mesmos 8 atalhos, na mesma ordem, e o painel de
// administração para admins. "Meus bolões" do organizador (renderMeusBoloesOrganizador): Criar bolão + a lista.

/** Bolões do usuário como organizador (cópia de _meusBoloesOrganizador, com o mesmo cache de 30 s). */
let cache = null, aberta = 'ativos'; // aba aberta nas listas do organizador (voltar do bolão não muda de aba)
export async function meusBoloesOrganizador(forcar) {
  const { data } = await sb.auth.getUser();
  const uid = data && data.user && data.user.id;
  if (!uid) return [];
  if (!forcar && cache && cache.uid === uid && Date.now() - cache.t < 30000) return cache.lista.slice();
  const r = await sb.from('boloes').select('id,nome,icone,semana_fim').eq('user_id', uid).is('deleted_at', null).order('nome');
  if (r.error) throw r.error;
  const { ativos, inativos } = separar((r.data || []).map(b => ({ ...b, encerrado: bolaoEncerrou(b.semana_fim) })));
  cache = { uid, t: Date.now(), lista: [...ativos, ...inativos] };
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
  static properties = { _lista: { state: true }, _palp: { state: true }, _erro: { state: true }, _det: { state: true } };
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
      // detalhes de cada bolão para a lista (loteria, concurso, status, arrecadado, participantes e pagos), sem travar a tela
      const ids = this._lista.map(b => b.id);
      if (ids.length) Promise.all([
        sb.from('boloes').select('id,loteria,modalidade,concurso,ativado_em,arrecadacao_total').in('id', ids),
        sb.from('bolao_participantes').select('bolao_id,status,status_pag').in('bolao_id', ids).is('deleted_at', null)
      ]).then(([bs, ps]) => {
        const det = {}; ((bs && bs.data) || []).forEach(b => { det[b.id] = { ...b, part: 0, pagos: 0 }; });
        ((ps && ps.data) || []).filter(x => x.status !== 'inativo').forEach(x => { const d = det[x.bolao_id]; if (d) { d.part++; if (x.status_pag === 'pago') d.pagos++; } });
        this._det = det;
      }).catch(() => {});
    } catch (e) { this._erro = e.message; }
  }
  render() {
    const c = conta();
    if (c.carregado && !c.organizador && !c.admin) { ir('/boloes'); return ''; }
    if (this._erro) return html`<div class="org"><div class="la-cartao la-vazio" role="alert"><m3e-icon name="cloud_off"></m3e-icon><span>${this._erro}</span></div></div>`;
    if (!this._lista) return html`<div class="org"><div class="la-esqueleto" style="height:60px"></div><div class="la-esqueleto" style="height:260px"></div></div>`;
    const n = this._lista.length, pend = (this._palp && this._palp.total) || 0, porBolao = (this._palp && this._palp.porBolao) || {};
    const atalhos = [
      ['casino', t('organizador.gerar_jogos_titulo'), '/gerar', 'v7.org.sub_gerar'],
      ['mail', t('palpite.recebidos_btn') + (pend > 0 ? ' (' + pend + ')' : ''), '/organizador/palpites', 'v7.org.sub_palpites'],
      ['groups', t('organizador.cadastro_geral_titulo'), '/organizador/participantes', 'v7.org.sub_part'],
      ['folder', t('listas.btn_gerenciar'), '/organizador/listas', 'v7.org.sub_listas'],
      ['campaign', t('boloes.enviar_mensagem'), '/organizador/enviar-mensagem', 'v7.org.sub_msg'],
      ['forum', t('perfil.mensagens_participantes'), '/organizador/mensagens', 'v7.org.sub_msgs'],
      ['bookmark', t('organizador.jogos_salvos_titulo'), '/organizador/jogos-salvos', 'v7.org.sub_salvos'],
      ['document_scanner', t('organizador.testar_bilhete_titulo'), '/organizador/testar-bilhete', 'v7.org.sub_bilhete']
    ];
    return html`
      <div class="org">
        <header class="la-cab">${iconeCab('campaign')}<div><h1>${t('perfil.organizador')}</h1><p>${puro(t('perfil.voce_organiza_n', { n, palavra: palavraBoloes(n) }))}</p></div>
          <div class="la-cab-acoes">
            ${c.admin ? html`<button type="button" class="la-btn" @click=${() => ir('/admin')}><m3e-icon name="settings"></m3e-icon>${c.superAdmin ? t('v7.fx.painel_admin').replace(/<[^>]+>/g, '') : t('v7.fx.painel_gestor').replace(/<[^>]+>/g, '')}</button>` : ''}
            <button type="button" class="la-btn ouro" @click=${() => ir('/organizador/criar-bolao')}><m3e-icon name="add"></m3e-icon>${puro(t('organizador.criar_bolao_titulo'))}</button></div></header>
        <section class="la-cartao">
          <div class="la-secao-cab"><h2>${puro(t('organizador.meus_boloes_titulo'))}</h2></div>
          ${!n ? html`<div class="la-vazio"><m3e-icon name="info"></m3e-icon><span>${t('organizador.nenhum_bolao_proprio')}</span></div>`
            : html`${abasBoloes(this._lista, aberta, id => { aberta = id; this.requestUpdate(); })}
            ${!separar(this._lista)[aberta].length ? abaVazia(aberta) : html`<div class="em-colunas em-linhas" style=${colunas(separar(this._lista)[aberta].length, 3, 1)}>${separar(this._lista)[aberta].map(b => { const d = (this._det || {})[b.id]; const logo = d && d.modalidade !== 'multi' && d.loteria ? logoLoteria(d.loteria) : '';
              return html`<div class="org-bolao">
                <div class="org-bolao-txt">
                  <b>${b.nome}</b>
                  <div class="org-bolao-chips">${d ? (d.modalidade === 'multi' ? html`<span class="la-selo ouro"><m3e-icon name="layers"></m3e-icon>${t('boloes.multi_loteria')}</span>`
                      : logo ? html`<span class="la-chip-lot" style=${estiloLot(d.loteria)}><img src=${logo} alt=${nomeLoteria(d.loteria)} height="20"></span>` : '')
                    : ''}${d ? html`<span class="la-selo ${d.ativado_em ? 'ok' : 'alerta'}">${t(d.ativado_em ? 'organizador.status_ativado' : 'organizador.status_nao_ativado')}</span>` : ''}
                    ${porBolao[b.id] ? html`<span class="la-selo alerta"><m3e-icon name="mail"></m3e-icon>${porBolao[b.id]}</span>` : ''}</div>
                  ${d ? html`<small class="la-linha-sub">${[d.concurso && d.modalidade !== 'multi' ? t('boloes.concurso_esc', { n: d.concurso }) : '', t('v7.org.n_participantes', { n: d.part }), t('organizador.n_pagos', { n: d.pagos })].filter(Boolean).join(' · ')}</small>` : ''}
                </div>
                ${d ? html`<span class="org-arrec">${t('v7.org.arrecadado')} <b>${moeda(d.arrecadacao_total || 0)}</b></span>` : ''}
                <button type="button" class="la-btn" @click=${() => ir('/organizador/bolao/' + b.id)}><m3e-icon name="chevron_right"></m3e-icon>${t('v7.org.abrir_painel')}</button>
              </div>`; })}</div>`}`}
        </section>
        <section class="org-ferr">
          <div class="la-secao-cab"><h2>${t('v7.org.ferramentas')}</h2></div>
          <div class="la-atalhos">${atalhos.map(([ic, txt, rota, sub]) => html`<button type="button" class="la-atalho" @click=${() => ir(rota)}>
            <span class="la-atalho-topo"><span class="la-icone-q"><m3e-icon name=${ic}></m3e-icon></span>${rota === '/organizador/palpites' && pend > 0 ? html`<span class="la-selo alerta">${t('v7.org.novos', { n: pend })}</span>` : ''}</span>
            <b>${puro(txt.replace(/\s*\(\d+\)$/, ''))}</b>${sub ? html`<small class="la-linha-sub">${t(sub)}</small>` : ''}</button>`)}</div>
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
        <header class="la-cab">${iconeCab('groups')}<div><h1>${puro(t('organizador.meus_boloes_titulo'))}</h1></div>
          <div class="la-cab-acoes"><button type="button" class="la-btn ouro" @click=${() => ir('/organizador/criar-bolao')}><m3e-icon name="add"></m3e-icon>${puro(t('organizador.criar_bolao_titulo'))}</button></div></header>
        ${!this._lista.length ? html`<section class="la-cartao la-vazio"><m3e-icon name="info"></m3e-icon><span>${t('organizador.nenhum_bolao_proprio')}</span></section>` : html`
          ${abasBoloes(this._lista, aberta, id => { aberta = id; this.requestUpdate(); })}
          <section class="la-cartao">${!separar(this._lista)[aberta].length ? abaVazia(aberta) : html`<div class="solto em-colunas em-linhas" style=${colunas(separar(this._lista)[aberta].length, 3)}>${separar(this._lista)[aberta].map(b => html`<button type="button" class="la-linha" @click=${() => ir('/organizador/bolao/' + b.id)}>
            <span class="la-icone-q"><m3e-icon name=${iconeBolao(b.icone)}></m3e-icon></span>
            <span class="la-linha-txt"><span class="la-linha-tit">${b.nome}</span></span>
            <m3e-icon name="chevron_right" aria-hidden="true"></m3e-icon></button>`)}</div>`}</section>`}
      </div>`;
  }
}
customElements.define('la-organizador-boloes', LaOrganizadorBoloes);
