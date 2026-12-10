import { LitElement, html } from 'lit';
import { t } from '../lib/i18n.js';
import { sb } from '../lib/supabase.js';
import { ir } from '../lib/rotas.js';
import { puro } from '../lib/texto.js';
import { aviso, confirmar, pedirTexto, alertar } from '../lib/avisos.js';
import { regras } from '../lib/jogos.js';

// Painel de Administração / Painel do Gestor — junção do celular (renderPainelAdminPWA) com o Desktop (renderPainelAdmin),
// para a v7 ter o que cada um tem:
//  • Saúde do Sistema (execuções da tarefa automática de resultado): administrador e gestor (como no celular);
//  • Limite de geração de jogos: o administrador define o teto de todos; o gestor, o próprio limite dentro do teto (celular);
//  • Solicitações de nova senha (SMTP bloqueado): gerar link de troca (WhatsApp) e excluir; limpar as vencidas;
//  • Criar usuário de teste (administrador);
//  • Usuários: administrador vê todos (acesso, nível, conceder/revogar, remover); o gestor vê "Meus participantes"
//    (os dos bolões dele, pela RLS) com acesso trimestral/semestral/anual — como no Desktop.
// Rota: #/admin.
const sem = s => puro(String(s || '').replace(/<[^>]+>/g, '').replace(/[\p{Extended_Pictographic}️]/gu, '')).trim();
const TRIAL_DIAS = 10; // AG_TRIAL_DIAS do Desktop
const TETO_MIN = 1000, TETO_MAX = 50000;
const fmtDH = iso => new Date(iso).toLocaleString(undefined, { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
// Número para o wa.me (igual nos dois apps): brasileiro ganha o 55; EUA (1 + 10 dígitos) ou com "+" fica como está.
function waNumero(raw) {
  const s = String(raw || '').trim(), d = s.replace(/\D/g, '');
  if (s.charAt(0) === '+') return d;
  if (d.length === 11 && d.charAt(0) === '1' && d.charAt(2) !== '9') return d;
  return d.length <= 11 ? '55' + d : d;
}

class LaAdmin extends LitElement {
  static properties = { _v: { state: true } };
  createRenderRoot() { return this; }
  constructor() { super(); this._v = 0; this.d = null; this.ocupado = false; }
  connectedCallback() { super.connectedCallback(); this._carregar(); }
  _att() { this._v++; }

  async _carregar() {
    const L = await regras();
    try {
      const { data: { user } } = await sb.auth.getUser();
      const { data: eu } = await sb.from('perfis').select('is_admin,super_admin,limite_geracao_jogos').eq('id', user.id).maybeSingle();
      if (!eu || (!eu.is_admin && !eu.super_admin)) { aviso(sem(t('v7.fx.acesso_restrito'))); ir('/organizador'); return; }
      const sup = !!eu.super_admin;
      const [teto, cron, solic, perfis] = await Promise.all([
        L._obterTetoJogosGeracaoPWA(),
        sb.from('execucoes_cron').select('executado_em,sucesso,pendentes_processados,detalhe').order('executado_em', { ascending: false }).limit(10),
        sb.from('reset_senha_solicitacoes').select('id,email,whatsapp,criado_em,atendido_em,token_expira_em,token_usado_em').order('criado_em', { ascending: true }),
        sb.from('perfis').select('id,nome_completo,email,permanente,is_admin,super_admin,acesso_expira_em,trial_inicio,assinatura,bloqueio_organizador,created_at').order('created_at', { ascending: false })
      ]);
      this.d = { meuId: user.id, sup, teto, meuLimite: eu.limite_geracao_jogos, cron: cron.data || [], solic: solic.data || [], perfis: (perfis.data || []).filter(p => sup || p.id !== user.id), erroPerfis: perfis.error && perfis.error.message };
      this.limite = String(sup ? teto : (eu.limite_geracao_jogos || teto));
    } catch (e) { this.d = { erro: e.message }; }
    this._att();
  }

  async _token() { const { data: { session } } = await sb.auth.getSession(); if (!session) throw new Error(sem(t('v7.fx.sessao_expirada'))); return session.access_token; }
  async _funcao(nome, corpo) {
    const tk = await this._token();
    const r = await fetch(import.meta.env.VITE_SUPABASE_URL + '/functions/v1/' + nome, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tk, apikey: import.meta.env.VITE_SUPABASE_KEY }, body: JSON.stringify(corpo) });
    const out = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(out.error || r.status);
    return out;
  }
  async _acao(fn, ok) {
    if (this.ocupado) return; this.ocupado = true; this._att();
    try { const m = await fn(); if (m !== false) aviso(m || ok); await this._carregar(); }
    catch (e) { aviso(sem(t('v7.fx.erro_conexao', { msg: e.message }))); }
    finally { this.ocupado = false; this._att(); }
  }

  _salvarLimite() {
    const d = this.d, max = d.sup ? TETO_MAX : d.teto;
    let v = parseInt(this.limite, 10); if (!v) { aviso(sem(t('v7.fx.numero_invalido'))); return; }
    v = Math.min(max, Math.max(TETO_MIN, v)); this.limite = String(v);
    this._acao(async () => {
      const { error } = d.sup
        ? await sb.from('configuracoes_sistema').update({ limite_geracao_jogos_max: v, updated_at: new Date().toISOString() }).eq('id', 1)
        : await sb.from('perfis').update({ limite_geracao_jogos: v }).eq('id', d.meuId);
      if (error) throw error;
    }, sem(t('v7.fx.limite_salvo')));
  }

  _gerarLink(s) {
    this._acao(async () => {
      const out = await this._funcao('admin-resetar-senha-participante', { solicitacao_id: s.id, email: s.email });
      // No app do Windows a página é um arquivo local: o link vai sempre para o site (como o PARTICIPANTE_APP_URL do Desktop).
      const base = /^https:/.test(location.origin) ? location.origin : 'https://lottoanalytics-participante.netlify.app';
      const link = base + '/?trocarSenha=' + out.token;
      const texto = t('v7.fx.whatsapp_texto_link', { link });
      if (s.whatsapp) window.open('https://wa.me/' + waNumero(s.whatsapp) + '?text=' + encodeURIComponent(texto), '_blank');
      else await alertar(sem(t('v7.fx.whatsapp_nao_cadastrado', { email: s.email })) + '\n\n' + link);
      return sem(t('v7.fx.link_gerado_para', { email: s.email }));
    });
  }
  async _excluirSolic(id) {
    if (!await confirmar(sem(t('v7.fx.confirmar_excluir_solicitacao')), sem(t('v7.fx.excluir_solicitacao')), true)) return;
    this._acao(async () => { const { error } = await sb.rpc('rpc_admin_excluir_solicitacao_senha', { p_id: id }); if (error) throw error; }, sem(t('v7.fx.solicitacao_excluida')));
  }
  async _limparVencidas(n) {
    if (!await confirmar(sem(t('v7.fx.confirmar_excluir_vencidas', { n })), sem(t('v7.fx.excluir_solicitacao')), true)) return;
    this._acao(async () => { const { data, error } = await sb.rpc('rpc_admin_limpar_solicitacoes_vencidas', { p_dias: 7 }); if (error) throw error; return sem(t('v7.fx.vencidas_excluidas', { n: data || 0 })); });
  }
  _criarUsuario() {
    const f = this.querySelector('.adm-criar'), v = n => (f.querySelector('[name=' + n + ']').value || '').trim();
    const nome = v('nome'), email = v('email'), senha = f.querySelector('[name=senha]').value || '', permanente = f.querySelector('[name=permanente]').checked;
    if (!nome || !email || senha.length < 6) { aviso(sem(t('v7.fx.preencha_nome_email_senha'))); return; }
    this._acao(async () => { await this._funcao('admin-criar-usuario', { nome_completo: nome, email, senha, permanente }); return sem(t('v7.fx.usuario_criado_toast', { email })); });
  }
  _conceder(p) {
    const tier = (this.querySelector('#tier-' + p.id) || {}).value || 'trimestral';
    this._acao(async () => { const { error } = await sb.rpc('rpc_admin_conceder_acesso', { p_user_id: p.id, p_tier: tier }); if (error) throw error; }, sem(t('v7.fx.acesso_concedido_toast')));
  }
  _revogar(p) { this._acao(async () => { const { error } = await sb.rpc('rpc_admin_conceder_acesso', { p_user_id: p.id, p_tier: 'revogar' }); if (error) throw error; }, sem(t('v7.fx.acesso_revogado_toast', { email: p.email }))); }
  _nivel(p, nivel) {
    const par = { admin: [true, true, false], gestor: [true, false, false], organizador: [false, false, true], participante: [false, false, false] }[nivel];
    this._acao(async () => { const { error } = await sb.rpc('rpc_admin_definir_papel', { p_user_id: p.id, p_is_admin: par[0], p_super_admin: par[1], p_organizador: par[2] }); if (error) throw error; }, sem(t('v7.fx.papel_atualizado_toast')));
  }
  async _remover(p) {
    const dig = await pedirTexto(sem(t('v7.fx.confirmar_remover_usuario', { email: p.email })), 'email');
    if (dig == null) return;
    if (String(dig).trim().toLowerCase() !== String(p.email).trim().toLowerCase()) { aviso(sem(t('v7.fx.email_nao_confere'))); return; }
    this._acao(async () => { await this._funcao('admin-remover-usuario', { user_id: p.id }); return sem(t('v7.fx.usuario_removido_toast', { email: p.email })); });
  }

  // _adminStatusHtml do Desktop: Assinatura → Permanente → acesso até/expirado → teste de 10 dias.
  _status(p) {
    if (p.assinatura) return ['info', t('v7.fx.assinatura')];
    if (p.permanente) return ['ok', t('v7.fx.permanente')];
    if (p.acesso_expira_em) { const e = new Date(p.acesso_expira_em); return Date.now() < e ? ['ok', t('v7.fx.ativo_ate', { data: e.toLocaleDateString() })] : ['erro', t('v7.fx.expirado_em', { data: e.toLocaleDateString() })]; }
    const fim = new Date(new Date(p.trial_inicio).getTime() + TRIAL_DIAS * 864e5);
    return Date.now() <= fim ? ['warn', t('v7.fx.trial_ate', { data: fim.toLocaleDateString() })] : ['erro', t('v7.fx.trial_expirado')];
  }

  _usuario(p) {
    const d = this.d, souEu = p.id === d.meuId, podeAcesso = d.sup || !p.super_admin, [cls, st] = this._status(p);
    const tierAtual = p.assinatura ? 'assinatura' : p.permanente ? 'permanente' : 'trimestral';
    const tiers = ['trimestral', 'semestral', 'anual'].concat(d.sup ? ['permanente', 'assinatura'] : []);
    const temAcesso = p.permanente || p.acesso_expira_em;
    const orgOk = !p.bloqueio_organizador && (p.permanente || (p.acesso_expira_em && new Date(p.acesso_expira_em) > new Date()));
    const nivel = p.super_admin ? 'admin' : p.is_admin ? 'gestor' : orgOk ? 'organizador' : 'participante';
    const rotNivel = { participante: 'v7.fx.participante', organizador: 'v7.fx.organizador', gestor: 'v7.fx.gestor', admin: 'v7.fx.administrador_software' };
    return html`<details class="adm-usr">
      <summary><div class="adm-usr-txt"><b>${p.nome_completo || '—'}${p.super_admin ? html` <m3e-icon name="settings"></m3e-icon>` : p.is_admin ? html` <m3e-icon name="shield"></m3e-icon>` : ''}</b><small class="meta">${p.email}</small></div>
        <span class="tag ${cls}">${sem(st)}</span><m3e-icon name="expand_more" class="adm-seta"></m3e-icon></summary>
      <div class="adm-usr-corpo">
        ${podeAcesso ? html`<m3e-form-field variant="outlined"><label slot="label">${sem(t('v7.fx.acesso'))}</label>
          <select id=${'tier-' + p.id}>${tiers.map(v => html`<option value=${v} ?selected=${v === tierAtual}>${sem(t('v7.fx.' + v))}</option>`)}</select></m3e-form-field>` : ''}
        ${d.sup && !souEu ? html`<m3e-form-field variant="outlined"><label slot="label">${sem(t('v7.fx.nivel'))}</label>
          <select @change=${e => this._nivel(p, e.target.value)}>${Object.keys(rotNivel).map(v => html`<option value=${v} ?selected=${v === nivel}>${sem(t(rotNivel[v]))}</option>`)}</select></m3e-form-field>` : ''}
        <div class="adm-botoes">
          ${podeAcesso ? html`<m3e-button variant="tonal" @click=${() => this._conceder(p)}><m3e-icon slot="icon" name="sync"></m3e-icon>${sem(t('v7.fx.conceder_renovar'))}</m3e-button>` : ''}
          ${podeAcesso && temAcesso ? html`<m3e-button variant="outlined" @click=${() => this._revogar(p)}><m3e-icon slot="icon" name="lock"></m3e-icon>${sem(t('v7.fx.revogar'))}</m3e-button>` : ''}
          ${d.sup && !souEu && !p.is_admin ? html`<m3e-button variant="text" class="perigo" @click=${() => this._remover(p)}><m3e-icon slot="icon" name="delete"></m3e-icon>${sem(t('v7.fx.remover'))}</m3e-button>` : ''}
        </div></div></details>`;
  }

  render() {
    const d = this.d;
    const cab = html`<header class="cabeca">
      <m3e-icon-button aria-label=${t('geral.voltar')} @click=${() => ir('/organizador')}><m3e-icon name="arrow_back"></m3e-icon></m3e-icon-button>
      <div class="cabeca-txt"><h1>${d && d.sup === false ? sem(t('v7.fx.painel_gestor')) : sem(t('v7.fx.painel_admin'))}</h1></div></header>`;
    if (!d) return html`<div class="centro"><m3e-loading-indicator></m3e-loading-indicator></div>`;
    if (d.erro) return html`<div class="tela">${cab}<div class="erro"><span>${d.erro}</span></div></div>`;
    const ult = d.cron[0], mins = ult ? Math.round((Date.now() - new Date(ult.executado_em)) / 60000) : null, atrasado = mins != null && mins > 90;
    const lim = Date.now() - 7 * 864e5, fimS = x => new Date(x.token_usado_em || x.atendido_em || x.criado_em).getTime();
    const pend = d.solic.filter(x => !x.atendido_em && new Date(x.criado_em) >= lim);
    const atend = d.solic.filter(x => x.atendido_em && fimS(x) >= lim).sort((p, q) => fimS(q) - fimS(p));
    const recentes = pend.concat(atend), vencidas = d.solic.length - recentes.length;
    const stSolic = s => s.token_usado_em ? html`<span class="ok">${sem(t('v7.fx.solic_trocada', { d: fmtDH(s.token_usado_em) }))}</span>`
      : s.atendido_em ? (new Date(s.token_expira_em || 0) > new Date() ? html`<span class="warn">${sem(t('v7.fx.solic_link_gerado', { d: fmtDH(s.atendido_em), v: fmtDH(s.token_expira_em) }))}</span>` : html`<span class="meta">${sem(t('v7.fx.solic_link_expirou', { d: fmtDH(s.token_expira_em || s.atendido_em) }))}</span>`)
      : html`<span class="warn">${sem(t('v7.fx.solic_pendente'))}</span>`;
    return html`<div class="tela admin" style="max-width:880px">${cab}
      <section class="painel"><div class="res-tit"><m3e-icon name="monitor_heart"></m3e-icon><h2>${sem(t('v7.fx.saude_sistema'))}</h2></div>
        <p class="meta">${sem(t('v7.fx.roda_sozinho_desc'))} ${ult ? html`${sem(t('v7.fx.ultima_vez'))} <b class=${atrasado ? 'erro-txt' : 'ok'}>${mins < 2 ? sem(t('v7.fx.agora_mesmo')) : sem(t('v7.fx.ha_n_min', { n: mins }))}</b>` : sem(t('v7.fx.nenhuma_execucao'))}</p>
        ${d.cron.length ? html`<table class="fx-tabela"><thead><tr><th>${sem(t('v7.fx.quando'))}</th><th>${sem(t('v7.fx.status'))}</th><th>${sem(t('v7.fx.resumo'))}</th></tr></thead>
          <tbody>${d.cron.map(e => html`<tr><td>${new Date(e.executado_em).toLocaleString()}</td><td class=${e.sucesso ? 'ok' : 'erro-txt'}><b>${sem(t(e.sucesso ? 'v7.fx.cron_ok' : 'v7.fx.cron_falhou'))}</b></td><td>${sem(t('v7.fx.concursos_verificados', { n: e.pendentes_processados }))}</td></tr>`)}</tbody></table>` : ''}
      </section>

      <section class="painel"><div class="res-tit"><m3e-icon name="casino"></m3e-icon><h2>${sem(t('v7.fx.limite_geracao_jogos'))}</h2></div>
        <p class="meta">${d.sup ? sem(t('v7.fx.limite_geracao_desc')) : sem(t('v7.fx.limite_gestor_desc', { teto: d.teto.toLocaleString() }))}</p>
        <div class="adm-linha"><m3e-form-field variant="outlined"><label slot="label">${sem(t('v7.fx.limite_geracao_jogos'))}</label>
          <input type="number" min=${TETO_MIN} max=${d.sup ? TETO_MAX : d.teto} .value=${this.limite} @input=${e => { this.limite = e.target.value; }}></m3e-form-field>
          <m3e-button variant="filled" ?disabled=${this.ocupado} @click=${() => this._salvarLimite()}>${sem(t('v7.fx.salvar'))}</m3e-button></div>
      </section>

      <section class="painel"><div class="res-tit"><m3e-icon name="lock_open"></m3e-icon><h2>${sem(t('v7.fx.solicitacoes_nova_senha', { n: pend.length }))}</h2></div>
        <p class="meta">${sem(t('v7.fx.smtp_bloqueado_desc'))}</p>
        ${recentes.length ? recentes.map(s => html`<div class="adm-solic"><b>${s.email}</b><small class="meta">${s.whatsapp || '—'} · ${new Date(s.criado_em).toLocaleString()}</small><small>${stSolic(s)}</small>
          <div class="adm-botoes">${s.token_usado_em ? '' : html`<m3e-button variant="tonal" ?disabled=${this.ocupado} @click=${() => this._gerarLink(s)}><m3e-icon slot="icon" name="link"></m3e-icon>${sem(t(s.atendido_em ? 'v7.fx.gerar_novo_link' : 'v7.fx.gerar_link_troca'))}</m3e-button>`}
            <m3e-button variant="text" class="perigo" @click=${() => this._excluirSolic(s.id)}><m3e-icon slot="icon" name="delete"></m3e-icon>${sem(t('v7.fx.excluir_solicitacao'))}</m3e-button></div></div>`)
          : html`<p class="meta">${sem(t('v7.fx.nenhuma_solicitacao_pendente'))}</p>`}
        ${vencidas ? html`<p class="meta">${sem(t('v7.fx.solic_vencidas', { n: vencidas }))}</p><m3e-button variant="text" class="perigo" @click=${() => this._limparVencidas(vencidas)}><m3e-icon slot="icon" name="delete_sweep"></m3e-icon>${sem(t('v7.fx.excluir_vencidas', { n: vencidas }))}</m3e-button>` : ''}
      </section>

      ${d.sup ? html`<section class="painel adm-criar"><div class="res-tit"><m3e-icon name="person_add"></m3e-icon><h2>${sem(t('v7.fx.criar_usuario_teste_desc'))}</h2></div>
        <div class="adm-grade">
          <m3e-form-field variant="outlined"><label slot="label">${sem(t('v7.fx.nome_completo'))}</label><input name="nome"></m3e-form-field>
          <m3e-form-field variant="outlined"><label slot="label">${sem(t('v7.fx.email'))}</label><input name="email" type="email"></m3e-form-field>
          <m3e-form-field variant="outlined"><label slot="label">${sem(t('v7.fx.senha_minimo'))}</label><input name="senha" type="text" autocomplete="off"></m3e-form-field>
          <label class="ij-check"><input type="checkbox" name="permanente" class="gj-chk"> ${sem(t('v7.fx.marcar_permanente'))}</label></div>
        <m3e-button variant="filled" ?disabled=${this.ocupado} @click=${() => this._criarUsuario()}><m3e-icon slot="icon" name="person_add"></m3e-icon>${sem(t('v7.fx.criar_usuario_teste'))}</m3e-button>
      </section>` : ''}

      <section class="painel"><div class="res-tit"><m3e-icon name="group"></m3e-icon><h2>${sem(d.sup ? t('v7.fx.usuarios_cadastrados', { n: d.perfis.length }) : t('v7.fx.meus_participantes', { n: d.perfis.length }))}</h2></div>
        ${!d.sup ? html`<p class="meta">${sem(t('v7.fx.participantes_dos_boloes_desc'))}</p>` : ''}
        ${d.perfis.length ? d.perfis.map(p => this._usuario(p)) : html`<p class="meta">${sem(t('v7.fx.nenhum_usuario_encontrado'))}</p>`}
        ${d.erroPerfis ? html`<p class="erro-txt">${sem(t('v7.fx.erro_carregar_usuarios', { msg: d.erroPerfis }))}</p>` : ''}
      </section>
    </div>`;
  }
}
customElements.define('la-admin', LaAdmin);
