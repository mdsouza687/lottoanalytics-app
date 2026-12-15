import { LitElement, html } from 'lit';
import { t, moeda } from '../lib/i18n.js';
import { sb } from '../lib/supabase.js';
import { ir } from '../lib/rotas.js';
import { aviso } from '../lib/avisos.js';
import { puro } from '../lib/texto.js';
import { iconeBolao } from '../lib/loterias.js';
import { regras, R } from '../lib/jogos.js';
import { abrirDocumentoOrganizador } from '../lib/documentos.js';
import { meusBoloesOrganizador } from './organizador.js';
import { nomeNaTrilha } from '../lib/trilha.js';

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
      if (!meus.some(b => b.id === this.bolaoId)) { this._erro = t('organizador.bolao_nao_e_seu'); return; }
      await regras();
      const [b, part, conc, palp] = await Promise.all([
        sb.from('boloes').select('nome,icone,modalidade,ativado_em,arrecadacao_total,premio_creditado,tipo_organizacao,palpites_ativos').eq('id', this.bolaoId).maybeSingle(),
        sb.from('bolao_participantes').select('id,status,status_pag,cotas').eq('bolao_id', this.bolaoId).is('deleted_at', null),
        sb.from('bolao_concursos').select('custo,loteria').eq('bolao_id', this.bolaoId),
        sb.from('palpites').select('id', { count: 'exact', head: true }).eq('bolao_id', this.bolaoId).eq('status', 'pendente')
      ]);
      if (b.error || !b.data) { this._erro = t('boloes.nao_carregou_dados'); return; }
      const L = R(), rodadas = conc.data || [];
      const taxa = rodadas.some(c => L._ehMoedaUSDPWA(c.loteria)) ? await L._cambioUsdBrlPWA() : null;
      const custo = rodadas.reduce((a, c) => a + L._custoEmReaisPWA(c.loteria, c.custo, taxa), 0);
      const arrec = Number(b.data.arrecadacao_total || 0);
      const ativos = (part.data || []).filter(p => p.status !== 'inativo');
      this._d = { bolao: b.data, custo, arrec, saldo: arrec - custo, ativos: ativos.length, pagos: ativos.filter(p => p.status_pag === 'pago').length, palpites: (palp && palp.count) || 0 };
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
    aviso(puro(t('organizador.reservas_aplicadas_resumo', { n: itens.length, valor: total.toLocaleString('pt-BR', { minimumFractionDigits: 2 }) })));
    this._carregar();
  }

  render() {
    if (this._erro) return html`<div class="tela"><header class="cabeca">
        <m3e-icon-button aria-label=${t('geral.voltar')} @click=${() => ir('/organizador/boloes')}><m3e-icon name="arrow_back"></m3e-icon></m3e-icon-button>
        <div class="cabeca-txt"><h1>${t('perfil.organizador')}</h1></div></header>
      <div class="erro" role="alert"><span>${this._erro}</span></div></div>`;
    if (!this._d) return html`<div class="centro"><m3e-loading-indicator aria-label=${t('geral.carregando_pontos')}></m3e-loading-indicator></div>`;
    const d = this._d, b = d.bolao, id = this.bolaoId;
    const doc = tipo => () => abrirDocumentoOrganizador(tipo, id);
    // Mesmos atalhos e ordem do app ativo.
    const atalhos = [
      ['edit', t('organizador.editar_bolao_titulo'), () => ir('/organizador/bolao/' + id + '/editar')],
      ['groups', t('organizador.participantes_financeiro_titulo'), () => ir('/organizador/bolao/' + id + '/participantes')],
      // Gerar Jogos já ligado a este bolão (no app antigo do celular ficava junto de Adicionar jogos)
      ['auto_awesome', t('organizador.gerar_jogos_titulo'), () => ir('/bolao/' + id + '/gerar')],
      ['edit_note', t('organizador.adicionar_jogos'), () => ir('/bolao/' + id + '/adicionar-jogos')],
      ['mail', t('palpite.recebidos_btn') + (d.palpites > 0 ? ' (' + d.palpites + ')' : ''), () => ir('/organizador/bolao/' + id + '/palpites')],
      ['receipt_long', t('organizador.btn_enviar_bilhete'), () => ir('/bolao/' + id + '/bilhete')],
      ['notifications_active', t('organizador.btn_avisar_participantes'), () => ir('/bolao/' + id + '/avisar')],
      ['trophy', t('boloes.premio_saldo_titulo'), () => ir('/organizador/bolao/' + id + '/premio-saldo')],
      ['sync_alt', t('boloes.ts_botao'), () => ir('/organizador/bolao/' + id + '/transferir')],
      ['published_with_changes', t('organizador.aplicar_reservas_titulo'), () => this._aplicarReservas()],
      ['campaign', t('boloes.enviar_msg_participantes'), () => ir('/bolao/' + id + '/mensagem')],
      ['summarize', t('boloes.relatorio_do_bolao_h1'), doc('relatorio')],
      ['description', t('boloes.termo_constituicao'), doc('constituicao')],
      ['menu_book', t('boloes.termos_condicoes'), doc('termos')],
      ['folder', t('boloes.dossie_premio'), doc('dossie')],
      ['folder_shared', t('boloes.dossie_premio_mascarado'), doc('dossie-mascarado')]
    ];
    return html`
      <div class="tela" style="max-width:880px">
        <header class="cabeca">
          <m3e-icon-button aria-label=${t('geral.voltar')} @click=${() => ir('/organizador/boloes')}><m3e-icon name="arrow_back"></m3e-icon></m3e-icon-button>
          ${(nomeNaTrilha(this.bolaoId, b.nome), '')}<div class="cabeca-txt"><h1>${b.nome}</h1><p class="meta">${t(b.ativado_em ? 'organizador.status_ativado' : 'organizador.status_nao_ativado')}</p></div>
          <span class="selo-icone"><m3e-icon name=${iconeBolao(b.icone)}></m3e-icon></span>
        </header>
        <section class="painel resumo-bolao">
          <div class="rb-item"><span class="p-lbl">${t('boloes.arrecadacao_total_maiusc')}</span><b>${moeda(d.arrec)}</b></div>
          <div class="rb-item"><span class="p-lbl">${t('boloes.custo_apostas_maiusc')}</span><b>${moeda(d.custo)}</b></div>
          <div class="rb-item"><span class="p-lbl">${t(d.saldo >= 0 ? 'boloes.saldo_disponivel_maiusc' : 'geral.deficit')}</span><b class=${d.saldo >= 0 ? 'ok' : 'erro-txt'}>${moeda(d.saldo)}</b></div>
          <div class="rb-item"><span class="p-lbl">${t('boloes.participantes')}</span><b>${d.ativos}</b><small class="meta">${t('organizador.n_pagos', { n: d.pagos })}</small></div>
        </section>
        <div class="grade-atalhos">
          ${atalhos.map(([ic, txt, acao]) => html`<button type="button" class="atalho" @click=${acao}><m3e-icon name=${ic}></m3e-icon><span>${puro(txt)}</span></button>`)}
        </div>
      </div>`;
  }
}
customElements.define('la-painel-bolao', LaPainelBolao);
