import { LitElement, html } from 'lit';
import { t, IDIOMAS, idiomaAtual, definirIdioma } from '../lib/i18n.js';
import { sb, rpc } from '../lib/supabase.js';
import { usuarioAtual, sair } from '../lib/sessao.js';
import { ir } from '../lib/rotas.js';
import { aviso } from '../lib/avisos.js';
import { EMAIL_SUPORTE } from '../lib/site.js';
import { podeInstalar, instalar, aoMudarInstalacao, rodandoInstalado } from '../lib/pwa.js';
import { enviarComprovante } from '../lib/pagamento.js';
import { rico } from '../lib/texto.js';
import '../componentes/seletor-tema.js';
import { temVideoGeral, comoFazerLigado, alternarComoFazer } from '../lib/videos.js';
import { exportarBackup, importarBackup } from '../lib/backup.js';
import { biometriaDisponivel, biometriaAtiva, ativarBiometria, desativarBiometria } from '../lib/biometria.js';
import { pushSuportado, iosSemInstalar, pushAtivo, ativarPush, desativarPush } from '../lib/push.js';

// Perfil, com o conteúdo do app ativo (renderPerfil): Dados Pessoais, status PRO (já é PRO · teste até <data> ·
// "Quero ser PRO"), biometria e notificações (base ainda em construção), comprovantes de PIX de todos os bolões
// com envio para um bolão ainda aberto; e no app novo também tema, idioma, instalar o app e sair.
const dataHora = iso => { const d = new Date(iso), l = idiomaAtual(); return d.toLocaleDateString(l) + ' ' + d.toLocaleTimeString(l, { hour: '2-digit', minute: '2-digit' }); };

class LaPerfil extends LitElement {
  static properties = { _push: { state: true }, _bio: { state: true }, _inst: { state: true }, _pro: { state: true }, _boloes: { state: true }, _comps: { state: true } };
  createRenderRoot() { return this; }
  connectedCallback() {
    super.connectedCallback();
    this._inst = podeInstalar(); this._off = aoMudarInstalacao(v => { this._inst = v; });
    this._carregar();
    biometriaDisponivel().then(v => { this._bio = v; });
    pushAtivo().then(v => { this._push = v; });
  }
  disconnectedCallback() { super.disconnectedCallback(); this._off && this._off(); }

  async _carregar() {
    const uid = (await sb.auth.getUser()).data.user.id;
    const [perfil, proprios, boloes, comps] = await Promise.all([
      sb.from('perfis').select('permanente,acesso_expira_em,bloqueio_organizador').eq('id', uid).maybeSingle().then(r => r.data, () => null),
      sb.from('boloes').select('id', { count: 'exact', head: true }).eq('user_id', uid).is('deleted_at', null).then(r => r.count || 0, () => 0),
      rpc('rpc_participante_meus_boloes').catch(() => []),
      rpc('rpc_participante_meus_comprovantes').catch(() => [])
    ]);
    const bloqueado = perfil && perfil.bloqueio_organizador;
    const jaPro = !bloqueado && (proprios > 0 || (perfil && perfil.permanente));
    const teste = !bloqueado && perfil && perfil.acesso_expira_em && new Date(perfil.acesso_expira_em) > new Date();
    this._pro = jaPro ? { tipo: 'pro' } : teste ? { tipo: 'teste', ate: perfil.acesso_expira_em } : { tipo: 'pedir' };
    this._boloes = boloes || []; this._comps = comps || [];
  }

  async _ativarPush() {
    try { await ativarPush(); this._push = true; aviso(t('perfil.push_ativado_toast')); }
    catch (e) { aviso(e.codigo === 'permissao' ? t('perfil.permissao_negada') : e.codigo === 'sw' ? t('perfil.erro_registrar_sw') : t('perfil.nao_foi_possivel_ativar', { msg: e.message || e })); }
  }
  async _desativarPush() {
    try { await desativarPush(); aviso(t('perfil.push_desativado_toast')); } catch (e) { aviso(t('perfil.erro_desativar', { msg: e.message || e })); }
    this._push = await pushAtivo();
  }

  async _ativarBio() {
    try { const u = (await sb.auth.getUser()).data.user; await ativarBiometria(u && u.email); aviso(t('perfil.biometria_ativada_toast')); this.requestUpdate(); }
    catch (e) { aviso(t('perfil.nao_foi_possivel_ativar', { msg: e.message || e })); }
  }

  async _pedirPro() {
    try { await rpc('rpc_solicitar_teste_organizador'); aviso(t('perfil.pro_solicitado_toast')); this._carregar(); }
    catch (e) { aviso(t('geral.erro_enviar', { msg: e.message })); }
  }

  async _enviarComp(e) {
    const f = e.target.files && e.target.files[0]; if (!f) return;
    const [bp, bolao] = (this.querySelector('#perfil-comp-bolao').value || '').split('|');
    await enviarComprovante(bp, bolao, f); this._carregar();
  }

  _comprovantes() {
    const boloes = this._boloes || [];
    if (!boloes.length) return '';
    const abertos = boloes.filter(b => !b.ativado_em && b.convite_status !== 'pendente'), lista = this._comps || [];
    return html`
      <details class="painel"><summary class="resumo-det"><m3e-icon name="receipt_long"></m3e-icon>${t('boloes.comprovantes_pix')}${lista.length ? ` (${lista.length})` : ''}</summary>
        <p class="meta">${t('boloes.envie_comprovante_qualquer_bolao')}</p>
        ${abertos.length ? html`
          <m3e-form-field variant="outlined"><label slot="label" for="perfil-comp-bolao">${t('boloes.bolao_label')}</label>
            <select id="perfil-comp-bolao">${abertos.map(b => html`<option value="${b.participante_id}|${b.bolao_id}">${b.nome}</option>`)}</select></m3e-form-field>
          <label class="botao-arquivo"><m3e-icon name="attach_file"></m3e-icon>${t('boloes.enviar_comprovante')}<input type="file" accept="image/*,application/pdf" hidden @change=${e => this._enviarComp(e)}></label>`
          : html`<p class="meta">${t('boloes.nenhum_bolao_aceita_comprovante')}</p>`}
        ${lista.length ? html`<m3e-action-list>${lista.map(c => html`
            <m3e-list-action @click=${() => window.open(c.foto_url, '_blank', 'noopener')}>
              ${/\.pdf(\?|$)/i.test(c.foto_url) ? html`<span slot="leading" class="selo-icone"><m3e-icon name="description"></m3e-icon></span>` : html`<img slot="leading" class="mini-comp" src=${c.foto_url} alt="">`}
              <span class="nm">${c.bolao_nome}</span><span slot="supporting-text" class="sub">${dataHora(c.created_at)}</span>
            </m3e-list-action>`)}</m3e-action-list>`
          : html`<p class="meta">${t('boloes.nenhum_comprovante_ainda')}</p>`}
      </details>`;
  }

  render() {
    const u = usuarioAtual();
    const p = this._pro;
    return html`
      <div class="tela" style="max-width:640px">
        <header><h1>${t('geral.perfil')}</h1><p class="meta">${u && u.email}</p></header>

        <m3e-action-list class="painel">
          <m3e-list-action @click=${() => ir('/perfil/dados')}><m3e-icon slot="leading" name="badge"></m3e-icon>
            <span class="nm">${t('perfil.dados_pessoais')}</span><span slot="supporting-text" class="sub">${t('perfil.sub_dados_pessoais')}</span>
            <m3e-icon slot="trailing" name="chevron_right"></m3e-icon></m3e-list-action>
        </m3e-action-list>

        <section class="painel">
          <dl class="linhas">
            <dt><m3e-icon name="star" class="ico-linha"></m3e-icon> ${t('perfil.pro_titulo')}</dt>
            <dd>${!p ? '…' : p.tipo === 'pro' ? html`<span class="ok"><m3e-icon name="verified" class="ico-linha"></m3e-icon> PRO</span>`
              : p.tipo === 'teste' ? html`<span class="meta">${t('perfil.pro_teste_ativo_ate', { data: dataHora(p.ate) })}</span>`
              : html`<m3e-button variant="text" @click=${() => this._pedirPro()}>${t('perfil.pro_quero_ser')}</m3e-button>`}</dd>
            <dt><m3e-icon name="fingerprint" class="ico-linha"></m3e-icon> ${t('perfil.desbloqueio_biometria')}</dt><dd>${this._bio === undefined ? '…' : !this._bio ? html`<span class="meta">${t('perfil.sem_biometria_disponivel')}</span>`
              : biometriaAtiva() ? html`<m3e-button variant="text" @click=${() => { desativarBiometria(); aviso(t('perfil.biometria_desativada_toast')); this.requestUpdate(); }}><m3e-icon slot="icon" name="check_circle"></m3e-icon>${t('geral.desativar')}</m3e-button>`
              : html`<m3e-button variant="text" @click=${() => this._ativarBio()}>${t('geral.ativar')}</m3e-button>`}</dd>
            <dt><m3e-icon name="notifications" class="ico-linha"></m3e-icon> ${t('perfil.notificacoes')}</dt><dd>${!pushSuportado() ? html`<span class="meta">${iosSemInstalar() ? t('perfil.ios_sem_instalar') : t('perfil.sem_suporte_push')}</span>`
              : this._push === undefined ? '…' : this._push ? html`<m3e-button variant="text" @click=${() => this._desativarPush()}><m3e-icon slot="icon" name="check_circle"></m3e-icon>${t('geral.desativar')}</m3e-button>`
              : html`<m3e-button variant="text" @click=${() => this._ativarPush()}>${t('geral.ativar')}</m3e-button>`}</dd>
            ${temVideoGeral() ? html`<dt><m3e-icon name="smart_display" class="ico-linha"></m3e-icon> ${t('cf.perfil_titulo')}</dt>
              <dd><m3e-button variant="text" @click=${() => { alternarComoFazer(); this.requestUpdate(); }}>${comoFazerLigado()
                ? html`<m3e-icon slot="icon" name="check_circle"></m3e-icon>${t('geral.desativar')}` : t('geral.ativar')}</m3e-button></dd>` : ''}
          </dl>
        </section>

        ${this._comprovantes()}

        <section class="painel">
          <div class="bloco-cab"><h2>${t('v7.tema')}</h2><la-seletor-tema></la-seletor-tema></div>
        </section>

        <m3e-action-list class="painel">
          <m3e-list-action @click=${() => exportarBackup()}><m3e-icon slot="leading" name="download"></m3e-icon>
            <span class="nm">${t('v7.fx.exportar_backup')}</span><span slot="supporting-text" class="sub">${t('v7.fx.exportar_backup_sub')}</span></m3e-list-action>
          <m3e-list-action @click=${() => this.querySelector('#backup-arquivo').click()}><m3e-icon slot="leading" name="upload"></m3e-icon>
            <span class="nm">${t('v7.fx.importar_backup')}</span><span slot="supporting-text" class="sub">${t('v7.fx.importar_backup_sub')}</span></m3e-list-action>
        </m3e-action-list>
        <input type="file" id="backup-arquivo" accept=".json,application/json" hidden @change=${e => { importarBackup(e.target.files[0]); e.target.value = ''; }}>

        <section class="painel">
          <h2>${t('v7.idioma')}</h2>
          <m3e-action-list>
            ${IDIOMAS.map(i => html`
              <m3e-list-action @click=${() => definirIdioma(i.codigo)} aria-current=${idiomaAtual() === i.codigo ? 'true' : 'false'}>
                <span class="nm" style="font-weight:${idiomaAtual() === i.codigo ? 800 : 500}">${i.rotulo}</span>
                ${idiomaAtual() === i.codigo ? html`<m3e-icon slot="trailing" name="check"></m3e-icon>` : ''}
              </m3e-list-action>`)}
          </m3e-action-list>
        </section>

        <m3e-action-list class="painel">
          <m3e-list-action @click=${() => { location.href = 'mailto:' + EMAIL_SUPORTE; }}><m3e-icon slot="leading" name="mail"></m3e-icon>
            <span class="nm">${t('v7.perfil.suporte')}</span><span slot="supporting-text" class="sub">${EMAIL_SUPORTE}</span></m3e-list-action>
        </m3e-action-list>

        ${this._inst && !rodandoInstalado() ? html`<m3e-button variant="tonal" @click=${instalar}><m3e-icon slot="icon" name="install_mobile"></m3e-icon>${t('v7.pwa.instalar')}</m3e-button>` : ''}
        <m3e-button variant="outlined" @click=${sair}><m3e-icon slot="icon" name="logout"></m3e-icon>${t('geral.sair')}</m3e-button>
      </div>`;
  }
}
customElements.define('la-perfil', LaPerfil);
