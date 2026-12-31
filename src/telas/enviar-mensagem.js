import { LitElement, html } from 'lit';
import { t, idiomaAtual } from '../lib/i18n.js';
import { sb, rpc } from '../lib/supabase.js';
import { ir } from '../lib/rotas.js';
import { aviso } from '../lib/avisos.js';
import { puro } from '../lib/texto.js';
import { meusBoloesOrganizador } from './organizador.js';
import { separar } from '../componentes/abas-boloes.js';
import { abrirGrupoWhatsapp } from '../lib/whatsapp.js';
import { nomesCurtos } from '../lib/sem-app.js';
import { iconeCab } from '../lib/cabecalho.js';

// Enviar mensagem (renderEnviarMensagem do app ativo, igual ao Desktop): para um bolão, só os pendentes de pagamento de
// um bolão (texto de cobrança com o prazo), um participante ou todos. Bolão escolhido → título "{bolão} informa"; senão
// "📣 Aviso do organizador"; corpo padrão assinado com o nome do organizador. Envia por push e guarda em Avisos (rpc_enviar_mensagem) ou
// abre o WhatsApp com título + mensagem para cada destinatário (rpc_admin_listar_whatsapp_mensagem) ou, uma vez só, para um grupo.
const sem = s => puro(String(s || '').replace(/<[^>]+>/g, '')).trim();
function numeroWhats(raw) {
  const s = String(raw || '').trim(), d = s.replace(/\D/g, '');
  if (s.charAt(0) === '+') return d;
  if (d.length === 11 && d.charAt(0) === '1' && d.charAt(2) !== '9') return d;
  return d.length <= 11 ? '55' + d : d;
}
const abrirWhats = (num, msg) => window.open('https://wa.me/' + numeroWhats(num) + '?text=' + encodeURIComponent(msg), '_blank', 'noopener');

class LaEnviarMensagem extends LitElement {
  static properties = { bolaoId: { type: String, attribute: 'bolao-id' }, _v: { state: true } };
  createRenderRoot() { return this; }
  constructor() { super(); this._v = 0; this.pronto = false; this.modo = 'bolao'; this.boloes = []; this.prazos = {}; this.participantes = null; this.sel = ''; this.part = ''; this.titulo = ''; this.corpo = ''; this.msg = null; this.waDest = null; this.fora = []; }
  _att() { this._v++; }

  async connectedCallback() {
    super.connectedCallback();
    const { data: { user } } = await sb.auth.getUser();
    const uid = user && user.id;
    const [lista, rp, rn] = await Promise.all([
      meusBoloesOrganizador().catch(() => []),
      sb.from('boloes').select('id,data_hora_encerramento').eq('user_id', uid).is('deleted_at', null),
      sb.from('boloes').select('admin_nome').eq('user_id', uid).is('deleted_at', null).not('admin_nome', 'is', null).order('created_at', { ascending: false }).limit(1).maybeSingle()
    ]);
    this.boloes = separar(lista).ativos; // mensagem só para bolão ativo (pedido de 30/12/2026)
    ((rp && rp.data) || []).forEach(b => { this.prazos[b.id] = b.data_hora_encerramento; });
    this.meuNome = (rn && rn.data && rn.data.admin_nome) || null;
    // aberta de dentro de um bolão que já encerrou: nenhum outro é escolhido no lugar dele
    this.sel = this.bolaoId ? (this.boloes.some(b => b.id === this.bolaoId) ? this.bolaoId : '') : ((this.boloes[0] || {}).id || '');
    this._textos();
    this.pronto = true; this._att(); this._alcance();
  }

  // Quem a mensagem não alcança (sem conta ligada) e quem só vai ver em Avisos (notificações desligadas). Antes aparecia só "Mensagem enviada".
  async _alcance() {
    const vez = this._vez = (this._vez || 0) + 1, comBolao = this.modo === 'bolao' || this.modo === 'bolao_pendentes';
    this.fora = [];
    const l = await rpc('rpc_quem_nao_recebe', { p_modo: this.modo, p_bolao_id: comBolao ? this.sel || null : null, p_participante_user_id: this.modo === 'participante' ? this.part || null : null }, 8000).catch(() => []);
    if (vez === this._vez) { this.fora = l || []; this._att(); }
  }
  _foraHtml() {
    const l = this.fora; if (!l.length) return '';
    const frase = (motivo, chave) => { const n = l.filter(p => p.motivo === motivo).map(p => p.nome); return n.length ? html`<span>${t(n.length === 1 ? chave : chave + '_n', { nomes: nomesCurtos(n) })}</span>` : ''; };
    return html`<div class="faixa warn"><m3e-icon name="info"></m3e-icon><div class="msg-fora">${frase('sem_conta', 'v7.msg.fora')}${frase('sem_push', 'v7.msg.so_avisos')}</div></div>`;
  }

  _voltar() { ir(this.bolaoId ? '/organizador/bolao/' + this.bolaoId : '/organizador'); }

  // Texto de cobrança (mesmo do Desktop): prazo do bolão em "dd/mm/aaaa às hh:mm".
  _textoPendentes(nome, prazoIso) {
    let quando = t('boloes.mg_pendentes_defina_prazo'), aposHora = t('boloes.mg_pendentes_hora_prazo');
    if (prazoIso) {
      const dt = new Date(prazoIso), hh = String(dt.getHours()).padStart(2, '0');
      quando = t('boloes.mg_pendentes_quando', { data: dt.toLocaleDateString(idiomaAtual(), { day: '2-digit', month: '2-digit', year: 'numeric' }), hora: hh + ':' + String(dt.getMinutes()).padStart(2, '0') });
      aposHora = hh + 'h';
    }
    return t('boloes.mg_pendentes_corpo', { nome, quando, hora: aposHora, org: this.meuNome || t('boloes.organizacao') });
  }

  _textos() {
    let titulo = '📣 ' + t('boloes.aviso_organizador'), corpo = t('boloes.mg_corpo_padrao', { nome: this.meuNome || t('boloes.organizacao') });
    if ((this.modo === 'bolao' || this.modo === 'bolao_pendentes') && this.sel) {
      const b = this.boloes.find(x => x.id === this.sel);
      if (b && b.nome) {
        if (this.modo === 'bolao_pendentes') { titulo = b.nome; corpo = this._textoPendentes(b.nome, this.prazos[b.id]); }
        else titulo = t('boloes.bolao_informa', { nome: b.nome });
      }
    }
    this.titulo = sem(titulo) || titulo; this.corpo = corpo;
  }

  async _trocarModo(m) {
    this.modo = m; this.msg = null; this.waDest = null;
    if (m === 'participante' && !this.participantes) {
      const { data, error } = await sb.rpc('rpc_admin_listar_participantes_vinculados');
      if (error) { this.msg = ['erro', sem(t('boloes.erro_carregar_participantes', { msg: error.message }))]; this.participantes = []; }
      else { this.participantes = data || []; this.part = (this.participantes[0] || {}).participante_user_id || ''; }
    }
    this._textos(); this._att(); this._alcance();
  }

  _params() {
    const titulo = this.titulo.trim(), corpo = this.corpo.trim();
    if (!titulo || !corpo) { this.msg = ['erro', sem(t('boloes.preencha_titulo_mensagem'))]; this._att(); return null; }
    const p = { p_modo: this.modo, p_bolao_id: null, p_participante_user_id: null };
    if (this.modo === 'bolao' || this.modo === 'bolao_pendentes') { if (!this.sel) { this.msg = ['erro', sem(t('boloes.escolha_bolao'))]; this._att(); return null; } p.p_bolao_id = this.sel; }
    else if (this.modo === 'participante') { if (!this.part) { this.msg = ['erro', sem(t('boloes.escolha_participante'))]; this._att(); return null; } p.p_participante_user_id = this.part; }
    return { p, titulo, corpo };
  }

  async _enviar() {
    const x = this._params(); if (!x) return;
    this.msg = null; this.ocupado = true; this._att();
    try {
      const { error } = await sb.rpc('rpc_enviar_mensagem', { ...x.p, p_titulo: x.titulo, p_corpo: x.corpo });
      if (error) throw error;
      this.msg = ['ok', sem(t('boloes.mensagem_enviada_curta'))];
    } catch (e) { this.msg = ['erro', sem(t('geral.erro_enviar', { msg: e.message }))]; }
    this.ocupado = false; this._att();
  }

  async _whats() {
    const x = this._params(); if (!x) return;
    this.msg = null; this.waDest = null; this.ocupado = true; this._att();
    try {
      const { data, error } = await sb.rpc('rpc_admin_listar_whatsapp_mensagem', x.p);
      if (error) throw error;
      const dest = data || [], msg = x.titulo + '\n\n' + x.corpo;
      if (!dest.length) aviso(sem(t('whats.nenhum')));
      else if (dest.length === 1) abrirWhats(dest[0].whatsapp, msg);
      else { this.waDest = dest; this.waMsg = msg; }
    } catch (e) { this.msg = ['erro', sem(t('geral.erro_enviar', { msg: e.message }))]; }
    this.ocupado = false; this._att();
  }

  // Para um grupo (pedido de 27/12/2026). Não aparece na cobrança de pendentes, que exporia as pessoas, nem para um participante só.
  _grupo() {
    const x = this._params(); if (!x) return;
    this.msg = null; this.waDest = null; this._att();
    abrirGrupoWhatsapp(x.titulo + '\n\n' + x.corpo);
  }

  render() {
    if (!this.pronto) return html`<div class="centro"><m3e-loading-indicator aria-label=${t('geral.carregando_pontos')}></m3e-loading-indicator></div>`;
    const comBolao = this.modo === 'bolao' || this.modo === 'bolao_pendentes', comGrupo = this.modo === 'bolao' || this.modo === 'todos';
    return html`
      <div class="tela mensagem">
        <header class="cabeca">
          <m3e-icon-button aria-label=${t('geral.voltar')} @click=${() => this._voltar()}><m3e-icon name="arrow_back"></m3e-icon></m3e-icon-button>
          ${iconeCab('campaign')}<div class="cabeca-txt"><h1>${sem(t('boloes.enviar_mensagem'))}</h1><p class="meta">${t('v7.msg.sub')}</p></div>
        </header>
        <section class="painel em-grupos"><div class="junto">
          <m3e-form-field variant="outlined"><label slot="label">${sem(t('boloes.enviar_para'))}</label>
            <select .value=${this.modo} @change=${e => this._trocarModo(e.target.value)}>
              <option value="bolao">${sem(t('boloes.um_bolao_especifico'))}</option>
              <option value="bolao_pendentes">${sem(t('boloes.pendentes_pagamento_bolao'))}</option>
              <option value="participante">${sem(t('boloes.um_participante_especifico'))}</option>
              <option value="todos">${t('v7.msg.todos')}</option></select></m3e-form-field>
          ${comBolao ? html`<m3e-form-field variant="outlined"><label slot="label">${sem(t('boloes.bolao_label'))}</label>
            <select .value=${this.sel} @change=${e => { this.sel = e.target.value; this._textos(); this._att(); this._alcance(); }}>
              ${this.boloes.length ? html`${this.sel ? '' : html`<option value="">${sem(t('boloes.escolha_bolao'))}</option>`}${this.boloes.map(b => html`<option value=${b.id} ?selected=${b.id === this.sel}>${b.nome}</option>`)}` : html`<option value="">${sem(t('boloes.nenhum_ativo'))}</option>`}</select></m3e-form-field>` : ''}
          ${this.modo === 'participante' ? html`<m3e-form-field variant="outlined"><label slot="label">${sem(t('boloes.participante_label'))}</label>
            <select .value=${this.part} @change=${e => { this.part = e.target.value; this._alcance(); }}>
              ${(this.participantes || []).length ? this.participantes.map(p => html`<option value=${p.participante_user_id}>${p.nome}</option>`) : html`<option value="">${sem(t('boloes.nenhum_participante_vinculado_curto'))}</option>`}</select></m3e-form-field>` : ''}
          <m3e-form-field variant="outlined"><label slot="label">${sem(t('boloes.titulo'))}</label>
            <input .value=${this.titulo} @input=${e => { this.titulo = e.target.value; }}></m3e-form-field></div>
          <div class="junto g-texto"><m3e-form-field variant="outlined"><label slot="label">${sem(t('boloes.mensagem'))}</label>
            <textarea class="cresce" rows="8" .value=${this.corpo} @input=${e => { this.corpo = e.target.value; }}></textarea></m3e-form-field></div>
          <div class="junto g-acoes">${this._foraHtml()}
          ${this.msg ? html`<div class=${this.msg[0] === 'ok' ? 'entrar-aviso ok' : 'erro'} role="alert"><span>${this.msg[1]}</span></div>` : ''}
          <button type="button" class="la-btn ouro" ?disabled=${this.ocupado} @click=${() => this._enviar()}><m3e-icon name="send"></m3e-icon>${sem(t('geral.enviar'))}</button>
          <div class="par-whats">
            <button type="button" class="la-btn" ?disabled=${this.ocupado} @click=${() => this._whats()}><m3e-icon name="chat"></m3e-icon>${sem(t('whats.abrir'))}</button>
            ${comGrupo ? html`<button type="button" class="la-btn" ?disabled=${this.ocupado} @click=${() => this._grupo()}><m3e-icon name="groups"></m3e-icon>${sem(t('v7.whats.grupo'))}</button>` : ''}
          </div>
          <p class="meta">${sem(t(comGrupo ? 'v7.whats.desc' : 'whats.desc'))}</p>
          ${this.waDest ? html`<p class="rotulo-campo">${sem(t('whats.um_por_um', { n: this.waDest.length }))}</p>
            <ul class="lista-whats">${this.waDest.map(p => html`<li><span>${p.nome || p.whatsapp}</span>
              <button type="button" class="la-btn" @click=${() => abrirWhats(p.whatsapp, this.waMsg)}><m3e-icon name="chat"></m3e-icon>${sem(t('whats.abrir_conversa'))}</button></li>`)}</ul>` : ''}</div>
        </section>
      </div>`;
  }
}
customElements.define('la-enviar-mensagem', LaEnviarMensagem);
