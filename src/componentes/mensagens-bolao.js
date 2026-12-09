import { LitElement, html } from 'lit';
import { t, idiomaAtual } from '../lib/i18n.js';
import { sb } from '../lib/supabase.js';

// Conversa do participante com o organizador dentro do bolão (como _secaoMensagensHtml do app ativo):
// histórico em balões (minhas à direita), hora, campo "Escreva uma mensagem" com Enter para enviar,
// e marca como lidas as mensagens recebidas do outro lado. lado="organizador" é a mesma conversa vista pelo organizador
// (renderConversaOrganizador do ativo): as dele à direita e marca como lidas as do participante.
class LaMensagensBolao extends LitElement {
  static properties = { bp: { attribute: 'bp' }, lado: { attribute: 'lado' }, titulo: { attribute: 'titulo' }, _msgs: { state: true }, _erro: { state: true }, _enviando: { state: true } };
  createRenderRoot() { return this; }

  updated(m) {
    if (m.has('bp') && this.bp) this._carregar();
    const l = this.querySelector('.msg-lista'); if (l) l.scrollTop = l.scrollHeight;
  }

  get _eu() { return this.lado === 'organizador' ? 'organizador' : 'participante'; }
  get _outro() { return this._eu === 'organizador' ? 'participante' : 'organizador'; }

  async _carregar() {
    const { data } = await sb.from('bolao_mensagens').select('*').eq('bolao_participante_id', this.bp).order('criado_em');
    this._msgs = data || [];
    try { await sb.from('bolao_mensagens').update({ lida_em: new Date().toISOString() }).eq('bolao_participante_id', this.bp).eq('remetente', this._outro).is('lida_em', null); } catch (e) {}
  }

  async _enviar() {
    const inp = this.querySelector('.msg-entrada');
    const texto = (inp.value || '').trim(); if (!texto) return;
    this._erro = ''; this._enviando = true;
    const { error } = await sb.from('bolao_mensagens').insert({ bolao_participante_id: this.bp, remetente: this._eu, mensagem: texto });
    this._enviando = false;
    if (error) { this._erro = t('geral.erro_enviar', { msg: error.message }); return; }
    inp.value = '';
    this._carregar();
  }

  _hora(iso) {
    const d = new Date(iso), loc = idiomaAtual();
    const h = d.toLocaleTimeString(loc, { hour: '2-digit', minute: '2-digit' });
    return d.toDateString() === new Date().toDateString() ? h : d.toLocaleDateString(loc) + ' ' + h;
  }

  render() {
    const msgs = this._msgs || [];
    return html`
      <section class="painel"><h2><m3e-icon name="chat"></m3e-icon>${this.titulo || t('boloes.mensagens_organizador')}</h2>
        <div class="msg-lista">
          ${msgs.length ? msgs.map(m => html`
            <div class="balao ${m.remetente === this._eu ? 'minha' : ''}">${m.mensagem}<small>${this._hora(m.criado_em)}</small></div>`)
            : html`<p class="meta">${t('boloes.nenhuma_msg_ainda')}</p>`}
        </div>
        <div class="msg-envio">
          <input class="msg-entrada" placeholder=${t('boloes.escreva_mensagem')} @keydown=${e => { if (e.key === 'Enter') this._enviar(); }}>
          <m3e-button variant="filled" ?disabled=${this._enviando} @click=${() => this._enviar()}>${t('geral.enviar')}</m3e-button>
        </div>
        ${this._erro ? html`<p class="sig-msg" role="alert">${this._erro}</p>` : ''}
      </section>`;
  }
}
customElements.define('la-mensagens-bolao', LaMensagensBolao);
