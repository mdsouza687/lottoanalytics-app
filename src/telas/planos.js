import { LitElement, html, render, nothing } from 'lit';
import { t, idiomaAtual, moeda as moedaTela } from '../lib/i18n.js';
import { conta, aoMudarConta, carregarConta } from '../lib/conta.js';
import { sb, rpc } from '../lib/supabase.js';
import { EMAIL_SUPORTE } from '../lib/site.js';
import { aviso } from '../lib/avisos.js';
import { ir } from '../lib/rotas.js';
import { iconeCab } from '../lib/cabecalho.js';

// Planos (desenho do Figma "Planos"/"Pagamento"): o plano atual (PRO ativo, pago até uma data, teste gratuito, teste
// encerrado ou país não atendido), a escolha do período (mensal por assinatura no cartão; trimestral, semestral e anual
// por pagamento único), o diálogo de confirmação, o painel de status do pagamento (aguardando, PIX, aprovado, recusado)
// e o histórico. O pagamento acontece no Mercado Pago (função mp-pagar); quem libera o acesso é o aviso do Mercado Pago
// ao servidor (mp-webhook), nunca esta tela. Os preços vêm da tabela `planos`, então nada é digitado aqui.
const DIA = 864e5;
const ehWindows = () => /Electron/.test(navigator.userAgent);
const dataLonga = iso => new Date(iso).toLocaleDateString(idiomaAtual(), { day: '2-digit', month: 'long', year: 'numeric' });
const dataCurta = d => new Date(d).toLocaleDateString(idiomaAtual(), { day: '2-digit', month: '2-digit', year: 'numeric' });
const moeda = centavos => moedaTela(centavos / 100);
const CLASSE_STATUS = { aprovado: 'ok', pendente: 'alerta', divergente: 'alerta', recusado: 'erro', cancelado: '', reembolsado: '' };
const ESPERA_RETORNO_MS = 3000, TENTATIVAS_RETORNO = 20, PENDENTE_RECENTE_MS = 30 * 60 * 1000;
// O pedido de pagamento (PIX ou checkout) vale 15 minutos; passado o prazo sem pagar, ele some da tela (o banco também o esconde e o cancela no Mercado Pago).
const PEDIDO_VALE_MS = 15 * 60 * 1000;
const ITENS_PRO = [1, 2, 3, 4, 5];

class LaPlanos extends LitElement {
  static properties = {
    _c: { state: true }, _planos: { state: true }, _dados: { state: true }, _carregando: { state: true },
    _erro: { state: true }, _ocupado: { state: true }, _confirmando: { state: true }, _aguardando: { state: true },
    _painelAberto: { state: true }, _planoEscolhido: { state: true }, _cancelando: { state: true }
  };
  createRenderRoot() { return this; }

  connectedCallback() {
    super.connectedCallback();
    this._c = conta();
    this._planos = []; this._dados = null; this._carregando = true; this._erro = false;
    this._ocupado = ''; this._confirmando = false; this._aguardando = false;
    this._painelAberto = false; this._planoEscolhido = null; this._cancelando = false; this._ultimaUrl = '';
    this._off = aoMudarConta(c => { this._c = { ...c }; });
    if (!conta().carregado) carregarConta().catch(() => {});
    // Voltando do Mercado Pago (endereço com ?pagamento=retorno): confirma sozinho, sem a pessoa precisar fazer nada.
    const voltou = /[?&]pagamento=retorno\b/.test(location.search);
    if (voltou) { history.replaceState(null, '', location.pathname + location.hash); this._painelAberto = true; }
    this._vis = () => { if (!document.hidden && this._temPendente()) this._acompanhar(); };
    document.addEventListener('visibilitychange', this._vis);
    // Quando o prazo de 15 minutos do pedido acaba com a tela aberta, o pedido some sozinho (sem esperar a pessoa recarregar).
    this._relogio = setInterval(() => { if (this._painelAberto || this._pagamentos().some(x => x.status === 'pendente') || (this._assinatura() || {}).status === 'pendente') this.requestUpdate(); }, 15000);
    this._tecla = e => { if (e.key === 'Escape') this._fecharDialogo(); };
    this._carregar().then(() => {
      if (voltou || this._temPendente()) { this._painelAberto = true; this._acompanhar(); }
    });
  }
  disconnectedCallback() {
    super.disconnectedCallback();
    this._off && this._off();
    document.removeEventListener('visibilitychange', this._vis);
    clearInterval(this._relogio);
    this._desmontarDialogo();
  }

  async _carregar() {
    try {
      const [planos, dados] = await Promise.all([
        sb.from('planos').select('codigo,nome,meses,preco_centavos,preco_normal_centavos,recorrente').eq('ativo', true).order('ordem').then(r => { if (r.error) throw r.error; return r.data || []; }),
        rpc('rpc_meu_pagamento')
      ]);
      this._planos = planos; this._dados = dados; this._erro = false;
    } catch (e) { this._erro = true; }
    this._carregando = false;
  }

  _pagamentos() { return (this._dados && this._dados.pagamentos) || []; }
  _assinatura() { return (this._dados && this._dados.assinatura) || null; }
  _plano(cod) { return this._planos.find(x => x.codigo === cod) || null; }
  // Pagamento que ainda não terminou (aguardando o Mercado Pago), criado há pouco: a tela volta a conferir quando a pessoa retorna.
  _temPendente() {
    const recente = x => x && x.status === 'pendente' && Date.now() - new Date(x.created_at).getTime() < PEDIDO_VALE_MS;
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
      this._ultimaUrl = out.url;
      if (aba && !aba.closed) aba.location.href = out.url; else window.open(out.url, '_blank', 'noopener');
      this._aguardando = true; this._painelAberto = true;
      this._carregar().then(() => { if (this._temPendente()) this._acompanhar(); });
    } catch (e) {
      try { if (aba && !aba.closed) aba.close(); } catch (x) { /* ok */ }
      aviso(this._msgErro(e));
    } finally { this._ocupado = ''; }
  }

  async _cancelarAssinatura() {
    if (this._ocupado) return;
    this._ocupado = 'cancelar';
    try {
      await this._funcao({ acao: 'cancelar_assinatura' });
      aviso(t('v7.planos.cancelada_ok'));
      await this._carregar();
    } catch (e) { aviso(this._msgErro(e)); }
    finally { this._ocupado = ''; }
  }

  // ---------- Meu plano ----------
  _meuPlano(c) {
    if (!c || !c.carregado || this._carregando) return null;
    const p = c.pro, pago = this._pagoAte(), a = this._assinatura();
    if (this._dados && this._dados.pais_atendido === false) return {
      selo: html`<span class="la-selo"><m3e-icon name="public" aria-hidden="true"></m3e-icon>${t('v7.planos.participante')}</span>`,
      texto: t('v7.planos.pais_txt2'),
      acao: html`<a class="la-btn" href=${'mailto:' + EMAIL_SUPORTE}><m3e-icon name="mail" aria-hidden="true"></m3e-icon>${t('v7.planos.falar_suporte')}</a>`
    };
    if (a && a.status === 'ativa') return {
      selo: html`<span class="la-selo ok"><m3e-icon name="verified" aria-hidden="true"></m3e-icon>${t('v7.planos.pro_selo')}</span>`,
      texto: a.proxima_cobranca && pago ? t('v7.planos.ativo_assin', { renova: dataLonga(a.proxima_cobranca), ate: dataCurta(pago) })
        : a.proxima_cobranca ? t('v7.planos.renova_data', { data: dataLonga(a.proxima_cobranca) }) : t('v7.planos.renova'),
      acao: html`<button type="button" class="la-btn" ?disabled=${!!this._ocupado} @click=${() => { this._cancelando = true; }}><m3e-icon name="close" aria-hidden="true"></m3e-icon>${t('v7.planos.cancelar')}</button>`
    };
    if (pago) return {
      selo: html`<span class="la-selo ok"><m3e-icon name="verified" aria-hidden="true"></m3e-icon>${t('v7.planos.pro_selo')}</span>`,
      texto: a && a.status === 'cancelada' ? t('v7.planos.cancelada_txt', { data: dataLonga(pago) }) : t('v7.planos.pago_ate', { data: dataLonga(pago) })
    };
    if (p && p.tipo === 'ativo') return {
      selo: html`<span class="la-selo ok"><m3e-icon name="verified" aria-hidden="true"></m3e-icon>${t('v7.planos.pro_selo')}</span>`,
      texto: t('v7.planos.pro_ativo')
    };
    if (p && p.tipo === 'teste') {
      const dias = Math.max(0, Math.ceil((new Date(p.ate).getTime() - Date.now()) / DIA));
      return {
        selo: html`<span class="la-selo alerta"><m3e-icon name="hourglass_top" aria-hidden="true"></m3e-icon>${t(dias === 1 ? 'v7.planos.teste_n_1' : 'v7.planos.teste_n_n', { n: dias })}</span>`,
        texto: t('v7.planos.teste_txt', { data: dataLonga(p.ate) })
      };
    }
    return {
      selo: html`<span class="la-selo"><m3e-icon name="lock" aria-hidden="true"></m3e-icon>${t('v7.planos.sem_pro')}</span>`,
      texto: a && a.status === 'pendente' && this._temPendente() ? t('v7.planos.assinatura_pendente') : t('v7.planos.sem_pro_txt')
    };
  }

  _cartaoMeuPlano(c) {
    const m = this._meuPlano(c);
    if (!m) return html`<section class="la-cartao"><div class="la-esqueleto" style="height:64px"></div></section>`;
    return html`
      <section class="la-cartao pl-meu">
        <div class="pl-meu-cab"><h2>${t('v7.planos.meu_plano')}</h2>${m.selo}</div>
        <p class="pl-texto">${m.texto}</p>
        ${m.acao ? html`<div>${m.acao}</div>` : ''}
      </section>`;
  }

  // ---------- Escolha do período ----------
  // Desconto do plano em relação a pagar o mensal todo mês (o selo vale para o preço cobrado agora, com ou sem promoção).
  _desconto(p, base) { return base && p.meses > 1 ? Math.round((1 - p.preco_centavos / (p.meses * base.preco_centavos)) * 100) : 0; }
  // Promoção de lançamento ligada = algum plano está sendo cobrado abaixo do preço normal (liga e desliga no banco, sem nova versão).
  _preLista(p) { return p.preco_normal_centavos && p.preco_normal_centavos > p.preco_centavos ? p.preco_normal_centavos : 0; }

  _opcao(p, base, promo, maior) {
    const desconto = this._desconto(p, base), lista = this._preLista(p);
    const assAtiva = p.recorrente && (this._assinatura() || {}).status === 'ativa';
    const melhor = desconto > 0 && desconto === maior;
    return html`
      <article class="pl-opcao${melhor ? ' destaque' : ''}">
        <header class="pl-opcao-cab">
          <h3>${t('v7.planos.per_' + p.meses)}</h3>
          ${desconto > 0 ? html`<span class="la-selo ouro">${melhor ? t('v7.planos.melhor_preco', { n: desconto }) : t('v7.planos.desconto', { n: desconto })}</span>` : ''}
        </header>
        <p class="pl-preco${promo ? ' promo' : ''}">${lista ? html`<s class="pl-de">${moeda(lista)}</s>` : promo ? html`<s class="pl-de oculto" aria-hidden="true">${moeda(0)}</s>` : ''}<b>${moeda(p.preco_centavos)}</b></p>
        <p class="pl-equiv">${p.recorrente ? t('v7.planos.cobrado_mes') : p.meses > 1 ? t('v7.planos.por_mes', { valor: moeda(Math.round(p.preco_centavos / p.meses)) }) : html`&nbsp;`}</p>
        <p class="pl-nota">${p.recorrente ? t('v7.planos.nota_rec') : t('v7.planos.nota_unico_n', { n: p.meses })}</p>
        <button type="button" class="la-btn ${assAtiva ? '' : 'escuro'}" ?disabled=${!!this._ocupado || assAtiva} @click=${() => { this._planoEscolhido = p; }}>
          <m3e-icon name=${assAtiva ? 'check_circle' : p.recorrente ? 'sync' : 'payments'} aria-hidden="true"></m3e-icon>${assAtiva ? t('v7.planos.assinatura_ativa') : t(p.recorrente ? 'v7.planos.assinar' : 'v7.planos.pagar')}
        </button>
      </article>`;
  }

  _escolha() {
    if (this._carregando) return html`<section class="pl-sec"><div class="la-esqueleto" style="height:200px"></div></section>`;
    if (this._erro || !this._planos.length) return html`<section class="pl-sec"><p class="pl-texto">${t('v7.planos.err_carregar')}</p></section>`;
    if (this._dados && this._dados.pais_atendido === false) return '';
    const base = this._planos.find(p => p.meses === 1);
    const promo = this._planos.some(p => this._preLista(p) > 0);
    const maior = Math.max(0, ...this._planos.map(p => this._desconto(p, base)));
    return html`
      <section class="pl-sec">
        <header class="pl-sec-cab"><h2>${t('v7.planos.escolher')}</h2><p>${t('v7.planos.escolher_sub')}</p></header>
        ${promo ? html`
          <div class="pl-promo">
            <span class="pl-promo-ico"><m3e-icon name="local_fire_department" aria-hidden="true"></m3e-icon></span>
            <div class="pl-promo-txt"><b>${t('v7.planos.promo_titulo')}</b><span>${t('v7.planos.promo_txt', { valor: moeda(base ? base.preco_centavos : 0) })}</span></div>
            <span class="la-selo urgente">${t('v7.planos.promo_selo')}</span>
          </div>` : ''}
        <div class="pl-grade">${this._planos.map(p => this._opcao(p, base, promo, maior))}</div>
      </section>`;
  }

  // ---------- Histórico, o que libera, pagamento seguro ----------
  _metodo(x) { return /pix/i.test(x.metodo || '') ? t('v7.planos.met_pix') : x.metodo ? t('v7.planos.met_cartao') : ''; }
  _nomePlano(cod) {
    const p = this._plano(cod);
    return p ? t('v7.planos.pro_per', { periodo: t('v7.planos.per_' + p.meses).toLocaleLowerCase(idiomaAtual()) }) : cod;
  }

  _historico() {
    const itens = this._pagamentos();
    if (this._carregando || !itens.length) return '';
    return html`
      <section class="la-cartao" id="pl-hist">
        <div class="la-secao-cab"><h2>${t('v7.planos.hist')}</h2></div>
        <ul class="pl-hist">${itens.map(x => html`
          <li>
            <span class="pl-hist-nome"><b>${this._nomePlano(x.plano)}</b><small>${dataCurta(x.created_at)}${this._metodo(x) ? ' · ' + this._metodo(x) : ''}</small></span>
            <span class="pl-hist-valor">${moeda(x.valor_centavos)}</span>
            <span class="la-selo ${CLASSE_STATUS[x.status] || ''}">${t('v7.planos.st_' + x.status)}</span>
          </li>`)}</ul>
      </section>`;
  }

  _rodape() {
    return html`
      <div class="pl-colunas">
        <section class="la-cartao">
          <div class="la-secao-cab"><h2>${t('v7.planos.libera_titulo')}</h2></div>
          <ul class="pl-libera">${ITENS_PRO.map(i => html`<li><m3e-icon name="check_circle" aria-hidden="true"></m3e-icon>${t('v7.planos.libera_' + i)}</li>`)}</ul>
        </section>
        <section class="la-cartao">
          <div class="la-secao-cab"><h2>${t('v7.planos.seguro_titulo')}</h2></div>
          <p class="pl-texto">${t('v7.planos.seguro_txt2')}</p>
          <p class="pl-texto">${t('v7.planos.duvidas_txt')}</p>
          <div><a class="la-btn" href=${'mailto:' + EMAIL_SUPORTE}><m3e-icon name="mail" aria-hidden="true"></m3e-icon>${t('v7.planos.falar_suporte')}</a></div>
        </section>
      </div>`;
  }

  // ---------- Painel de status do pagamento ----------
  _estadoPainel() {
    const recente = x => x && Date.now() - new Date(x.created_at).getTime() < (x.status === 'pendente' ? PEDIDO_VALE_MS : PENDENTE_RECENTE_MS);
    const cand = [this._pagamentos()[0], this._assinatura()].filter(recente).sort((x, y) => new Date(y.created_at) - new Date(x.created_at))[0];
    if (!cand) return this._aguardando ? { tipo: 'aguardando', pag: null } : null;
    const pix = /pix/i.test(cand.metodo || '');
    if (cand.status === 'aprovado' || cand.status === 'ativa') return { tipo: 'aprovado', pag: cand };
    if (cand.status === 'recusado') return { tipo: 'recusado', pag: cand };
    if (cand.status === 'pendente') return { tipo: pix ? 'pix' : 'aguardando', pag: cand };
    return null;
  }

  _passo(icone, titulo, sub, estado) {
    const selo = { feito: ['ok', 'p_feito'], andamento: ['alerta', 'p_andamento'], pendente: ['', 'p_pendente'], recusado: ['erro', 'p_recusado_s'] }[estado];
    return html`
      <li class="pl-passo">
        <span class="pl-passo-ico ${selo[0]}"><m3e-icon name=${icone} aria-hidden="true"></m3e-icon></span>
        <span class="pl-passo-txt"><b>${titulo}</b><small>${sub}</small></span>
        <span class="la-selo ${selo[0]}">${t('v7.planos.' + selo[1])}</span>
      </li>`;
  }

  _resumo(est) {
    const pag = est.pag, pl = pag ? this._plano(pag.plano) : null;
    if (!pag) return '';
    const valor = pag.valor_centavos != null ? pag.valor_centavos : pl ? pl.preco_centavos : null;
    const forma = /pix/i.test(pag.metodo || '') ? t('v7.planos.res_forma_pix') : pag.metodo ? t('v7.planos.res_forma_cartao') : t('v7.planos.res_forma_ambos');
    const linha = (r, v) => html`<li><span>${r}</span><b>${v}</b></li>`;
    return html`
      <section class="la-cartao pl-resumo">
        <div class="la-secao-cab"><h2>${t('v7.planos.res_titulo')}</h2></div>
        <ul>
          ${linha(t('v7.planos.res_plano'), this._nomePlano(pag.plano))}
          ${valor != null ? linha(t('v7.planos.res_valor'), moeda(valor)) : ''}
          ${linha(t('v7.planos.res_forma'), forma)}
          ${linha(t('v7.planos.res_data'), new Date(pag.created_at).toLocaleString(idiomaAtual(), { dateStyle: 'short', timeStyle: 'short' }))}
          ${est.tipo === 'aprovado' && pag.acesso_ate ? linha(t('v7.planos.res_ate'), dataCurta(pag.acesso_ate)) : ''}
        </ul>
      </section>`;
  }

  _fecharPainel() { this._painelAberto = false; this._aguardando = false; }

  _painel(est) {
    const hora = est.pag ? new Date(est.pag.created_at).toLocaleTimeString(idiomaAtual(), { hour: '2-digit', minute: '2-digit' }) : '';
    const criado = this._passo('check_circle', t('v7.planos.p_criado'), est.pag ? t('v7.planos.p_hoje', { hora }) : '', 'feito');
    const ate = est.pag && est.pag.acesso_ate ? dataCurta(est.pag.acesso_ate) : '';
    const abrirDeNovo = this._ultimaUrl ? html`<button type="button" class="la-btn" @click=${() => window.open(this._ultimaUrl, '_blank', 'noopener')}><m3e-icon name="open_in_new" aria-hidden="true"></m3e-icon>${t('v7.planos.b_reabrir')}</button>` : '';
    const voltar = html`<button type="button" class="la-btn" @click=${() => this._fecharPainel()}><m3e-icon name="arrow_back" aria-hidden="true"></m3e-icon>${t('v7.planos.b_voltar_planos')}</button>`;
    const cfg = {
      aguardando: {
        icone: 'hourglass_top', tom: 'alerta', titulo: t('v7.planos.st_aguard_t'), texto: t('v7.planos.st_aguard_x'),
        passos: [criado, this._passo('hourglass_top', t('v7.planos.p_pag_mp'), t('v7.planos.p_aguard_conf'), 'andamento'), this._passo('workspace_premium', t('v7.planos.p_acesso'), t('v7.planos.p_depois'), 'pendente')],
        botoes: html`<button type="button" class="la-btn ouro" ?disabled=${this._confirmando} @click=${() => this._acompanhar()}><m3e-icon name="sync" aria-hidden="true"></m3e-icon>${t('v7.planos.b_verificar')}</button>${abrirDeNovo}`
      },
      pix: {
        icone: 'pix', tom: 'alerta', titulo: t('v7.planos.st_pix_t'), texto: t('v7.planos.st_pix_x'),
        passos: [criado, this._passo('pix', t('v7.planos.p_pagar_pix'), t('v7.planos.p_aguard_voce'), 'andamento'), this._passo('workspace_premium', t('v7.planos.p_acesso'), t('v7.planos.p_depois'), 'pendente')],
        botoes: html`${this._ultimaUrl ? html`<button type="button" class="la-btn ouro" @click=${() => window.open(this._ultimaUrl, '_blank', 'noopener')}><m3e-icon name="pix" aria-hidden="true"></m3e-icon>${t('v7.planos.b_abrir_pix')}</button>` : html`<button type="button" class="la-btn ouro" ?disabled=${this._confirmando} @click=${() => this._acompanhar()}><m3e-icon name="sync" aria-hidden="true"></m3e-icon>${t('v7.planos.b_verificar')}</button>`}${voltar}`
      },
      aprovado: {
        icone: 'check_circle', tom: 'ok', titulo: t('v7.planos.st_ok_t'), texto: t('v7.planos.st_ok_x', { data: ate || '—' }),
        passos: [criado, this._passo('check_circle', t('v7.planos.p_pag_conf'), t('v7.planos.p_hoje', { hora }), 'feito'), this._passo('workspace_premium', t('v7.planos.p_acesso'), ate ? t('v7.planos.p_ate', { data: ate }) : '', 'feito')],
        botoes: html`<button type="button" class="la-btn ouro" @click=${() => { this._fecharPainel(); ir('/organizador'); }}><m3e-icon name="campaign" aria-hidden="true"></m3e-icon>${t('v7.planos.b_ir_org')}</button>
          <button type="button" class="la-btn" @click=${() => { this._fecharPainel(); setTimeout(() => { const h = document.getElementById('pl-hist'); if (h) h.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 80); }}><m3e-icon name="receipt_long" aria-hidden="true"></m3e-icon>${t('v7.planos.b_ver_pag')}</button>`
      },
      recusado: {
        icone: 'warning', tom: 'erro', titulo: t('v7.planos.st_rec_t'), texto: t('v7.planos.st_rec_x'),
        passos: [criado, this._passo('warning', t('v7.planos.p_pag_rec'), t('v7.planos.p_rec_banco'), 'recusado'), this._passo('workspace_premium', t('v7.planos.p_acesso'), t('v7.planos.p_nao_lib'), 'pendente')],
        botoes: html`<button type="button" class="la-btn ouro" @click=${() => this._fecharPainel()}><m3e-icon name="sync" aria-hidden="true"></m3e-icon>${t('v7.planos.b_tentar')}</button>
          <a class="la-btn" href=${'mailto:' + EMAIL_SUPORTE}><m3e-icon name="mail" aria-hidden="true"></m3e-icon>${t('v7.planos.falar_suporte')}</a>`
      }
    }[est.tipo];
    return html`
      <div class="pl-status">
        <section class="la-cartao pl-status-cartao">
          <span class="pl-status-ico ${cfg.tom}"><m3e-icon name=${cfg.icone} aria-hidden="true"></m3e-icon></span>
          <h2>${cfg.titulo}</h2>
          <p class="pl-texto">${cfg.texto}</p>
          ${est.tipo === 'aguardando' || est.tipo === 'pix' ? html`<p class="pl-texto pl-vence"><m3e-icon name="hourglass_top" aria-hidden="true"></m3e-icon>${t('v7.planos.vence_aviso', { min: 15 })}</p>` : ''}
          <ul class="pl-passos">${cfg.passos}</ul>
          <div class="pl-status-botoes">${cfg.botoes}</div>
        </section>
        ${this._resumo(est)}
      </div>`;
  }

  // ---------- Diálogos (confirmar o plano e cancelar a assinatura) ----------
  // Ficam num contêiner próprio no corpo da página para cobrir o menu e a barra de baixo, como no desenho.
  _fecharDialogo() { if (this._planoEscolhido) this._planoEscolhido = null; else if (this._cancelando) this._cancelando = false; }

  _dlgConfirmar() {
    const p = this._planoEscolhido;
    const ate = new Date(); ate.setMonth(ate.getMonth() + p.meses);
    const linha = (r, v, forte) => html`<li><span>${r}</span>${forte ? html`<b class="forte">${v}</b>` : html`<b>${v}</b>`}</li>`;
    return html`
      <div class="pl-modal" @click=${e => { if (e.target === e.currentTarget) this._fecharDialogo(); }}>
        <div class="pl-dialogo" role="dialog" aria-modal="true" aria-labelledby="pl-dlg-t">
          <h2 id="pl-dlg-t">${t('v7.planos.conf_titulo')}</h2>
          <p class="pl-texto">${t('v7.planos.conf_txt')}</p>
          <ul class="pl-dlg-linhas">
            ${linha(t('v7.planos.conf_plano'), this._nomePlano(p.codigo))}
            ${linha(t('v7.planos.conf_periodo'), p.recorrente ? t('v7.planos.conf_per_1') : t('v7.planos.conf_per_n', { n: p.meses, data: dataCurta(ate) }))}
            ${linha(t('v7.planos.conf_cobranca'), p.recorrente ? t('v7.planos.conf_assin') : t('v7.planos.conf_unico'))}
            ${linha(t('v7.planos.conf_total'), moeda(p.preco_centavos), true)}
          </ul>
          <p class="pl-aviso"><m3e-icon name="info" aria-hidden="true"></m3e-icon>${t('v7.planos.conf_nota')}</p>
          <div class="pl-dlg-botoes">
            <button type="button" class="la-btn" @click=${() => { this._planoEscolhido = null; }}>${t('v7.planos.conf_voltar')}</button>
            <button type="button" class="la-btn ouro" id="pl-dlg-ok" @click=${() => { this._planoEscolhido = null; this._pagar(p); }}><m3e-icon name="lock" aria-hidden="true"></m3e-icon>${t('v7.planos.conf_ir')}</button>
          </div>
        </div>
      </div>`;
  }

  _dlgCancelar() {
    const pago = this._pagoAte(), a = this._assinatura();
    const fim = pago || (a && a.proxima_cobranca) || null;
    return html`
      <div class="pl-modal" @click=${e => { if (e.target === e.currentTarget) this._fecharDialogo(); }}>
        <div class="pl-dialogo" role="alertdialog" aria-modal="true" aria-labelledby="pl-dlg-t">
          <h2 id="pl-dlg-t">${t('v7.planos.canc_titulo')}</h2>
          <p class="pl-texto">${t('v7.planos.canc_txt', { data: fim ? dataCurta(fim) : '—' })}</p>
          <p class="pl-aviso"><m3e-icon name="info" aria-hidden="true"></m3e-icon>${t('v7.planos.canc_nota')}</p>
          <div class="pl-dlg-botoes">
            <button type="button" class="la-btn" id="pl-dlg-ok" @click=${() => { this._cancelando = false; }}>${t('v7.planos.canc_manter')}</button>
            <button type="button" class="la-btn perigo" @click=${() => { this._cancelando = false; this._cancelarAssinatura(); }}><m3e-icon name="close" aria-hidden="true"></m3e-icon>${t('v7.planos.cancelar')}</button>
          </div>
        </div>
      </div>`;
  }

  _desmontarDialogo() {
    document.removeEventListener('keydown', this._tecla);
    if (this._host) { render(nothing, this._host); this._host.remove(); this._host = null; }
  }
  _sincronizarDialogo() {
    const tpl = this._planoEscolhido ? this._dlgConfirmar() : this._cancelando ? this._dlgCancelar() : null;
    if (!tpl) { this._desmontarDialogo(); return; }
    const novo = !this._host;
    if (novo) {
      this._host = document.createElement('div');
      (document.querySelector('m3e-theme') || document.body).appendChild(this._host);
      document.addEventListener('keydown', this._tecla);
    }
    render(tpl, this._host);
    if (novo) requestAnimationFrame(() => { const b = this._host && this._host.querySelector('#pl-dlg-ok'); if (b) b.focus(); });
  }
  updated() { this._sincronizarDialogo(); }

  render() {
    const est = this._painelAberto ? this._estadoPainel() : null;
    return html`
      <div class="pl">
        <header class="la-cab">${iconeCab('workspace_premium')}<div><h1>${t('v7.planos.titulo')}</h1><p>${t(est ? 'v7.planos.sub_status' : 'v7.planos.sub')}</p></div></header>
        ${est ? this._painel(est) : html`
          ${this._cartaoMeuPlano(this._c)}
          ${this._escolha()}
          ${this._historico()}
          ${this._rodape()}`}
      </div>`;
  }
}
customElements.define('la-planos', LaPlanos);
