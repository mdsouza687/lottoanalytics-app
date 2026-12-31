import { LitElement, html } from 'lit';
import { t, traduzirValor, decimal } from '../lib/i18n.js';
import { sb } from '../lib/supabase.js';
import { ir } from '../lib/rotas.js';
import { aviso, confirmar } from '../lib/avisos.js';
import { puro } from '../lib/texto.js';
import { regras, R } from '../lib/jogos.js';
import { parseMoedaBRL } from './criar-bolao.js';
import { bolaoEncerrou } from '../lib/datas.js';
import { opcoesBoloes, separar } from '../componentes/abas-boloes.js';
import { iconeCab } from '../lib/cabecalho.js';
import { colunas } from '../lib/colunas.js';

// Transferir saldo para outro bolão (renderTransferirSaldoBolao do app ativo): destino = bolões do organizador ainda não
// ativados; o servidor simula (rpc_simular_transferencia_saldo: divisão proporcional às cotas, quanto cada um recebe e
// paga no destino, com quantas cotas fica, bloqueios e o máximo transferível) e só então libera o botão; quem transfere
// é rpc_transferir_saldo_bolao. Mexer no destino ou no valor exige simular de novo.
const sem = s => puro(String(s || '').replace(/<[^>]+>/g, '')).trim();

class LaTransferirSaldo extends LitElement {
  static properties = { bolaoId: { type: String, attribute: 'bolao-id' }, _v: { state: true } };
  createRenderRoot() { return this; }
  constructor() { super(); this._v = 0; this.pronto = false; this.lista = []; this.saldo = 0; this.nome = ''; this.destino = ''; this.valor = ''; this.sim = null; this.erro = ''; this.ocupado = false; }
  _att() { this._v++; }
  connectedCallback() { super.connectedCallback(); this._carregar(); }

  async _carregar() {
    const L = await regras(), id = this.bolaoId;
    try {
      const { data: { user } } = await sb.auth.getUser();
      const rb = await sb.from('boloes').select('id,nome,ativado_em,semana_fim').eq('user_id', user && user.id).is('deleted_at', null).order('nome');
      const todos = (rb && rb.data) || [];
      const { ativos, inativos } = separar(todos.filter(b => b.id !== id && !b.ativado_em).map(b => ({ ...b, encerrado: bolaoEncerrou(b.semana_fim) })));
      this.lista = [...ativos, ...inativos];
      this.nome = (todos.find(b => b.id === id) || {}).nome || '';
      const vivo = await L._buscarDadosBolaoAoVivo(id), rr = await sb.from('boloes').select('arrecadacao_total').eq('id', id).maybeSingle();
      const custo = ((vivo && vivo.rodadas) || []).reduce((a, r) => a + Number(r.custo || 0), 0);
      this.saldo = Number((rr && rr.data && rr.data.arrecadacao_total) || 0) - custo;
    } catch (e) {}
    if (!this.destino && this.lista.length) this.destino = this.lista[0].id;
    this.pronto = true; this._att();
  }

  _limpar() { this.sim = null; this.erro = ''; this._att(); }

  async _simular() {
    const valor = parseMoedaBRL(this.valor);
    if (!this.destino) { aviso(sem(t('boloes.ts_sem_destino'))); return; }
    if (!valor || isNaN(valor) || valor <= 0) { aviso(sem(t('boloes.informe_valor_valido'))); return; }
    this.ocupado = true; this.sim = null; this.erro = ''; this._att();
    try {
      const { data, error } = await sb.rpc('rpc_simular_transferencia_saldo', { p_origem: this.bolaoId, p_destino: this.destino, p_valor: valor });
      if (error) throw error;
      this.sim = data;
    } catch (e) { this.erro = e.message; }
    this.ocupado = false; this._att();
  }

  async _transferir() {
    if (!this.sim || !this.sim.ok) return;
    const valor = parseMoedaBRL(this.valor), nomeDest = (this.lista.find(b => b.id === this.destino) || {}).nome || '';
    const v = traduzirValor(valor.toFixed(2).replace('.', ','));
    if (!(await confirmar(sem(t('boloes.ts_confirmar', { valor: v, destino: nomeDest })), sem(t('boloes.ts_transferir'))))) return;
    this.ocupado = true; this._att();
    try {
      const { error } = await sb.rpc('rpc_transferir_saldo_bolao', { p_origem: this.bolaoId, p_destino: this.destino, p_valor: valor });
      if (error) throw error;
      aviso('✓ ' + sem(t('boloes.ts_ok', { valor: v, destino: nomeDest })));
      this.valor = ''; this.sim = null; this.pronto = false; this._att();
      await this._carregar();
    } catch (e) { this.erro = e.message; }
    this.ocupado = false; this._att();
  }

  render() {
    if (!this.pronto) return html`<div class="centro"><m3e-loading-indicator aria-label=${t('geral.carregando_pontos')}></m3e-loading-indicator></div>`;
    const m = R()._bMoney, s = this.sim;
    return html`
      <div class="tela transferir">
        <header class="cabeca">
          <m3e-icon-button aria-label=${t('geral.voltar')} @click=${() => (history.length > 1 ? history.back() : ir('/organizador/bolao/' + this.bolaoId))}><m3e-icon name="arrow_back"></m3e-icon></m3e-icon-button>
          ${iconeCab('sync_alt')}<div class="cabeca-txt"><h1>${sem(t('boloes.ts_botao'))}</h1>${this.nome ? html`<p class="meta">${this.nome}</p>` : ''}</div>
        </header>
        <section class="painel">
          <p class="meta">${sem(t('boloes.ts_regra'))}</p>
          <dl class="linhas"><dt>${sem(t('boloes.ts_saldo_origem'))}</dt><dd>${m(this.saldo)}</dd></dl>
          <m3e-form-field variant="outlined"><label slot="label">${sem(t('boloes.ts_destino'))}</label>
            <select .value=${this.destino} @change=${e => { this.destino = e.target.value; this._limpar(); }}>
              ${this.lista.length ? opcoesBoloes(this.lista, this.destino) : html`<option value="">${sem(t('boloes.ts_sem_destino'))}</option>`}</select></m3e-form-field>
          <m3e-form-field variant="outlined"><label slot="label">${sem(t('boloes.ts_valor'))}</label><span slot="prefix">R$</span>
            <input type="text" inputmode="decimal" placeholder=${decimal(0, 2)} .value=${this.valor} @input=${e => { this.valor = e.target.value; this._limpar(); }}></m3e-form-field>
          <button type="button" class="la-btn" ?disabled=${this.ocupado} @click=${() => this._simular()}><m3e-icon name="calculate"></m3e-icon>${sem(t('boloes.ts_simular'))}</button>
          ${s ? html`<ul class="ts-divisao em-colunas em-linhas" style=${colunas((s.divisao || []).length, 3)}>${(s.divisao || []).map(d => html`<li>
            <span>${d.nome} · ${d.cotas} ${sem(t('boloes.ts_col_cotas'))} (${decimal(d.percentual, 2)}%)</span>
            <span class="ts-valores">${sem(t('boloes.ts_recebe'))} <b class="ok">${m(d.valor)}</b><br>${sem(t('boloes.ts_paga'))} <b class=${d.a_pagar_destino > 0 ? 'warn' : 'fraco'}>${d.a_pagar_destino == null ? '—' : m(d.a_pagar_destino)}</b>
              ${d.cotas_destino_depois != null ? html`<br><small class="meta">${sem(t(d.ja_pago_destino ? 'boloes.ts_fica_com_pago' : 'boloes.ts_fica_com', { n: d.cotas_destino_depois }))}</small>` : ''}</span></li>`)}</ul>
            ${(s.erros || []).length ? html`<div class="erro" role="alert"><span>${s.erros.map(e => html`• ${e}<br>`)}
              ${s.max_transferivel > 0 ? html`<b>${sem(t('boloes.ts_max', { valor: m(s.max_transferivel) }))}</b>` : ''}</span></div>` : ''}` : ''}
          ${this.erro ? html`<div class="erro" role="alert"><span>${this.erro}</span></div>` : ''}
          <button type="button" class="la-btn ouro" ?disabled=${this.ocupado || !(s && s.ok)} @click=${() => this._transferir()}><m3e-icon name="check_circle"></m3e-icon>${sem(t('boloes.ts_transferir'))}</button>
        </section>
      </div>`;
  }
}
customElements.define('la-transferir-saldo', LaTransferirSaldo);
