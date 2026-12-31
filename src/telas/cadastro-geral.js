import { LitElement, html } from 'lit';
import { SITE } from '../lib/site.js';
import { t } from '../lib/i18n.js';
import { sb } from '../lib/supabase.js';
import { ir } from '../lib/rotas.js';
import { aviso, pedirTexto } from '../lib/avisos.js';
import { puro } from '../lib/texto.js';
import { mascaraCpf, mascaraCnpj, cpfValido, emailValido } from '../lib/formularios.js';
import { botaoPorqueCpf, explicarCpf } from '../lib/cpf.js';
import { whatsappPais } from './adicionar-participante.js';
import { prepararWhatsapp } from '../lib/whatsapp.js';
import { umaVez } from '../lib/uma-vez.js';
import { iconeCab } from '../lib/cabecalho.js';
import { colunas } from '../lib/colunas.js';

// Cadastro geral de participantes (renderParticipantesAvulsosOrganizador do app ativo): adicionar ou editar (nome,
// WhatsApp com país, e-mail, CPF, endereço com busca por CEP, chave PIX) e a lista em ordem alfabética com editar e
// convidar (link do convite pelo compartilhar do aparelho ou WhatsApp). CPF obrigatório e validado (decisão de 09/12,
// isenção do ITCMD) — no ativo ainda era opcional aqui.
const sem = s => puro(String(s || '').replace(/<[^>]+>/g, '')).trim();
const mascaraCep = v => { const d = String(v || '').replace(/\D/g, '').slice(0, 8); return d.replace(/(\d{5})(\d)/, '$1-$2'); };
async function buscarCep(cep) {
  cep = String(cep || '').replace(/\D/g, ''); if (cep.length !== 8) return null;
  try { const d = await (await fetch('https://viacep.com.br/ws/' + cep + '/json/')).json(); return d && !d.erro ? { rua: d.logradouro || '', bairro: d.bairro || '', cidade: d.localidade || '', uf: d.uf || '' } : null; } catch (e) { return null; }
}
function paisDoWhatsapp(s) {
  s = String(s || '');
  if (s.charAt(0) !== '+') return { pais: 'BR', numero: s };
  const d = s.replace(/\D/g, '');
  if (d.length === 11 && d.charAt(0) === '1') return { pais: 'US', numero: d.slice(1) };
  return { pais: 'outro', numero: d };
}
const vazio = () => ({ nome: '', pais: 'BR', whatsapp: '', email: '', cpf: '', cep: '', rua: '', bairro: '', cidade: '', uf: '', numero: '', complemento: '', pixTipo: 'cpf', pix: '', enderecoAtual: '' });

class LaCadastroGeral extends LitElement {
  static properties = { _v: { state: true } };
  createRenderRoot() { return this; }
  constructor() { super(); this._v = 0; this.lista = null; this.f = vazio(); this.editando = null; this.erro = ''; this.cepStatus = ''; }
  _att() { this._v++; }
  connectedCallback() { super.connectedCallback(); this._carregar(); }

  async _carregar() {
    const { data, error } = await sb.from('participantes_avulsos').select('*').is('deleted_at', null).order('created_at', { ascending: false });
    if (error) console.warn('[cadastro geral]', error.message);
    // ordem alfabética, sem diferenciar acento/caixa
    this.lista = (data || []).sort((a, b) => String(a.nome || '').localeCompare(String(b.nome || ''), 'pt-BR', { sensitivity: 'base' }));
    this._att();
  }

  _editar(p) {
    const w = paisDoWhatsapp(p.whatsapp);
    this.editando = p.id; this.erro = ''; this.cepStatus = '';
    this.f = { ...vazio(), nome: p.nome || '', pais: w.pais, whatsapp: w.numero, email: p.email || '', cpf: p.cpf || '', pixTipo: p.pix_tipo || 'cpf', pix: p.pix || '', enderecoAtual: p.endereco || '' };
    this._att(); window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  _cancelar() { this.editando = null; this.f = vazio(); this.erro = ''; this._att(); }

  async _cep(v) {
    this.f.cep = mascaraCep(v); this._att();
    if (this.f.cep.replace(/\D/g, '').length !== 8) { this.cepStatus = ''; this._att(); return; }
    this.cepStatus = sem(t('organizador.buscando_cep')); this._att();
    const end = await buscarCep(this.f.cep);
    if (!end) { this.cepStatus = sem(t('organizador.cep_nao_encontrado')); this._att(); return; }
    Object.assign(this.f, end); this.cepStatus = '✓ ' + sem(t('organizador.cep_encontrado')); this._att();
    const n = this.querySelector('#cg-numero'); if (n) n.focus();
  }

  // Endereço num texto só (mesmo formato de bolao_participantes.endereco): só monta se rua ou número foi preenchido.
  _endereco() {
    const f = this.f, rua = f.rua.trim(), numero = f.numero.trim(), comp = f.complemento.trim();
    if (!rua && !numero) return null;
    const partes = [rua + (numero ? ', ' + numero : '') + (comp ? ' - ' + comp : '')];
    if (f.bairro.trim()) partes.push(f.bairro.trim());
    if (f.cidade.trim() || f.uf.trim()) partes.push(f.cidade.trim() + (f.uf.trim() ? '/' + f.uf.trim() : ''));
    if (f.cep.trim()) partes.push('CEP ' + f.cep.trim());
    return partes.join(' - ');
  }

  async _salvar() {
    const f = this.f, nome = f.nome.trim();
    this.erro = '';
    if (!nome) { this.erro = sem(t('boloes.nome_obrigatorio')); this._att(); return; }
    const estrangeiro = f.pais && f.pais !== 'BR'; // fora do Brasil o CPF é opcional: a pessoa informa o documento do país no próprio app
    if (estrangeiro ? (f.cpf.replace(/\D/g, '') && !cpfValido(f.cpf)) : !cpfValido(f.cpf)) { this.erro = sem(t('v7.doc.cpf_participante_obrigatorio')); this._att(); if (!f.cpf.replace(/D/g, '')) explicarCpf(); return; }
    const email = f.email.trim();
    if (email && !emailValido(email)) { this.erro = sem(t('auth.email_formato_invalido')); this._att(); return; }
    const end = this._endereco(), pix = f.pix.trim();
    const dados = { nome, whatsapp: whatsappPais(f.whatsapp, f.pais) || null, email: email || null, cpf: f.cpf, pix: pix || null, pix_tipo: pix ? f.pixTipo : null };
    if (end != null || !this.editando) dados.endereco = end; // ao editar sem mexer no endereço, mantém o que estava gravado
    try {
      if (this.editando) {
        const { error } = await sb.from('participantes_avulsos').update(dados).eq('id', this.editando);
        if (error) throw error;
      } else {
        const { data: { user } } = await sb.auth.getUser();
        const { error } = await sb.from('participantes_avulsos').insert({ ...dados, gestor_id: user && user.id });
        if (error) throw error;
      }
      aviso('✓ ' + sem(t(this.editando ? 'geral.atualizado' : 'boloes.adicionar')));
      this._cancelar(); this._carregar();
    } catch (e) { this.erro = sem(t('geral.erro_enviar', { msg: e.message })); this._att(); }
  }

  async _convidar(p) {
    let whatsapp = p.whatsapp;
    if (!whatsapp) {
      whatsapp = String((await pedirTexto(sem(t('boloes.whatsapp_prompt', { nome: p.nome })), 'tel')) || '').trim().replace(/\D/g, '');
      if (!whatsapp) { aviso(sem(t('boloes.whatsapp_necessario'))); return; }
      await sb.from('participantes_avulsos').update({ whatsapp }).eq('id', p.id);
    }
    // WhatsApp direto com o convite e o link para instalar/entrar no app (como o 6.2.1 — pedido de 15/12/2026)
    const wa = prepararWhatsapp();
    try {
      const { data, error } = await sb.rpc('rpc_criar_convite_avulso', { p_participante_avulso_id: p.id, p_canal: 'link' });
      if (error) throw error;
      const base = SITE; // Windows: arquivo local → site
      const link = base + '/?convite=' + data.token + '&tipo=avulso';
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(link).catch(() => {});
      wa.enviar(whatsapp, t('boloes.whatsapp_convite_msg', { nome: p.nome, link }));
      this._carregar();
    } catch (e) { wa.cancelar(); aviso(sem(t('boloes.erro_gerar_convite'))); console.warn('[convite avulso]', e.message); }
  }

  render() {
    if (!this.lista) return html`<div class="centro"><m3e-loading-indicator aria-label=${t('geral.carregando_pontos')}></m3e-loading-indicator></div>`;
    const f = this.f, ed = this.editando && this.lista.find(x => x.id === this.editando);
    const campo = (rotulo, valor, aoMudar, extra = {}) => html`<m3e-form-field variant="outlined" class=${extra.cls || ''}><label slot="label">${rotulo}</label>
      <input id=${extra.id || ''} type="text" inputmode=${extra.modo || 'text'} maxlength=${extra.max || 200} .value=${valor} @input=${e => aoMudar(e.target.value)}></m3e-form-field>`;
    const pixNomes = { cpf: 'CPF', cnpj: 'CNPJ', telefone: t('geral.telefone'), email: t('geral.email'), aleatoria: t('geral.aleatoria') };
    return html`
      <div class="tela cadastro-geral">
        <header class="cabeca">
          <m3e-icon-button aria-label=${t('geral.voltar')} @click=${() => ir('/organizador')}><m3e-icon name="arrow_back"></m3e-icon></m3e-icon-button>
          ${iconeCab('groups')}<div class="cabeca-txt"><h1>${sem(t('organizador.cadastro_geral_titulo'))}</h1><p class="meta">${sem(t('organizador.cadastro_geral_desc'))}</p></div>
        </header>
        <section class="painel">
          ${ed ? html`<h2><m3e-icon name="edit"></m3e-icon>${sem(t('organizador.editando_participante', { nome: ed.nome }))}</h2>` : ''}
          ${campo(sem(t('boloes.nome')), f.nome, v => { f.nome = v; })}
          <div class="cg-linha">
            <m3e-form-field variant="outlined" class="cg-pais">              <select .value=${f.pais} @change=${e => { f.pais = e.target.value; this._att(); }}>
                <option value="BR" ?selected=${f.pais === 'BR'}>🇧🇷 +55</option><option value="US" ?selected=${f.pais === 'US'}>🇺🇸 +1</option><option value="outro" ?selected=${f.pais === 'outro'}>🌐 ${sem(t('boloes.pais_outro'))}</option></select></m3e-form-field>
            ${campo('WhatsApp', f.whatsapp, v => { f.whatsapp = v; }, { modo: 'tel', cls: 'cg-cresce' })}
          </div>
          ${campo('E-mail', f.email, v => { f.email = v; }, { modo: 'email' })}
          <m3e-form-field variant="outlined"><label slot="label">${f.pais && f.pais !== 'BR' ? t('v7.doc.cpf_opcional') : 'CPF'}</label>
            <input type="text" inputmode="numeric" maxlength="14" .value=${f.cpf} @input=${e => { f.cpf = mascaraCpf(e.target.value); e.target.value = f.cpf; if (this.erro && cpfValido(f.cpf)) { this.erro = ''; this._att(); } }}></m3e-form-field>
          ${botaoPorqueCpf()}
          ${f.enderecoAtual ? html`<p class="meta">${sem(t('organizador.endereco_atual'))}: ${f.enderecoAtual}</p>` : ''}
          <div class="cg-linha">
            ${campo('CEP', f.cep, v => this._cep(v), { modo: 'numeric', max: 9, cls: 'cg-cep' })}
            <span class="meta">${this.cepStatus}</span>
          </div>
          ${campo(sem(t('organizador.rua')), f.rua, v => { f.rua = v; })}
          <div class="cg-linha">
            ${campo(sem(t('organizador.bairro')), f.bairro, v => { f.bairro = v; }, { cls: 'cg-cresce' })}
            ${campo(sem(t('organizador.cidade')), f.cidade, v => { f.cidade = v; }, { cls: 'cg-cresce' })}
            ${campo('UF', f.uf, v => { f.uf = v.toUpperCase(); }, { max: 2, cls: 'cg-uf' })}
          </div>
          <div class="cg-linha">
            <m3e-form-field variant="outlined" class="cg-num"><label slot="label">${sem(t('organizador.numero'))}</label>
              <input id="cg-numero" type="text" .value=${f.numero} @input=${e => { f.numero = e.target.value; }}></m3e-form-field>
            ${campo(sem(t('organizador.complemento')), f.complemento, v => { f.complemento = v; }, { cls: 'cg-cresce' })}
          </div>
          <div class="cg-linha">
            <m3e-form-field variant="outlined" class="cg-pix-tipo"><label slot="label">PIX</label>
              <select .value=${f.pixTipo} @change=${e => { f.pixTipo = e.target.value; }}>
                ${Object.keys(pixNomes).map(v => html`<option value=${v} ?selected=${f.pixTipo === v}>${sem(pixNomes[v])}</option>`)}</select></m3e-form-field>
            <m3e-form-field variant="outlined" class="cg-cresce"><label slot="label">${sem(t('perfil.chave_pix'))}</label>
              <input type="text" .value=${f.pix} @input=${e => { const v = e.target.value; f.pix = f.pixTipo === 'cpf' ? mascaraCpf(v) : f.pixTipo === 'cnpj' ? mascaraCnpj(v) : v; e.target.value = f.pix; }}></m3e-form-field>
          </div>
          ${this.erro ? html`<div class="erro" role="alert"><span>${this.erro}</span></div>` : ''}
          <button type="button" class="la-btn ouro" ?disabled=${this.ocupada} @click=${() => umaVez(this, () => this._salvar())}><m3e-icon name=${ed ? 'save' : 'person_add'}></m3e-icon>${sem(t(ed ? 'geral.salvar' : 'boloes.adicionar'))}</button>
          ${ed ? html`<button type="button" class="la-btn texto" @click=${() => this._cancelar()}>${sem(t('geral.cancelar'))}</button>` : ''}
        </section>
        ${!this.lista.length ? html`<section class="painel"><div class="vazio"><m3e-icon name="info"></m3e-icon><span>${sem(t('boloes.nenhum_avulso'))}</span></div></section>` : html`
          <m3e-action-list class="painel em-colunas" style=${colunas(this.lista.length, this.lista.length > 12 ? 2 : 1, 1)}>${this.lista.map(p => { const aceito = p.convite_status === 'aceito'; return html`
            <m3e-list-item>
              <span class="nm">${p.nome}${p.cpf ? '' : html` <span class="tag aviso">${sem(t(/^\+/.test(p.whatsapp || '') && !/^\+55/.test(p.whatsapp) ? 'v7.cg.sem_doc' : 'v7.cg.sem_cpf'))}</span>`}</span>
              <span slot="supporting-text">${p.whatsapp || p.email || '—'} · ${sem(t(aceito ? 'boloes.status_aceito' : 'boloes.status_pendente'))}</span>
              <span slot="trailing" class="cg-acoes">
                <m3e-icon-button aria-label=${sem(t('v7.cg.editar'))} @click=${() => this._editar(p)}><m3e-icon name="edit"></m3e-icon></m3e-icon-button>
                <m3e-icon-button aria-label=${sem(t(aceito ? 'boloes.title_ja_instalou' : 'boloes.title_convidar_app'))} title=${sem(t(aceito ? 'boloes.title_ja_instalou' : 'boloes.title_convidar_app'))} @click=${() => this._convidar(p)}><m3e-icon name="send"></m3e-icon></m3e-icon-button>
              </span>
            </m3e-list-item>`; })}</m3e-action-list>`}
      </div>`;
  }
}
customElements.define('la-cadastro-geral', LaCadastroGeral);
