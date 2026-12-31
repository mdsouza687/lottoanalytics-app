import { LitElement, html } from 'lit';
import { t } from '../lib/i18n.js';
import { sb } from '../lib/supabase.js';
import { ir } from '../lib/rotas.js';
import { aviso, confirmar } from '../lib/avisos.js';
import { puro } from '../lib/texto.js';
import { carregarListas } from './adicionar-participante.js';
import { iconeCab } from '../lib/cabecalho.js';
import { colunas } from '../lib/colunas.js';

// Minhas listas (renderListasOrganizador + renderEditarLista do app ativo): as listas do organizador com quantas pessoas
// cada uma tem; Nova lista / editar: nome + marcar pessoas do cadastro geral (busca, marcar todos / limpar, cotas
// padrão de cada um); salvar (rpc_lista_salvar, substituir) e excluir (rpc_lista_excluir).
// Rotas: #/organizador/listas (lista), #/organizador/listas/nova, #/organizador/listas/<id>.
const sem = s => puro(String(s || '').replace(/<[^>]+>/g, '')).trim();
const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const qtd = n => sem(n === 1 ? t('listas.uma_pessoa') : t('listas.n_pessoas', { n }));
const msgErro = e => { const m = String((e && e.message) || e || ''); return m === 'BOLAO_ATIVADO' ? t('listas.bolao_ativado') : m; };

class LaMinhasListas extends LitElement {
  static properties = { listaId: { type: String, attribute: 'lista-id' }, _v: { state: true } };
  createRenderRoot() { return this; }
  constructor() { super(); this._v = 0; this.d = null; this.falha = ''; this.busca = ''; this.erro = ''; }
  _att() { this._v++; }
  connectedCallback() { super.connectedCallback(); this._carregar(); }
  updated(m) { if (m.has('listaId') && m.get('listaId') !== undefined) this._carregar(); }

  async _carregar() {
    try { this.d = await carregarListas(); this.falha = ''; } catch (e) { this.falha = msgErro(e); }
    this.ed = null; this.erro = ''; this.busca = '';
    if (this.d && this.listaId) {
      const l = this.listaId === 'nova' ? null : this.d.listas.find(x => x.id === this.listaId);
      if (this.listaId !== 'nova' && !l) { ir('/organizador/listas'); return; }
      const sel = {}; if (l) l.membros.forEach(m => { sel[m.avulso.id] = m.cotas; });
      this.ed = { id: l ? l.id : null, nome: l ? l.nome : '', sel };
    }
    this._att();
  }

  _filtrados() { const q = norm(this.busca); return this.d.avulsos.filter(a => !q || norm(a.nome).includes(q)); }
  _marcar(id, on) { const s = this.ed.sel; if (on) { if (s[id] == null) s[id] = 1; } else delete s[id]; this._att(); }
  _marcarTodos(on) { this._filtrados().forEach(a => this._marcar(a.id, on)); }

  async _salvar() {
    const nome = this.ed.nome.trim(); this.erro = '';
    if (!nome) { this.erro = sem(t('listas.nome_obrigatorio')); this._att(); return; }
    const ids = Object.keys(this.ed.sel);
    if (!ids.length) { this.erro = sem(t('listas.marque_alguem')); this._att(); return; }
    const r = await sb.rpc('rpc_lista_salvar', { p_lista_id: this.ed.id, p_nome: nome, p_itens: ids.map(id => ({ avulso_id: id, cotas: this.ed.sel[id] })), p_modo: 'substituir' });
    if (r.error) { this.erro = sem(t('listas.erro', { msg: msgErro(r.error) })); this._att(); return; }
    aviso(sem(t('listas.salva_ok'))); ir('/organizador/listas');
  }

  async _excluir() {
    const nome = (this.ed.nome || '').trim();
    if (!(await confirmar(sem(t('listas.excluir_confirma', { nome })), sem(t('listas.excluir')), true))) return;
    const r = await sb.rpc('rpc_lista_excluir', { p_lista_id: this.ed.id });
    if (r.error) { this.erro = sem(t('listas.erro', { msg: msgErro(r.error) })); this._att(); return; }
    aviso(sem(t('listas.excluida_ok'))); ir('/organizador/listas');
  }

  _cab(titulo, sub, voltar, acao = '') {
    return html`<header class="cabeca">
      <m3e-icon-button aria-label=${t('geral.voltar')} @click=${() => ir(voltar)}><m3e-icon name="arrow_back"></m3e-icon></m3e-icon-button>
      ${iconeCab('folder')}<div class="cabeca-txt"><h1>${titulo}</h1>${sub ? html`<p class="meta">${sub}</p>` : ''}</div>${acao ? html`<div class="la-cab-acoes so-pc">${acao}</div>` : ''}</header>`;
  }

  _editor() {
    const ed = this.ed, itens = this._filtrados();
    return html`<div class="tela listas">
      ${this._cab(sem(t(ed.id ? 'listas.editar_titulo' : 'listas.nova_titulo')), '', '/organizador/listas')}
      <section class="painel">
        <m3e-form-field variant="outlined"><label slot="label">${sem(t('listas.nome'))}</label>
          <input maxlength="80" placeholder=${sem(t('listas.nome_ph'))} .value=${ed.nome} @input=${e => { ed.nome = e.target.value; }}></m3e-form-field>
      </section>
      <section class="painel">
        <div class="lst-cab"><h2>${sem(t('listas.pessoas'))}</h2><span class="meta">${qtd(Object.keys(ed.sel).length)}</span></div>
        <m3e-form-field variant="outlined"><m3e-icon slot="prefix" name="search"></m3e-icon><label slot="label">${sem(t('listas.buscar'))}</label>
          <input autocomplete="off" .value=${this.busca} @input=${e => { this.busca = e.target.value; this._att(); }}></m3e-form-field>
        <div class="lst-botoes">
          <button type="button" class="la-btn" @click=${() => this._marcarTodos(true)}>${sem(t('listas.marcar_todos'))}</button>
          <button type="button" class="la-btn" @click=${() => this._marcarTodos(false)}>${sem(t('listas.limpar'))}</button>
        </div>
        ${!this.d.avulsos.length ? html`<div class="vazio"><m3e-icon name="info"></m3e-icon><span>${sem(t('listas.sem_cadastro'))}</span></div>` : html`
          <ul class="lst-pessoas em-colunas em-linhas" style=${colunas(itens.length, 3)}>${itens.map(a => { const on = ed.sel[a.id] != null; return html`<li>
            <m3e-checkbox ?checked=${on} @change=${e => this._marcar(a.id, e.target.checked)}></m3e-checkbox>
            <div class="lst-nome"><b>${a.nome}</b><small class="meta">${a.whatsapp || a.email || '—'}</small></div>
            ${on ? html`<label class="lst-cotas">${sem(t('listas.cotas'))}<input type="number" min="1" max="999" .value=${String(ed.sel[a.id])}
              @change=${e => { const n = parseInt(e.target.value, 10); ed.sel[a.id] = n >= 1 ? n : 1; }}></label>` : ''}</li>`; })}</ul>`}
      </section>
      <section class="painel">
        ${this.erro ? html`<div class="erro" role="alert"><span>${this.erro}</span></div>` : ''}
        <button type="button" class="la-btn ouro" @click=${() => this._salvar()}><m3e-icon name="save"></m3e-icon>${sem(t('listas.salvar'))}</button>
        ${ed.id ? html`<button type="button" class="la-btn texto perigo" @click=${() => this._excluir()}><m3e-icon name="delete"></m3e-icon>${sem(t('listas.excluir'))}</button>` : ''}
      </section>
    </div>`;
  }

  render() {
    if (this.falha) return html`<div class="tela">${this._cab(sem(t('listas.titulo')), '', '/organizador')}<div class="erro" role="alert"><span>${this.falha}</span></div></div>`;
    if (!this.d) return html`<div class="centro"><m3e-loading-indicator aria-label=${t('geral.carregando_pontos')}></m3e-loading-indicator></div>`;
    if (this.ed) return this._editor();
    const nova = cls => html`<button type="button" class="la-btn ouro ${cls}" @click=${() => ir('/organizador/listas/nova')}><m3e-icon name="add"></m3e-icon>${sem(t('listas.nova'))}</button>`;
    return html`<div class="tela listas">
      ${this._cab(sem(t('listas.titulo')), sem(t('listas.desc')), '/organizador', nova(''))}
      ${nova('so-cel')}
      ${!this.d.listas.length ? html`<section class="painel"><div class="vazio"><m3e-icon name="info"></m3e-icon><span>${sem(t('listas.nenhuma'))}</span></div></section>` : html`
        <m3e-action-list class="painel em-colunas" style=${colunas(this.d.listas.length, 3)}>${this.d.listas.map(l => html`
          <m3e-list-action @click=${() => ir('/organizador/listas/' + l.id)}>
            <m3e-icon slot="leading" name="folder"></m3e-icon><span class="nm">${l.nome}</span>
            <span slot="supporting-text">${qtd(l.membros.length)}</span>
            <m3e-icon slot="trailing" name="edit"></m3e-icon>
          </m3e-list-action>`)}</m3e-action-list>`}
    </div>`;
  }
}
customElements.define('la-minhas-listas', LaMinhasListas);
