import { resumoDinheiro } from '../componentes/resumo-dinheiro.js';
import { LitElement, html } from 'lit';
import { t, moeda, traduzirValor } from '../lib/i18n.js';
import { sb } from '../lib/supabase.js';
import { ir } from '../lib/rotas.js';
import { aviso } from '../lib/avisos.js';
import { puro } from '../lib/texto.js';
import { iconeBolao, nomeLoteria } from '../lib/loterias.js';
import { regras, R, estiloLot, logoLoteria } from '../lib/jogos.js';
import { abrirDocumentoOrganizador } from '../lib/documentos.js';
import { meusBoloesOrganizador } from './organizador.js';
import { nomeNaTrilha } from '../lib/trilha.js';
import { faixasAssinatura } from '../lib/falta-assinar.js';
import { iconeCab } from '../lib/cabecalho.js';
import { colunas } from '../lib/colunas.js';

// Painel do bolão do organizador (renderDashboardBolao do app ativo): resumo — arrecadação, custo das apostas (dólar
// convertido), saldo ou déficit, participantes e quantos pagaram — e os mesmos 15 atalhos, na mesma ordem. Atualiza
// sozinho quando o bolão, os participantes ou as rodadas mudam (Realtime, como _dashAssinarRealtime, com reconexão e
// uma checagem a cada 60 s de reserva). Os documentos do organizador vêm do app ativo (lib/documentos.js).
class LaPainelBolao extends LitElement {
  static properties = { bolaoId: { type: String, attribute: 'bolao-id' }, _d: { state: true }, _erro: { state: true } };
  createRenderRoot() { return this; }

  connectedCallback() { super.connectedCallback(); this._carregar(); this._assinar(); }
  disconnectedCallback() { super.disconnectedCallback(); this._parar(); }

  async _carregar() {
    try {
      const meus = await meusBoloesOrganizador();
      const meu = meus.find(b => b.id === this.bolaoId);
      if (!meu) { this._erro = t('organizador.bolao_nao_e_seu'); return; }
      await regras();
      const [b, part, conc, palp] = await Promise.all([
        sb.from('boloes').select('nome,icone,loteria,modalidade,ativado_em,arrecadacao_total,premio_creditado,tipo_organizacao,palpites_ativos').eq('id', this.bolaoId).maybeSingle(),
        sb.from('bolao_participantes').select('id,nome,status,status_pag,cotas,participante_user_id,termos_aceitos_em').eq('bolao_id', this.bolaoId).is('deleted_at', null),
        sb.from('bolao_concursos').select('custo,loteria').eq('bolao_id', this.bolaoId),
        sb.from('palpites').select('id', { count: 'exact', head: true }).eq('bolao_id', this.bolaoId).eq('status', 'pendente')
      ]);
      if (b.error || !b.data) { this._erro = t('boloes.nao_carregou_dados'); return; }
      const L = R(), rodadas = conc.data || [];
      const taxa = rodadas.some(c => L._ehMoedaUSDPWA(c.loteria)) ? await L._cambioUsdBrlPWA() : null;
      const custo = rodadas.reduce((a, c) => a + L._custoEmReaisPWA(c.loteria, c.custo, taxa), 0);
      const arrec = Number(b.data.arrecadacao_total || 0);
      const ativos = (part.data || []).filter(p => p.status !== 'inativo');
      this._d = { bolao: b.data, encerrado: meu.encerrado, custo, arrec, saldo: arrec - custo, lista: ativos, ativos: ativos.length, pagos: ativos.filter(p => p.status_pag === 'pago').length, palpites: (palp && palp.count) || 0 };
      this._erro = '';
    } catch (e) { this._erro = e.message; }
  }

  // Atualização automática (cópia do comportamento de _dashAssinarRealtime).
  _assinar() {
    this._parar();
    let pendente = null, tentativas = 0;
    const recarregar = () => { clearTimeout(pendente); pendente = setTimeout(() => this.isConnected && this._carregar(), 400); };
    const abrir = () => {
      const id = this.bolaoId;
      this._canal = sb.channel('painel-bolao-' + id + '-' + Date.now())
        .on('postgres_changes', { event: '*', schema: 'public', table: 'boloes', filter: 'id=eq.' + id }, recarregar)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'bolao_participantes', filter: 'bolao_id=eq.' + id }, recarregar)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'bolao_concursos', filter: 'bolao_id=eq.' + id }, recarregar)
        .subscribe(status => {
          if (import.meta.env.DEV) console.info('[painel realtime]', status);
          if (!this.isConnected) return;
          if (status === 'SUBSCRIBED') tentativas = 0;
          else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
            const espera = Math.min(30000, 2000 * Math.pow(2, tentativas++));
            try { sb.removeChannel(this._canal); } catch (e) { /* ok */ }
            this._reconectar = setTimeout(() => this.isConnected && abrir(), espera);
          }
        });
    };
    abrir();
    this._poll = setInterval(() => this.isConnected && this._carregar(), 60000);
  }
  _parar() {
    clearTimeout(this._reconectar); clearInterval(this._poll);
    if (this._canal) { try { sb.removeChannel(this._canal); } catch (e) { /* ok */ } this._canal = null; }
  }

  async _aplicarReservas() {
    aviso(t('geral.carregando_pontos'));
    const { data, error } = await sb.rpc('rpc_aplicar_reservas_pendentes_bolao', { p_bolao_id: this.bolaoId });
    if (error) { aviso(t('organizador.erro_aplicar_reservas', { msg: error.message })); return; }
    const itens = data || [];
    if (!itens.length) { aviso(t('organizador.nenhuma_reserva_pendente')); return; }
    const total = itens.reduce((a, i) => a + Number(i.valor_aplicado || 0), 0);
    aviso(puro(t('organizador.reservas_aplicadas_resumo', { n: itens.length, valor: traduzirValor(total.toLocaleString('pt-BR', { minimumFractionDigits: 2 })) })));
    this._carregar();
  }

  render() {
    if (this._erro) return html`<div class="org"><header class="la-cab">${iconeCab('campaign')}<div><h1>${t('perfil.organizador')}</h1></div></header>
      <div class="la-cartao la-vazio" role="alert"><m3e-icon name="cloud_off"></m3e-icon><span>${this._erro}</span></div></div>`;
    if (!this._d) return html`<div class="org"><div class="la-esqueleto" style="height:116px"></div><div class="la-esqueleto" style="height:90px"></div></div>`;
    const d = this._d, b = d.bolao, id = this.bolaoId;
    const doc = tipo => () => abrirDocumentoOrganizador(tipo, id);
    const naoPagos = d.ativos - d.pagos;
    // Mesmos atalhos e ordem do app ativo, divididos como no Figma: ações do bolão e documentos.
    const acoes = [
      ['groups', t('organizador.participantes_financeiro_titulo'), () => ir('/organizador/bolao/' + id + '/participantes'), 'v7.org.sub_cotas'],
      ['auto_awesome', t('organizador.gerar_jogos_titulo'), () => ir('/bolao/' + id + '/gerar')],
      ['edit_note', t('organizador.adicionar_jogos'), () => ir('/bolao/' + id + '/adicionar-jogos'), 'v7.org.sub_add'],
      ['mail', t('palpite.recebidos_btn') + (d.palpites > 0 ? ' (' + d.palpites + ')' : ''), () => ir('/organizador/bolao/' + id + '/palpites'), 'v7.org.sub_palpites'],
      ['receipt_long', t('organizador.btn_enviar_bilhete'), () => ir('/bolao/' + id + '/bilhete')],
      ['notifications_active', t('organizador.btn_avisar_participantes'), () => ir('/bolao/' + id + '/avisar'), 'v7.org.sub_avisar'],
      ['trophy', t('boloes.premio_saldo_titulo'), () => ir('/organizador/bolao/' + id + '/premio-saldo'), 'v7.org.sub_premio'],
      ['sync_alt', t('boloes.ts_botao'), () => ir('/organizador/bolao/' + id + '/transferir')],
      ['published_with_changes', t('organizador.aplicar_reservas_titulo'), () => this._aplicarReservas(), 'v7.org.sub_reservas'],
      ['campaign', t('boloes.enviar_msg_participantes'), () => ir('/bolao/' + id + '/mensagem'), 'v7.org.sub_msgp']
    ];
    const docs = [
      ['summarize', t('boloes.relatorio_do_bolao_h1'), doc('relatorio')],
      ['description', t('boloes.termo_constituicao'), doc('constituicao')],
      ['menu_book', t('boloes.termos_condicoes'), doc('termos')],
      ['folder', t('boloes.dossie_premio'), doc('dossie')],
      ['folder_shared', t('boloes.dossie_premio_mascarado'), doc('dossie-mascarado')]
    ];
    return html`
      <div class="org">
        ${(nomeNaTrilha(this.bolaoId, b.nome), '')}
        <header class="la-cartao bl-cab">
          <div class="bl-titulo"><span class="la-icone-q"><m3e-icon name=${iconeBolao(b.icone)}></m3e-icon></span><h1>${b.nome}</h1></div>
          <div class="bl-chips"><span class="la-selo ${b.ativado_em ? 'ok' : 'alerta'}">${t(b.ativado_em ? 'organizador.status_ativado' : 'organizador.status_nao_ativado')}</span>${b.modalidade === 'multi' ? html`<span class="la-selo ouro"><m3e-icon name="layers"></m3e-icon>${t('boloes.multi_loteria')}</span>`
            : b.loteria && logoLoteria(b.loteria) ? html`<span class="la-chip-lot" style=${estiloLot(b.loteria)}><img src=${logoLoteria(b.loteria)} alt=${nomeLoteria(b.loteria)} height="20"></span>` : ''}</div>
          <div class="adm-botoes"><button type="button" class="la-btn" @click=${() => ir('/organizador/bolao/' + id + '/editar')}><m3e-icon name="edit"></m3e-icon>${t('organizador.editar_bolao_titulo')}</button></div>
        </header>
        ${resumoDinheiro({ arrec: d.arrec, custo: d.custo, saldo: d.saldo, fmt: moeda,
          extra: html`<div><dt><m3e-icon name="groups" aria-hidden="true"></m3e-icon>${t('boloes.participantes')}</dt><dd>${d.ativos} · ${t('organizador.n_pagos', { n: d.pagos })}</dd></div>` })}
        ${faixasAssinatura(d.lista, !!b.ativado_em, () => this._carregar())}
        ${naoPagos > 0 ? html`<div class="faixa warn"><m3e-icon name="info"></m3e-icon><span>${t('v7.org.nao_pagaram', { n: naoPagos })}</span></div>` : ''}
        <div class="pn-grupos">${[
          [t('boloes.participantes'), ['groups', 'notifications_active', ...(d.encerrado ? [] : ['campaign'])]],
          [t('boloes.aba_jogos'), ['auto_awesome', 'edit_note', 'mail', 'receipt_long']],
          [t('boloes.aba_financeiro'), ['trophy', 'sync_alt', 'published_with_changes']]
        ].map(([titulo, icones]) => html`<section class="la-cartao pn-grupo"><h2>${titulo}</h2>
          ${icones.map(q => acoes.find(a => a[0] === q)).filter(Boolean).map(([ic, txt, acao, sub]) => html`<button type="button" class="pn-acao" @click=${acao}>
            <span class="la-icone-q"><m3e-icon name=${ic}></m3e-icon></span>
            <span class="pn-txt"><b>${puro(txt.replace(/\s*\(\d+\)$/, ''))}</b>${sub ? html`<small>${t(sub)}</small>` : ''}</span>
            ${ic === 'mail' && d.palpites > 0 ? html`<span class="la-selo alerta">${t('v7.org.novos', { n: d.palpites })}</span>` : ''}
            <m3e-icon name="chevron_right" class="pn-seta" aria-hidden="true"></m3e-icon></button>`)}</section>`)}</div>
        <section class="la-cartao"><div class="la-secao-cab"><h2>${t('v7.org.documentos')}</h2></div>
          <div class="em-colunas em-linhas" style=${colunas(docs.length, 5, 3)}>${docs.map(([ic, txt, acao]) => html`<button type="button" class="la-linha" @click=${acao}><span class="la-icone-q"><m3e-icon name=${ic}></m3e-icon></span>
            <span class="la-linha-txt"><span class="la-linha-tit">${puro(txt)}</span></span><m3e-icon name="chevron_right" aria-hidden="true"></m3e-icon></button>`)}</div></section>
      </div>`;
  }
}
customElements.define('la-painel-bolao', LaPainelBolao);
