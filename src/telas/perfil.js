import { LitElement, html } from 'lit';
import { t, IDIOMAS, idiomaAtual, definirIdioma, moeda } from '../lib/i18n.js';
import { sb, rpc } from '../lib/supabase.js';
import { usuarioAtual, sair } from '../lib/sessao.js';
import { ir } from '../lib/rotas.js';
import { aviso } from '../lib/avisos.js';
import { EMAIL_SUPORTE } from '../lib/site.js';
import { podeInstalar, instalar, aoMudarInstalacao, rodandoInstalado } from '../lib/pwa.js';
import { enviarComprovante } from '../lib/pagamento.js';
import { faltaAssinar } from '../lib/falta-assinar.js';
import { rico } from '../lib/texto.js';
import { conta, carregarConta } from '../lib/conta.js';
import '../componentes/seletor-tema.js';
import { temVideoGeral, comoFazerLigado, alternarComoFazer } from '../lib/videos.js';
import { exportarBackup, importarBackup } from '../lib/backup.js';
import { biometriaDisponivel, biometriaAtiva, ativarBiometria, desativarBiometria } from '../lib/biometria.js';
import { pushSuportado, iosSemInstalar, pushAtivo, ativarPush, desativarPush } from '../lib/push.js';
import { iconeCab } from '../lib/cabecalho.js';
import { colunas } from '../lib/colunas.js';

// Perfil, com o conteúdo do app ativo (renderPerfil): Dados Pessoais, status PRO (já é PRO · teste até <data> ·
// "Quero ser PRO"), biometria e notificações (base ainda em construção), comprovantes de PIX de todos os bolões
// com envio para um bolão ainda aberto; e no app novo também tema, idioma, instalar o app e sair.
const dataHora = iso => { const d = new Date(iso), l = idiomaAtual(); return d.toLocaleDateString(l) + ' ' + d.toLocaleTimeString(l, { hour: '2-digit', minute: '2-digit' }); };

class LaPerfil extends LitElement {
  static properties = { _push: { state: true }, _bio: { state: true }, _inst: { state: true }, _pro: { state: true }, _boloes: { state: true }, _comps: { state: true }, _ganho: { state: true } };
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
    rpc('rpc_participante_meu_historico').then(h => { this._ganho = ((h && h.participacoes) || []).reduce((a, p) => a + Number(p.valor_ganho || 0), 0); }).catch(() => { this._ganho = 0; });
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
    // carregarConta: sem ela, o Organizador e o "Criar bolão" só apareciam depois de passar pela Página Inicial (24/12/2026)
    try { await rpc('rpc_solicitar_teste_organizador'); aviso(t('perfil.pro_solicitado_toast')); this._carregar(); carregarConta().catch(() => {}); }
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
    // sem a assinatura dos termos, o comprovante daquele bolão não entra (29/12/2026)
    const abertos = boloes.filter(b => !b.ativado_em && b.convite_status !== 'pendente' && b.termos_aceitos_em), falta = boloes.filter(faltaAssinar), lista = this._comps || [];
    return html`
      <section class="la-cartao pf-o6 pf-comps">
        <div class="la-secao-cab"><h2>${t('boloes.comprovantes_pix')}${lista.length ? ` (${lista.length})` : ''}</h2></div>
        <p class="la-linha-sub" style="white-space:normal">${t('boloes.envie_comprovante_qualquer_bolao')}</p>
        ${falta.map(b => html`<div class="faixa warn"><m3e-icon name="edit"></m3e-icon><span>${b.nome}: ${t('v7.as.falta_curto')}</span>
          <button type="button" class="la-btn ouro" @click=${() => ir('/bolao/' + b.bolao_id)}>${t('v7.as.agora')}</button></div>`)}
        ${abertos.length ? html`
          <m3e-form-field variant="outlined"><label slot="label" for="perfil-comp-bolao">${t('boloes.bolao_label')}</label>
            <select id="perfil-comp-bolao">${abertos.map(b => html`<option value="${b.participante_id}|${b.bolao_id}">${b.nome}</option>`)}</select></m3e-form-field>
          <label class="la-btn pf-arquivo"><m3e-icon name="attach_file"></m3e-icon>${t('boloes.enviar_comprovante')}<input type="file" accept="image/*,application/pdf" hidden @change=${e => this._enviarComp(e)}></label>`
          : falta.length ? '' : html`<p class="la-linha-sub" style="white-space:normal">${t('boloes.nenhum_bolao_aceita_comprovante')}</p>`}
        ${lista.length ? html`<div class="em-colunas em-linhas" style=${colunas(lista.length, 3)}>${lista.map(c => html`
            <button type="button" class="la-linha" @click=${() => window.open(c.foto_url, '_blank', 'noopener')}>
              ${/\.pdf(\?|$)/i.test(c.foto_url) ? html`<span class="la-icone-q"><m3e-icon name="description"></m3e-icon></span>` : html`<img class="mini-comp" src=${c.foto_url} alt="">`}
              <span class="la-linha-txt"><span class="la-linha-tit">${c.bolao_nome}</span><span class="la-linha-sub">${dataHora(c.created_at)}</span></span>
            </button>`)}</div>`
          : html`<p class="la-linha-sub" style="white-space:normal">${t('boloes.nenhum_comprovante_ainda')}</p>`}
      </section>`;
  }

  // Linha de configuração: ícone, título, subtítulo e, à direita, o controle
  _cfg(icone, titulo, sub, controle) {
    return html`<div class="la-linha pf-cfg"><span class="la-icone-q"><m3e-icon name=${icone}></m3e-icon></span>
      <span class="la-linha-txt"><span class="la-linha-tit">${titulo}</span>${sub ? html`<span class="la-linha-sub">${sub}</span>` : ''}</span>${controle}</div>`;
  }
  _atalho(icone, titulo, sub, acao, extra = '') {
    return html`<button type="button" class="la-linha ${extra}" @click=${acao}><span class="la-icone-q"><m3e-icon name=${icone}></m3e-icon></span>
      <span class="la-linha-txt"><span class="la-linha-tit">${titulo}</span>${sub ? html`<span class="la-linha-sub">${sub}</span>` : ''}</span>
      <m3e-icon name="chevron_right" aria-hidden="true"></m3e-icon></button>`;
  }

  render() {
    const u = usuarioAtual(), c = conta();
    const p = this._pro;
    const nome = c.nome || (u && u.email) || '';
    const ini = nome.trim().split(/\s+/).filter(Boolean).map(x => x[0]).slice(0, 2).join('').toUpperCase() || '?';
    const toggle = (ligado, ligar, desligar) => html`<m3e-switch ?checked=${ligado} aria-label=${t(ligado ? 'geral.desativar' : 'geral.ativar')} @change=${e => (e.target.checked ? ligar() : desligar())}></m3e-switch>`;
    const ativos = (this._boloes || []).filter(b => b.convite_status === 'aceito' && !b.encerrado);
    const cotas = ativos.reduce((a, b) => a + (b.cota_inicio != null && b.cota_fim != null ? b.cota_fim - b.cota_inicio + 1 : 0), 0);
    return html`
      <div class="pf">
        <header class="la-cab">${iconeCab('person')}<div><h1>${t('geral.perfil')}</h1><p>${t('v7.pf.sub')}</p></div></header>
        <div class="pf-colunas">
          <div class="pf-col pf-esq">
            <section class="la-cartao pf-quem">
              <span class="pf-avatar">${c.foto ? html`<img src=${c.foto} alt="">` : ini}</span>
              <b class="pf-nome">${nome}</b>
              <span class="la-linha-sub">${u && u.email}</span>
              ${p && p.tipo === 'pro' ? html`<span class="la-selo ouro"><m3e-icon name="verified"></m3e-icon>PRO</span>`
                : p && p.tipo === 'teste' ? html`<span class="la-selo ouro">${t('perfil.pro_badge_titulo_teste')}</span>` : ''}
            </section>
            <section class="la-cartao pf-o4">
              <div class="la-secao-cab"><h2>${t('perfil.pro_titulo')}</h2></div>
              ${!p ? html`<div class="la-esqueleto" style="height:28px"></div>` : p.tipo === 'pro' ? html`<span class="la-selo ok"><m3e-icon name="verified"></m3e-icon>PRO</span>`
                : p.tipo === 'teste' ? html`<p class="la-linha-sub" style="white-space:normal">${t('perfil.pro_teste_ativo_ate', { data: dataHora(p.ate) })}</p>`
                : html`<div><button type="button" class="la-btn ouro" @click=${() => this._pedirPro()}><m3e-icon name="star"></m3e-icon>${t('perfil.pro_quero_ser')}</button></div>`}
            </section>
            <section class="la-cartao pf-atalhos pf-o2">
              ${this._atalho('badge', t('perfil.dados_pessoais'), t('perfil.sub_dados_pessoais'), () => ir('/perfil/dados'))}
              ${this._inst && !rodandoInstalado() ? this._atalho('install_mobile', t('v7.pwa.instalar'), '', instalar) : ''}
              ${this._atalho('mail', t('v7.perfil.suporte'), EMAIL_SUPORTE, () => { location.href = 'mailto:' + EMAIL_SUPORTE; })}
              ${this._atalho('logout', t('geral.sair'), t('perfil.sub_sair'), sair)}
            </section>
            <section class="la-cartao pf-atalhos pf-o7">
              ${this._atalho('download', t('v7.fx.exportar_backup'), t('v7.fx.exportar_backup_sub'), () => exportarBackup())}
              ${this._atalho('upload', t('v7.fx.importar_backup'), t('v7.fx.importar_backup_sub'), () => this.querySelector('#backup-arquivo').click())}
              <input type="file" id="backup-arquivo" accept=".json,application/json" hidden @change=${e => { importarBackup(e.target.files[0]); e.target.value = ''; }}>
            </section>
          </div>
          <div class="pf-col pf-dir">
            <section class="la-cartao pf-o3">
              <div class="la-secao-cab"><h2>${t('v7.pf.visao')}</h2></div>
              <div class="pf-visao">
                <div><b>${this._boloes ? ativos.length : '…'}</b><small>${t('v7.pf.boloes_ativos')}</small></div>
                <div><b>${this._boloes ? cotas : '…'}</b><small>${t('v7.pf.cotas')}</small></div>
                <div><b class="pf-ouro">${this._ganho == null ? '…' : moeda(this._ganho)}</b><small>${t('v7.pf.premios')}</small></div>
              </div>
            </section>
            <section class="la-cartao pf-pref pf-o5">
              <div class="la-secao-cab"><h2>${t('v7.pf.preferencias')}</h2></div>
              ${this._cfg('contrast', t('v7.tema'), t('v7.pf.tema_sub'), html`<la-seletor-tema></la-seletor-tema>`)}
              ${this._cfg('language', t('v7.idioma'), t('v7.pf.idioma_sub'), html`<select class="pf-idioma" aria-label=${t('v7.idioma')} @change=${e => definirIdioma(e.target.value)}>
                ${IDIOMAS.map(i => html`<option value=${i.codigo} ?selected=${idiomaAtual() === i.codigo}>${i.rotulo}</option>`)}</select>`)}
              ${this._cfg('notifications', t('perfil.notificacoes'), !pushSuportado() ? (iosSemInstalar() ? t('perfil.ios_sem_instalar') : t('perfil.sem_suporte_push')) : t('v7.pf.notif_sub'),
                !pushSuportado() ? '' : this._push === undefined ? html`<span class="la-linha-sub">…</span>` : toggle(this._push, () => this._ativarPush(), () => this._desativarPush()))}
              ${this._cfg('fingerprint', t('perfil.desbloqueio_biometria'), this._bio === false ? t('perfil.sem_biometria_disponivel') : t('v7.pf.bio_sub'),
                this._bio === undefined ? html`<span class="la-linha-sub">…</span>` : !this._bio ? '' : toggle(biometriaAtiva(), () => this._ativarBio(), () => { desativarBiometria(); aviso(t('perfil.biometria_desativada_toast')); this.requestUpdate(); }))}
              ${temVideoGeral() ? this._cfg('smart_display', t('cf.perfil_titulo'), '', toggle(comoFazerLigado(), () => { alternarComoFazer(); this.requestUpdate(); }, () => { alternarComoFazer(); this.requestUpdate(); })) : ''}
            </section>
          </div>
          ${this._comprovantes()}
        </div>
      </div>`;
  }
}
customElements.define('la-perfil', LaPerfil);
