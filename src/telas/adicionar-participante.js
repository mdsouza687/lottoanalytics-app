import { LitElement, html } from 'lit';
import { SITE } from '../lib/site.js';
import { live } from 'lit/directives/live.js';
import { t, decimal } from '../lib/i18n.js';
import { sb } from '../lib/supabase.js';
import { ir } from '../lib/rotas.js';
import { aviso, confirmar, alertar, pedirTexto } from '../lib/avisos.js';
import { puro } from '../lib/texto.js';
import { botaoPorqueCpf, explicarCpf } from '../lib/cpf.js';
import { parseMoedaBRL, arrumarValor } from './criar-bolao.js';
import { mascaraCpf, cpfValido, emailValido } from '../lib/formularios.js';
import { prepararWhatsapp } from '../lib/whatsapp.js';
import { umaVez } from '../lib/uma-vez.js';
import { avisoSemApp } from '../lib/sem-app.js';
import { semAssinar, assinarMinhaParte } from '../lib/falta-assinar.js';
import { usuarioAtual } from '../lib/sessao.js';
import { iconeCab } from '../lib/cabecalho.js';
import { colunas } from '../lib/colunas.js';

// Adicionar participante a um bolão (renderVincularParticipanteBolao do app ativo, com _vpb*, _apbConvidar e
// "Carregar lista" (_plCarregarLista/_plEscolheLista/_plConfirmaCarregar)): busca no cadastro geral do organizador,
// escolhe a pessoa e define cotas e valor da cota (o pagamento só vem depois de a pessoa assinar os termos, 29/12/2026); ou
// cadastra alguém novo (nome, país + WhatsApp, e-mail);
// ou carrega uma lista salva inteira. Embaixo, quem já está no bolão, com o botão de convite para quem ainda não tem conta.
const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
const porNome = (a, b) => String(a.nome || '').localeCompare(String(b.nome || ''), 'pt-BR', { sensitivity: 'base' });
/** Cópia de _normalizarWhatsappPais. */
export function whatsappPais(raw, pais) {
  let d = (raw || '').replace(/\D/g, '');
  if (!d) return '';
  if (pais === 'US') { if (d.length === 10) d = '1' + d; return '+' + d; }
  if (pais === 'outro') return '+' + d;
  return d;
}
// Endereço do app para o link de convite: o próprio site; no Windows (arquivo local) e em testes locais, o site publicado.
// SITE vem de lib/site.js
const baseConvite = () => (/^https:/.test(location.origin) ? location.origin : SITE);

/** Gera o convite e abre o compartilhamento / WhatsApp (cópia de _apbConvidar). Devolve true se já tinha conta. */
export async function convidarParticipante(p) {
  let whatsapp = p.whatsapp;
  if (!whatsapp) {
    whatsapp = ((await pedirTexto(puro(t('boloes.whatsapp_prompt', { nome: p.nome })), 'tel')) || '').trim().replace(/\D/g, '');
    if (!whatsapp) { aviso(t('boloes.whatsapp_necessario')); return false; }
  }
  // WhatsApp direto com o convite e o link para instalar/entrar no app (como o 6.2.1 — pedido de 15/12/2026)
  const wa = prepararWhatsapp();
  try {
    const { data, error } = await sb.rpc('rpc_criar_convite', { p_participante_id: p.id, p_canal: 'link', p_telefone: null, p_whatsapp: whatsapp, p_email: p.email || null });
    if (error) throw error;
    if (data.auto_vinculado) { wa.cancelar(); aviso(puro(t('boloes.ja_tem_conta', { nome: p.nome }))); return true; }
    const link = baseConvite() + '/?convite=' + data.token;
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(link).catch(() => {});
    wa.enviar(whatsapp, t('boloes.whatsapp_convite_msg', { nome: p.nome, link }));
    return false;
  } catch (e) { wa.cancelar(); throw e; }
}

/** Listas do organizador com os membros (cópia de _lstCarregar). */
export async function carregarListas() {
  const r = await Promise.all([
    sb.from('listas_participantes').select('id,nome,updated_at,origem_bolao_id,origem_nome').is('deleted_at', null),
    sb.from('lista_participantes_itens').select('lista_id,avulso_id,cotas'),
    sb.from('participantes_avulsos').select('*').is('deleted_at', null)
  ]);
  for (const x of r) if (x.error) throw x.error;
  const avulsos = {}; (r[2].data || []).forEach(a => { avulsos[a.id] = a; });
  const listas = (r[0].data || []).map(l => ({ id: l.id, nome: l.nome, origemId: l.origem_bolao_id || null, origemNome: l.origem_nome || '', membros: [] })).sort(porNome);
  const porId = {}; listas.forEach(l => { porId[l.id] = l; });
  (r[1].data || []).forEach(i => { const l = porId[i.lista_id], a = avulsos[i.avulso_id]; if (l && a) l.membros.push({ avulso: a, cotas: i.cotas || 1 }); });
  listas.forEach(l => l.membros.sort((x, y) => porNome(x.avulso, y.avulso)));
  return { listas, avulsos: Object.values(avulsos).sort(porNome) };
}

class LaAdicionarParticipante extends LitElement {
  static properties = { bolaoId: { type: String, attribute: 'bolao-id' }, _v: { state: true }, _pronto: { state: true }, _erro: { state: true } };
  createRenderRoot() { return this; }
  constructor() {
    super();
    this.modo = 'busca'; this.busca = ''; this.sel = null;
    this.novo = { nome: '', pais: 'BR', whatsapp: '', email: '', cpf: '' };
    this.vinc = { cotas: '1', valor: '', cpf: '' };
    this.listasModal = null;
  }
  _att() { this._v = (this._v || 0) + 1; }
  connectedCallback() { super.connectedCallback(); this._carregar(); }

  async _carregar() {
    const [av, part, b] = await Promise.all([
      sb.from('participantes_avulsos').select('*').is('deleted_at', null).order('created_at', { ascending: false }),
      sb.from('bolao_participantes').select('*').eq('bolao_id', this.bolaoId).is('deleted_at', null).order('created_at', { ascending: false }),
      sb.from('boloes').select('nome').eq('id', this.bolaoId).maybeSingle()
    ]);
    this.avulsos = (av.data || []).sort(porNome);
    this.participantes = part.data || [];
    this.nome = (b.data && b.data.nome) || '';
    if (this.sel && !this.avulsos.find(x => x.id === this.sel.id)) this.sel = null;
    this._pronto = true; this._att();
  }

  _sugestoes() {
    const q = norm(this.busca), jaNomes = {}, jaContas = {};
    this.participantes.forEach(x => { jaNomes[norm(x.nome)] = 1; if (x.participante_user_id) jaContas[x.participante_user_id] = 1; });
    return this.avulsos.filter(p => p.nome && !jaNomes[norm(p.nome)] && !(p.participante_user_id && jaContas[p.participante_user_id]) && (!q || norm(p.nome).includes(q)));
  }

  async _cadastrarNovo() {
    this._erro = '';
    const nome = this.novo.nome.trim();
    if (!nome) { this._erro = t('boloes.nome_obrigatorio'); return; }
    // CPF obrigatório para todo participante (isenção do ITCMD — pedido do usuário, 09/12).
    // CPF pode ficar para depois (10/12): a pessoa só participa depois de informar o CPF no app. Se digitado, precisa ser válido.
    if (this.novo.cpf.replace(/\D/g, '') && !cpfValido(this.novo.cpf)) { this._erro = t('v7.doc.cpf_invalido_ou_vazio'); return; }
    const email = this.novo.email.trim();
    if (email && !emailValido(email)) { this._erro = t('auth.email_formato_invalido'); return; } // sem isso o convite por e-mail nunca chega
    try {
      const { data: u } = await sb.auth.getUser();
      const uid = u && u.user && u.user.id;
      const { data: novo, error } = await sb.from('participantes_avulsos').insert({ gestor_id: uid, nome, whatsapp: whatsappPais(this.novo.whatsapp, this.novo.pais) || null, email: email || null, cpf: cpfValido(this.novo.cpf) ? this.novo.cpf : null }).select().single();
      if (error) throw error;
      this.modo = 'busca'; this.novo = { nome: '', pais: 'BR', whatsapp: '', email: '', cpf: '' };
      await this._carregar();
      this.sel = this.avulsos.find(x => x.id === novo.id) || novo; this._att();
    } catch (e) { this._erro = t('geral.erro_enviar', { msg: e.message }); }
  }

  async _vincular() {
    this._erro = '';
    const cotas = parseInt(this.vinc.cotas, 10) || 1;
    const valor = parseMoedaBRL(this.vinc.valor) || 0;
    try {
      // Quem está no cadastro sem CPF precisa ganhar um antes de entrar no bolão (o CPF é copiado do cadastro para o bolão).
      if (!cpfValido(this.sel.cpf) && this.vinc.cpf.replace(/\D/g, '')) {
        if (!cpfValido(this.vinc.cpf)) { this._erro = t('v7.doc.cpf_invalido_ou_vazio'); this._att(); return; }
        const u = await sb.from('participantes_avulsos').update({ cpf: this.vinc.cpf }).eq('id', this.sel.id);
        if (u.error) throw u.error;
        this.sel.cpf = this.vinc.cpf;
      }
      const { data: novo, error } = await sb.rpc('rpc_add_participante_bolao_de_avulso', {
        p_bolao_id: this.bolaoId, p_participante_avulso_id: this.sel.id, p_cotas: cotas, p_valor_cota: valor, p_status_pag: 'naopagou'
      });
      if (error) throw error;
      if (!novo.participante_user_id && (novo.whatsapp || novo.email)) {
        const { error: e2 } = await sb.rpc('rpc_criar_convite', { p_participante_id: novo.id, p_canal: 'link', p_telefone: null, p_whatsapp: novo.whatsapp || null, p_email: novo.email || null });
        if (e2) console.warn('[adicionar participante]', e2.message);
      }
      const souEu = novo.participante_user_id && novo.participante_user_id === (usuarioAtual() || {}).id;
      this.sel = null; this.vinc = { cotas: '1', valor: '', cpf: '' };
      aviso(t(novo.participante_user_id && !souEu ? 'v7.org.adicionado_convite' : 'v7.org.participante_adicionado'));
      await this._carregar();
      if (souEu) await this._assinarMinha(novo); // quem organiza e participa assina na hora
    } catch (e) { this._erro = t('geral.erro_enviar', { msg: e.message }); this._att(); }
  }

  async _assinarMinha(p) { if (await assinarMinhaParte(p)) await this._carregar(); }

  async _convidar(p) {
    try { await convidarParticipante(p); await this._carregar(); }
    catch (e) { aviso(t('boloes.erro_gerar_convite')); console.warn('[convite]', e.message); }
  }

  // Carregar lista salva (cópia de _plCarregarLista → _plEscolheLista → _plConfirmaCarregar).
  async _abrirListas() {
    let d; try { d = await carregarListas(); } catch (e) { await alertar(t('listas.erro', { msg: e.message })); return; }
    if (!d.listas.length) { if (await confirmar(t('listas.nenhuma_carregar'), t('listas.btn_gerenciar'))) ir('/organizador/listas'); return; }
    this.listasModal = d.listas; this._att();
  }
  async _escolherLista(l) {
    this.listasModal = null; this._att();
    const nomes = {}, contas = {};
    this.participantes.forEach(p => { nomes[norm(p.nome)] = 1; if (p.participante_user_id) contas[p.participante_user_id] = 1; });
    let novos = l.membros.filter(m => !nomes[norm(m.avulso.nome)] && !(m.avulso.participante_user_id && contas[m.avulso.participante_user_id]));
    if (!novos.length) { await alertar(t('listas.carregar_nada')); return; }
    // Sem CPF válido no cadastro, a pessoa não entra (isenção do ITCMD): avisa quem ficou de fora.
    // Sem CPF no cadastro: entra no bolão, mas só participa depois de informar o CPF no app (pedido do usuário, 10/12).
    const semCpf = novos.filter(m => !cpfValido(m.avulso.cpf));
    if (semCpf.length) await alertar(t('v7.doc.lista_sem_cpf_entram', { nomes: semCpf.map(m => m.avulso.nome).join(', ') }));
    const resumo = l.nome + '\n\n' + t('listas.carregar_resumo', { novos: novos.length, ja: l.membros.length - novos.length }) + '\n\n' + novos.map(m => m.avulso.nome + ' (' + m.cotas + ')').join('\n');
    if (!(await confirmar(resumo, t('listas.carregar_confirma', { n: novos.length })))) return;
    const r = await sb.rpc('rpc_bolao_adicionar_participantes', { p_bolao_id: this.bolaoId, p_itens: novos.map(m => ({ avulso_id: m.avulso.id, cotas: m.cotas })) });
    if (r.error) { await alertar(r.error.message); return; }
    aviso(t('listas.carregar_ok', { n: (r.data && r.data.adicionados) || 0 }));
    this._carregar();
  }

  _campo(rotulo, conteudo, cls = '') { return html`<m3e-form-field variant="outlined" class=${cls}><label slot="label">${rotulo}</label>${conteudo}</m3e-form-field>`; }

  _cartaoTopo() {
    if (this.modo === 'novo') {
      const n = this.novo, set = k => e => { n[k] = e.target.value; this._att(); };
      return html`<section class="painel">
        <h2><m3e-icon name="person_add"></m3e-icon> ${t('organizador.cadastrar_novo_titulo')}</h2>
        ${this._campo(t('boloes.nome'), html`<input .value=${live(n.nome)} @input=${set('nome')} autocomplete="off">`)}
        <div class="linha-pix">
          ${this._campo(t('v7.org.pais'), html`<select @change=${set('pais')}>
            <option value="BR" ?selected=${n.pais === 'BR'}>+55</option><option value="US" ?selected=${n.pais === 'US'}>+1</option>
            <option value="outro" ?selected=${n.pais === 'outro'}>${t('boloes.pais_outro')}</option></select>`)}
          ${this._campo('WhatsApp', html`<input type="tel" inputmode="tel" .value=${live(n.whatsapp)} @input=${set('whatsapp')}>`)}
        </div>
        ${this._campo(t('v7.doc.cpf_opcional'), html`<input inputmode="numeric" placeholder="000.000.000-00" .value=${live(n.cpf)} @input=${e => { e.target.value = mascaraCpf(e.target.value); n.cpf = e.target.value; this._att(); }}>`)}
        ${this._campo('E-mail', html`<input type="email" .value=${live(n.email)} @input=${set('email')} autocomplete="off">`)}
        ${botaoPorqueCpf()}
        <div class="botoes-linha">
          <button type="button" class="la-btn ouro" ?disabled=${this.ocupada} @click=${() => umaVez(this, () => this._cadastrarNovo())}>${t('geral.continuar')}</button>
          <button type="button" class="la-btn texto" @click=${() => { this.modo = 'busca'; this._erro = ''; this._att(); }}>${t('geral.cancelar')}</button>
        </div>
      </section>`;
    }
    if (this.sel) {
      const v = this.vinc, set = k => e => { v[k] = e.target.value; this._att(); };
      return html`<section class="painel">
        <div><h2>${this.sel.nome}</h2><p class="meta">${this.sel.whatsapp || this.sel.email || '—'}${cpfValido(this.sel.cpf) ? ' · CPF ' + mascaraCpf(this.sel.cpf) : ''}</p></div>
        ${!cpfValido(this.sel.cpf) ? html`${this._campo(t('v7.doc.cpf_opcional'), html`<input inputmode="numeric" placeholder="000.000.000-00" .value=${live(v.cpf)} @input=${e => { e.target.value = mascaraCpf(e.target.value); v.cpf = e.target.value; this._att(); }}>`)}
          ${botaoPorqueCpf()}` : ''}
        <div class="ij-linha">
          ${this._campo(t('boloes.th_cotas'), html`<input type="number" min="1" .value=${live(v.cotas)} @input=${set('cotas')}>`)}
          ${this._campo(t('boloes.th_valor_barra_cota'), html`<input inputmode="decimal" placeholder=${decimal(0, 2)} .value=${live(v.valor)} @input=${set('valor')} @change=${e => { v.valor = arrumarValor(e.target.value); this._att(); }}>`)}
        </div>
        <p class="meta">${t('v7.as.adicionar')}</p>
        <div class="botoes-linha">
          <button type="button" class="la-btn ouro" ?disabled=${this.ocupada} @click=${() => umaVez(this, () => this._vincular())}><m3e-icon name="check"></m3e-icon>${puro(t('organizador.confirmar_vinculo'))}</button>
          <button type="button" class="la-btn texto" @click=${() => { this.sel = null; this._erro = ''; this._att(); }}>${t('geral.cancelar')}</button>
        </div>
      </section>`;
    }
    const sug = this._sugestoes();
    return html`<section class="painel">
      ${this._campo(t('organizador.buscar_participante_placeholder'), html`<input type="search" autocomplete="off" .value=${live(this.busca)} @input=${e => { this.busca = e.target.value; this._att(); }}>`)}
      ${!sug.length ? html`<p class="meta">${t('organizador.nenhum_avulso_encontrado')}</p>` : html`
        <m3e-action-list class="lista-sugestoes">${sug.map(p => html`<m3e-list-action @click=${() => { this.sel = p; this._att(); }}>
          <m3e-icon slot="leading" name="person"></m3e-icon><span class="nm">${p.nome}</span>
          <span slot="supporting-text" class="sub">${p.whatsapp || p.email || '—'}</span></m3e-list-action>`)}</m3e-action-list>`}
      <div class="botoes-linha">
        <button type="button" class="la-btn" @click=${() => { this.modo = 'novo'; this._att(); }}><m3e-icon name="person_add"></m3e-icon>${t('organizador.cadastrar_novo_titulo')}</button>
        <button type="button" class="la-btn" @click=${() => this._abrirListas()}><m3e-icon name="folder_open"></m3e-icon>${t('listas.btn_carregar')}</button>
      </div>
    </section>`;
  }

  render() {
    if (!this._pronto) return html`<div class="centro"><m3e-loading-indicator aria-label=${t('geral.carregando_pontos')}></m3e-loading-indicator></div>`;
    return html`
      <div class="tela form-bolao">
        <header class="cabeca">
          <m3e-icon-button aria-label=${t('geral.voltar')} @click=${() => ir('/bolao/' + this.bolaoId)}><m3e-icon name="arrow_back"></m3e-icon></m3e-icon-button>
          ${iconeCab('person_add')}<div class="cabeca-txt"><h1>${puro(t('organizador.vincular_participante_titulo'))}</h1><p class="meta">${this.nome}</p></div>
        </header>
        <p class="meta">${t('organizador.vincular_participante_desc')}</p>
        <div class="solto em-colunas" style=${colunas(2, 2)}>
        ${this._cartaoTopo()}
        ${this._erro ? html`<div class="erro" role="alert"><span>${this._erro}</span></div>` : ''}

        <section class="painel">
          <h2>${t('v7.org.no_bolao', { n: this.participantes.length })}</h2>
          ${avisoSemApp(this.participantes)}
          ${!this.participantes.length ? html`<p class="meta">${t('organizador.nenhum_participante_vinculado')}</p>` : html`
            <ul class="ij-lista">${this.participantes.map(p => html`<li>
              <span><b>${p.nome}</b><small class="meta">${p.whatsapp || p.email || '—'} · ${p.cotas} ${p.cotas === 1 ? t('boloes.cota_singular') : t('boloes.cotas_plural')}</small></span>
              ${p.participante_user_id && p.participante_user_id === (usuarioAtual() || {}).id && semAssinar(p) ? html`<button type="button" class="la-btn ouro" @click=${() => this._assinarMinha(p)}><m3e-icon name="edit"></m3e-icon>${t('v7.as.agora')}</button>`
                : p.participante_user_id && p.convite_status === 'aceito' && semAssinar(p) ? html`<span class="tag warn"><m3e-icon name="edit"></m3e-icon>${t('v7.as.falta')}</span>`
                : p.participante_user_id && p.convite_status === 'aceito' ? html`<span class="tag ok"><m3e-icon name="verified"></m3e-icon>${t('boloes.status_aceito')}</span>`
                : p.participante_user_id ? html`<span class="tag neutra"><m3e-icon name="mail"></m3e-icon>${t('v7.org.convite_enviado')}</span>`
                : html`<button type="button" class="la-btn" @click=${() => this._convidar(p)}><m3e-icon name="mail"></m3e-icon>${t('v7.org.convidar')}</button>`}
            </li>`)}</ul>`}
        </section></div>

        ${this.listasModal ? html`<m3e-dialog open @closed=${() => { this.listasModal = null; this._att(); }}>
          <span slot="header">${t('listas.carregar_titulo')}</span>
          <m3e-action-list>${this.listasModal.map(l => html`<m3e-list-action @click=${() => this._escolherLista(l)}>
            <m3e-icon slot="leading" name="folder"></m3e-icon><span class="nm">${l.nome}</span>
            <span slot="supporting-text" class="sub">${t(l.membros.length === 1 ? 'listas.uma_pessoa' : 'listas.n_pessoas', { n: l.membros.length })}</span></m3e-list-action>`)}</m3e-action-list>
          <button type="button" class="la-btn texto" slot="actions" @click=${() => { this.listasModal = null; this._att(); }}>${t('geral.cancelar')}</button>
        </m3e-dialog>` : ''}
      </div>`;
  }
}
customElements.define('la-adicionar-participante', LaAdicionarParticipante);
