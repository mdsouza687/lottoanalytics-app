import { LitElement, html } from 'lit';
import { t, idiomaAtual } from '../lib/i18n.js';
import { conta, aoMudarConta, carregarConta } from '../lib/conta.js';
import { sb, rpc } from '../lib/supabase.js';
import { EMAIL_SUPORTE } from '../lib/site.js';
import { aviso, confirmar } from '../lib/avisos.js';

// Planos: o plano atual (PRO ativo, pago até uma data, teste gratuito ou sem acesso), a escolha do período (mensal por
// assinatura no cartão; trimestral, semestral e anual por pagamento único) e o histórico de pagamentos. O pagamento
// acontece no Mercado Pago (função mp-pagar); quem libera o acesso é o aviso do Mercado Pago ao servidor (mp-webhook),
// nunca esta tela. Os preços vêm da tabela `planos`, então nada é digitado aqui.
const DIA = 864e5;
const ehWindows = () => /Electron/.test(navigator.userAgent);
const dataLonga = iso => new Date(iso).toLocaleDateString(idiomaAtual(), { day: '2-digit', month: 'long', year: 'numeric' });
const moeda = centavos => (centavos / 100).toLocaleString(idiomaAtual(), { style: 'currency', currency: 'BRL' });
const CLASSE_STATUS = { aprovado: 'ok', pendente: 'alerta', divergente: 'alerta', recusado: 'erro', cancelado: '', reembolsado: '' };
const ESPERA_RETORNO_MS = 3000, TENTATIVAS_RETORNO = 20, PENDENTE_RECENTE_MS = 30 * 60 * 1000;

class LaPlanos extends LitElement {
  static properties = {
    _c: { state: true }, _planos: { state: true }, _dados: { state: true }, _carregando: { state: true },
    _erro: { state: true }, _ocupado: { state: true }, _confirmando: { state: true }, _aguardando: { state: true }
  };
  createRenderRoot() { return this; }

  connectedCallback() {
    super.connectedCallback();
    this._c = conta();
    this._planos = []; this._dados = null; this._carregando = true; this._erro = false;
    this._ocupado = ''; this._confirmando = false; this._aguardando = false;
    this._off = aoMudarConta(c => { this._c = { ...c }; });
    if (!conta().carregado) carregarConta().catch(() => {});
    // Voltando do Mercado Pago (endereço com ?pagamento=retorno): confirma sozinho, sem a pessoa precisar fazer nada.
    const voltou = /[?&]pagamento=retorno\b/.test(location.search);
    if (voltou) history.replaceState(null, '', location.pathname + location.hash);
    this._vis = () => { if (!document.hidden && this._temPendente()) this._acompanhar(); };
    document.addEventListener('visibilitychange', this._vis);
    this._carregar().then(() => { if (voltou || this._temPendente()) this._acompanhar(); });
  }
  disconnectedCallback() {
    super.disconnectedCallback();
    this._off && this._off();
    document.removeEventListener('visibilitychange', this._vis);
  }

  async _carregar() {
    try {
      const [planos, dados] = await Promise.all([
        sb.from('planos').select('codigo,nome,meses,preco_centavos,recorrente').eq('ativo', true).order('ordem').then(r => { if (r.error) throw r.error; return r.data || []; }),
        rpc('rpc_meu_pagamento')
      ]);
      this._planos = planos; this._dados = dados; this._erro = false;
    } catch (e) { this._erro = true; }
    this._carregando = false;
  }

  _pagamentos() { return (this._dados && this._dados.pagamentos) || []; }
  _assinatura() { return (this._dados && this._dados.assinatura) || null; }
  // Pagamento que ainda não terminou (aguardando o Mercado Pago), criado há pouco: a tela volta a conferir quando a pessoa retorna.
  _temPendente() {
    const recente = x => x && x.status === 'pendente' && Date.now() - new Date(x.created_at).getTime() < PENDENTE_RECENTE_MS;
    return recente(this._pagamentos()[0]) || recente(this._assinatura());
  }
  // Plano pago que ainda vale hoje (o último pagamento aprovado e liberado com data futura).
  _pagoAte() {
    const p = this._pagamentos().filter(x => x.status === 'aprovado' && x.liberado && x.acesso_ate && new Date(x.acesso_ate) > new Date())
      .sort((a, b) => new Date(b.acesso_ate) - new Date(a.acesso_ate))[0];
    return p ? p.acesso_ate : null;
  }

  async _acompanhar() {
    if (this._confirmando) return;
    this._confirmando = true;
    try {
      for (let i = 0; i < TENTATIVAS_RETORNO && this.isConnected; i++) {
        await this._carregar();
        if (!this._temPendente()) break;
        await new Promise(r => setTimeout(r, ESPERA_RETORNO_MS));
      }
      const ultimo = this._pagamentos()[0];
      if (ultimo && ultimo.status === 'aprovado' && Date.now() - new Date(ultimo.created_at).getTime() < PENDENTE_RECENTE_MS) {
        this._aguardando = false;
        aviso(t('v7.planos.pago_ok'));
        carregarConta().catch(() => {});
      }
    } finally { this._confirmando = false; }
  }

  async _funcao(corpo) {
    const { data: { session } } = await sb.auth.getSession();
    if (!session) { const e = new Error('sessao'); e.codigo = 'nao_autenticado'; throw e; }
    const r = await fetch(import.meta.env.VITE_SUPABASE_URL + '/functions/v1/mp-pagar', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + session.access_token, apikey: import.meta.env.VITE_SUPABASE_KEY },
      body: JSON.stringify(corpo)
    });
    const out = await r.json().catch(() => ({}));
    if (!r.ok) { const e = new Error(out.erro || String(r.status)); e.codigo = out.erro || ''; throw e; }
    return out;
  }
  _msgErro(e) {
    const m = { pais_nao_atendido: 'err_pais', ja_assina: 'err_ja_assina', mercadopago: 'err_mp', sem_email: 'err_email', nao_autenticado: 'err_sessao' };
    return t('v7.planos.' + (m[e && e.codigo] || 'err_generico'));
  }

  async _pagar(p) {
    if (this._ocupado) return;
    this._ocupado = p.codigo;
    // A aba é aberta já no toque (navegadores bloqueiam janela aberta depois de uma consulta ao servidor); no app do
    // Windows o endereço vai direto para o navegador do computador.
    const aba = ehWindows() ? null : window.open('', '_blank');
    try {
      const out = await this._funcao({ acao: 'criar', plano: p.codigo });
      if (!out || !out.url) throw new Error('sem_url');
      if (aba && !aba.closed) aba.location.href = out.url; else window.open(out.url, '_blank', 'noopener');
      this._aguardando = true;
    } catch (e) {
      try { if (aba && !aba.closed) aba.close(); } catch (x) { /* ok */ }
      aviso(this._msgErro(e));
    } finally { this._ocupado = ''; }
  }

  async _cancelar() {
    if (this._ocupado) return;
    if (!(await confirmar(t('v7.planos.cancelar_confirma'), t('v7.planos.cancelar_rotulo'), true))) return;
    this._ocupado = 'cancelar';
    try {
      await this._funcao({ acao: 'cancelar_assinatura' });
      aviso(t('v7.planos.cancelada_ok'));
      await this._carregar();
    } catch (e) { aviso(this._msgErro(e)); }
    finally { this._ocupado = ''; }
  }

  _meuPlano(c) {
    if (!c || !c.carregado || this._carregando) return html`<div class="la-esqueleto" style="height:64px"></div>`;
    const p = c.pro, pago = this._pagoAte(), a = this._assinatura();
    let topo;
    if (p && p.tipo === 'ativo') topo = html`
      <span class="la-selo ok"><m3e-icon name="verified" aria-hidden="true"></m3e-icon>PRO</span>
      <p class="pl-texto">${t('v7.planos.pro_ativo')}</p>`;
    else if (pago) topo = html`
      <span class="la-selo ok"><m3e-icon name="verified" aria-hidden="true"></m3e-icon>PRO</span>
      <p class="pl-texto">${t('v7.planos.pago_ate', { data: dataLonga(pago) })}</p>`;
    else if (p && p.tipo === 'teste') {
      const dias = Math.max(0, Math.ceil((new Date(p.ate).getTime() - Date.now()) / DIA));
      topo = html`
        <span class="la-selo alerta"><m3e-icon name="hourglass_top" aria-hidden="true"></m3e-icon>${t('v7.planos.teste_gratis')}</span>
        <p class="pl-destaque"><b>${dias}</b> ${t(dias === 1 ? 'v7.planos.dia_restante' : 'v7.planos.dias_restantes')}</p>
        <p class="pl-texto">${t('v7.planos.teste_ate', { data: dataLonga(p.ate) })}</p>`;
    } else topo = html`
      <span class="la-selo"><m3e-icon name="lock" aria-hidden="true"></m3e-icon>${t('v7.planos.sem_pro')}</span>
      <p class="pl-texto">${t('v7.planos.sem_pro_txt')}</p>`;
    return html`<div class="pl-plano">${topo}${this._assinaturaInfo(a, pago)}</div>`;
  }

  _assinaturaInfo(a, pago) {
    if (!a) return '';
    if (a.status === 'ativa') return html`
      <p class="pl-texto"><m3e-icon name="sync" aria-hidden="true"></m3e-icon> ${a.proxima_cobranca ? t('v7.planos.renova_data', { data: dataLonga(a.proxima_cobranca) }) : t('v7.planos.renova')}</p>
      <button type="button" class="la-btn" ?disabled=${!!this._ocupado} @click=${() => this._cancelar()}><m3e-icon name="close" aria-hidden="true"></m3e-icon>${t('v7.planos.cancelar')}</button>`;
    if (a.status === 'cancelada' && pago) return html`<p class="pl-texto">${t('v7.planos.cancelada_txt', { data: dataLonga(pago) })}</p>`;
    if (a.status === 'pendente' && this._temPendente()) return html`<span class="la-selo alerta"><m3e-icon name="hourglass_top" aria-hidden="true"></m3e-icon>${t('v7.planos.assinatura_pendente')}</span>`;
    return '';
  }

  _opcao(p, base) {
    const desconto = base && p.meses > 1 ? Math.round((1 - p.preco_centavos / (p.meses * base.preco_centavos)) * 100) : 0;
    const assAtiva = p.recorrente && (this._assinatura() || {}).status === 'ativa';
    const ocupado = this._ocupado === p.codigo;
    return html`
      <article class="pl-opcao${desconto >= 20 ? ' destaque' : ''}">
        <header class="pl-opcao-cab">
          <h3>${t('v7.planos.per_' + p.meses)}</h3>
          ${desconto > 0 ? html`<span class="la-selo ouro">${t('v7.planos.desconto', { n: desconto })}</span>` : ''}
        </header>
        <p class="pl-preco"><b>${moeda(p.preco_centavos)}</b></p>
        <p class="pl-equiv">${p.meses > 1 ? t('v7.planos.por_mes', { valor: moeda(Math.round(p.preco_centavos / p.meses)) }) : html`&nbsp;`}</p>
        <p class="pl-nota">${t(p.recorrente ? 'v7.planos.nota_rec' : 'v7.planos.nota_unico')}</p>
        <button type="button" class="la-btn ouro" ?disabled=${!!this._ocupado || assAtiva} @click=${() => this._pagar(p)}>
          <m3e-icon name=${p.recorrente ? 'sync' : 'payments'} aria-hidden="true"></m3e-icon>${assAtiva ? t('v7.planos.assinatura_ativa') : ocupado ? t('v7.planos.abrindo') : t(p.recorrente ? 'v7.planos.assinar' : 'v7.planos.pagar')}
        </button>
      </article>`;
  }

  _escolha() {
    if (this._carregando) return html`<div class="la-esqueleto" style="height:160px"></div>`;
    if (this._erro || !this._planos.length) return html`<p class="pl-texto">${t('v7.planos.err_carregar')}</p>`;
    if (this._dados && this._dados.pais_atendido === false) return html`
      <div class="pl-plano">
        <span class="la-selo alerta"><m3e-icon name="public" aria-hidden="true"></m3e-icon>${t('v7.planos.pais_titulo')}</span>
        <p class="pl-texto">${t('v7.planos.pais_txt')}</p>
        <a class="la-btn" href=${'mailto:' + EMAIL_SUPORTE}><m3e-icon name="mail" aria-hidden="true"></m3e-icon>${t('v7.planos.falar_suporte')}</a>
      </div>`;
    const base = this._planos.find(p => p.meses === 1);
    return html`
      <p class="pl-texto">${t('v7.planos.escolher_sub')}</p>
      <div class="pl-grade">${this._planos.map(p => this._opcao(p, base))}</div>
      ${this._aguardando ? html`<p class="pl-aviso"><m3e-icon name="info" aria-hidden="true"></m3e-icon>${t('v7.planos.aguardando_pagamento')}</p>` : ''}`;
  }

  _historico() {
    const itens = this._pagamentos();
    if (this._carregando) return '';
    const nome = cod => { const p = this._planos.find(x => x.codigo === cod); return p ? t('v7.planos.per_' + p.meses) : cod; };
    return html`
      <section class="la-cartao">
        <div class="la-secao-cab"><h2>${t('v7.planos.hist')}</h2></div>
        ${itens.length ? html`
          <ul class="pl-hist">${itens.map(x => html`
            <li>
              <span class="pl-hist-data">${new Date(x.created_at).toLocaleDateString(idiomaAtual(), { day: '2-digit', month: '2-digit', year: 'numeric' })}</span>
              <span class="pl-hist-nome">PRO ${nome(x.plano)}</span>
              <span class="pl-hist-valor">${moeda(x.valor_centavos)}</span>
              <span class="la-selo ${CLASSE_STATUS[x.status] || ''}">${t('v7.planos.st_' + x.status)}</span>
            </li>`)}</ul>`
          : html`<p class="pl-texto">${t('v7.planos.hist_vazio')}</p>`}
      </section>`;
  }

  render() {
    const c = this._c;
    return html`
      <div class="pl">
        <header class="la-cab"><div><h1>${t('v7.planos.titulo')}</h1><p>${t('v7.planos.sub')}</p></div></header>
        ${this._confirmando ? html`<p class="pl-aviso"><m3e-icon name="hourglass_top" aria-hidden="true"></m3e-icon>${t('v7.planos.confirmando')}</p>` : ''}
        <div class="pl-colunas">
          <section class="la-cartao">
            <div class="la-secao-cab"><h2>${t('v7.planos.meu_plano')}</h2></div>
            ${this._meuPlano(c)}
          </section>
          <section class="la-cartao">
            <div class="la-secao-cab"><h2>${t('v7.planos.seguro_titulo')}</h2></div>
            <p class="pl-texto">${t('v7.planos.seguro_txt')}</p>
            <p class="pl-texto">${t('v7.planos.duvidas_txt')}</p>
            <div><a class="la-btn" href=${'mailto:' + EMAIL_SUPORTE}><m3e-icon name="mail" aria-hidden="true"></m3e-icon>${t('v7.planos.falar_suporte')}</a></div>
          </section>
        </div>
        <section class="la-cartao">
          <div class="la-secao-cab"><h2>${t('v7.planos.escolher')}</h2></div>
          ${this._escolha()}
        </section>
        ${this._historico()}
      </div>`;
  }
}
customElements.define('la-planos', LaPlanos);
