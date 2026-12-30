import { LitElement, html } from 'lit';
import { t } from '../lib/i18n.js';
import { aviso } from '../lib/avisos.js';
import { enviarComprovante, enviarComprovanteOrganizador } from '../lib/pagamento.js';

// "Enviar em nome de": quem organiza escolhe de quem é o comprovante ANTES de mandar o arquivo, como na janela "Comprovantes PIX" do
// programa anterior (28/12/2026: sem a escolha, o comprovante de um participante foi parar no nome de quem organiza).
// Só entra quem já tem conta ligada; quem ainda não assinou os termos aparece sem poder ser escolhido (29/12/2026). `eu` = inscrição de quem organiza: o comprovante dele segue o caminho normal, com conferência na hora.
class LaEnviarEmNome extends LitElement {
  static properties = { bolaoId: { type: String, attribute: 'bolao-id' }, pessoas: { attribute: false }, eu: { type: String }, ativado: { type: Boolean }, _sel: { state: true }, _ocupado: { state: true } };
  createRenderRoot() { return this; }
  async _enviar(e, p) {
    const f = e.target.files && e.target.files[0]; e.target.value = '';
    if (!f || !p || this._ocupado) return;
    this._ocupado = true;
    try {
      if (p.id === this.eu && !this.ativado) await enviarComprovante(p.id, this.bolaoId, f);
      else await enviarComprovanteOrganizador(p.id, p.participante_user_id, this.bolaoId, f, p.id === this.eu ? '' : p.nome);
      this.dispatchEvent(new CustomEvent('enviado'));
    } catch (err) { aviso(t('boloes.erro_enviar_comprovante', { msg: err.message })); }
    this._ocupado = false;
  }
  render() {
    const l = (this.pessoas || []).filter(p => p.participante_user_id && (p.status || 'ativo') !== 'inativo');
    if (!l.length) return '';
    const podem = l.filter(p => p.termos_aceitos_em), p = podem.find(x => x.id === (this._sel == null ? this.eu : this._sel)), livre = p && !this._ocupado;
    return html`<p class="meta">${t('v7.org.em_nome_desc')}${podem.length < l.length ? ' ' + t('v7.as.so_assinou') : ''}</p>
      <div class="em-nome">
        <m3e-form-field variant="outlined" hide-subscript="always"><label slot="label">${t('v7.org.em_nome_de')}</label>
          <select @change=${e => { this._sel = e.target.value; }}>
            <option value="" ?selected=${!p}>${t('boloes.escolha_participante').replace(/\.$/, '')}</option>
            ${l.map(x => html`<option value=${x.id} ?selected=${p === x} ?disabled=${!x.termos_aceitos_em}>${x.termos_aceitos_em ? x.nome : t('v7.as.nome_falta', { nome: x.nome })}</option>`)}</select></m3e-form-field>
        <label class="la-btn ouro pf-arquivo ${livre ? '' : 'desligado'}" aria-disabled=${!livre}><m3e-icon name="attach_file"></m3e-icon>${t('geral.enviar')}
          <input type="file" accept="image/*,application/pdf" hidden ?disabled=${!livre} @change=${e => this._enviar(e, p)}></label>
      </div>`;
  }
}
customElements.define('la-enviar-em-nome', LaEnviarEmNome);
