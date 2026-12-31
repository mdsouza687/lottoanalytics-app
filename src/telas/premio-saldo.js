import { LitElement, html } from 'lit';
import { dividir } from '../lib/premio-regra.js';
import { t, idiomaAtual, traduzirValor, decimal } from '../lib/i18n.js';
import { sb } from '../lib/supabase.js';
import { ir } from '../lib/rotas.js';
import { aviso, confirmar } from '../lib/avisos.js';
import { puro } from '../lib/texto.js';
import { regras, R } from '../lib/jogos.js';
import { parseMoedaBRL, valorCampo } from './criar-bolao.js';
import { iconeCab } from '../lib/cabecalho.js';
import { colunas } from '../lib/colunas.js';

// Prêmio → Saldo (renderPremioSaldo do app ativo). Quem grava é sempre o servidor (rpc_creditar_premio_saldo,
// rpc_creditar_deposito_avulso, rpc_aplicar_reservas_pendentes_bolao); a tela mostra o mesmo resumo, a prévia do rateio
// por participante (mesma conta do servidor: valor ÷ cotas pagas, fatiado nas 3 faixas), o depósito avulso, as faixas
// (liga/desliga, De/Até, seletor Manual/Automático por faixa — Faixa 1 grava ao tocar, Faixa 2 ao salvar, Faixa 3 sem
// seletor), as reservas e PIX pendentes por participante e o histórico. Fórmulas copiadas do ativo (lib/jogos.js).
const sem = s => puro(String(s || '').replace(/<[^>]+>/g, '')).trim();
const fmt2 = v => traduzirValor(Number(v || 0).toFixed(2).replace('.', ','));
const dataHora = s => new Date(s).toLocaleString(idiomaAtual(), { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });

class LaPremioSaldo extends LitElement {
  static properties = { bolaoId: { type: String, attribute: 'bolao-id' }, _v: { state: true } };
  createRenderRoot() { return this; }
  constructor() { super(); this._v = 0; this.c = null; this.falha = ''; this.valor = ''; this.rodada = ''; this.depValor = ''; this.depDesc = ''; this.ocupado = false; this.exemplo = false; }
  _att() { this._v++; }
  connectedCallback() { super.connectedCallback(); this._carregar(); }

  async _carregar() {
    const L = await regras(), id = this.bolaoId, token = (this._token = (this._token || 0) + 1);
    try {
      const tempo = new Promise((_, rej) => setTimeout(() => rej(new Error(sem(t('boloes.tempo_esgotado')))), 20000));
      const [vivo, rb, rh, rp, rf] = await Promise.race([Promise.all([
        L._buscarDadosBolaoAoVivo(id),
        sb.from('boloes').select('nome,premio_creditado,faixa1_inicio,faixa1_teto,faixa1_percentual,faixa2_teto,faixa3_fim,preco_cota,reserva_transferencia_auto,premio_credito_auto,faixas_ativas,regra_premio').eq('id', id).maybeSingle(),
        sb.rpc('rpc_listar_creditos_premio', { p_bolao_id: id }),
        sb.from('bolao_participantes').select('nome,cotas,status,status_pag,valor_reservado_proximo_bolao,valor_pix_premio').eq('bolao_id', id).is('deleted_at', null).order('created_at', { ascending: true }),
        sb.rpc('rpc_faixa1_resumo', { p_bolao_id: id })
      ]), tempo]);
      if (token !== this._token) return;
      const jogos = (vivo && vivo.jogos) || [], rodadas = (vivo && vivo.rodadas) || [], b = rb.data || {};
      const jaCred = Number(b.premio_creditado || 0);
      const apurado = jogos.reduce((a, j) => a + (j.premiado ? Number(j.valor || 0) : 0), 0);
      let depositos = [];
      try { const rd = await sb.rpc('rpc_listar_depositos_avulsos', { p_bolao_id: id }); depositos = (rd && rd.data) || []; } catch (e) {}
      const todos = rp.data || [], eleg = todos.filter(p => p.status !== 'inativo' && p.status_pag === 'pago');
      // Faixa 1 acumulada: teto POR COTA que ainda resta = (X% da arrecadação − o que a Faixa 1 já creditou) / cotas pagas.
      const f1Res = (rf && !rf.error && rf.data) || null, f1Pct = Number(b.faixa1_percentual == null ? 25 : b.faixa1_percentual);
      const cotas = eleg.reduce((a, p) => a + (p.cotas || 0), 0);
      this.c = {
        regra: Number(b.regra_premio || 1), nome: b.nome || '', faixasAtivas: b.faixas_ativas !== false, apurado, jaCred, disponivel: Math.max(0, apurado - jaCred), rodadas, depositos,
        historico: rh.data || [], todos, eleg, precoCota: Number(b.preco_cota || 0), reservaAuto: !!b.reserva_transferencia_auto, creditoAuto: !!b.premio_credito_auto,
        f1Inicio: Number(b.faixa1_inicio == null ? 0.05 : b.faixa1_inicio), f1Pct, f1Res,
        f1Teto: f1Res ? (cotas > 0 ? Number(f1Res.restante || 0) / cotas : 0) : L._faixa1PorCotaEstimada(f1Pct, b.preco_cota),
        f2Teto: Number(b.faixa2_teto == null ? 2428.80 : b.faixa2_teto), f3Fim: Number(b.faixa3_fim == null ? 2000000 : b.faixa3_fim)
      };
      // campos editáveis das faixas
      this.e = { f1de: fmt2(this.c.f1Inicio), f1pct: L._fmtPctPWA(f1Pct), f2ate: fmt2(this.c.f2Teto), f3ate: fmt2(this.c.f3Fim), reservaAuto: this.c.reservaAuto };
      this.falha = '';
    } catch (e) { if (token === this._token) this.falha = sem(t('boloes.erro_carregar_boloes', { msg: e.message })); }
    this._att();
  }

  // Prévia do rateio (_psAtualizarRateioPreview): a RPC continua sendo a única fonte de verdade.
  _previa() {
    const L = R(), c = this.c, valor = parseMoedaBRL(this.valor);
    if (!valor || isNaN(valor) || valor <= 0) return '';
    const total = c.eleg.reduce((a, p) => a + (p.cotas || 0), 0);
    if (!total) return html`<div class="erro" role="alert"><span>${sem(t('boloes.nenhum_participante_elegivel_credito'))}</span></div>`;
    const porCota = valor / total;
    const fx = c.regra >= 2 ? dividir(porCota, { credito: c.creditoAuto, reserva: c.reservaAuto, preco: c.precoCota }, c.f1Teto)
      : c.faixasAtivas === false ? { credito: porCota, reserva: 0, pix: 0 } : L._calcFaixasPremioPorCota(porCota, c.f1Teto, c.f2Teto, c.precoCota);
    const div = fx.reserva > 0 || fx.pix > 0, m = L._bMoney;
    return html`<div class="ps-previa">
      <h3>${sem(t('boloes.rateio_por_participante'))}</h3>
      <p class="meta">${sem(t('boloes.rateio_valor_por_cota', { valor: m(porCota) }))}</p>
      ${div ? html`<p class="meta ps-legenda"><m3e-icon name="check_circle"></m3e-icon>${sem(t('geral.credito'))} + <m3e-icon name="login"></m3e-icon>${sem(t('organizador.reserva_curta'))} + <m3e-icon name="pix"></m3e-icon>${sem(t('organizador.pix_curto'))}</p>` : ''}
      <dl class="linhas">${c.eleg.map(p => { const cr = fx.credito * p.cotas, rs = fx.reserva * p.cotas, px = fx.pix * p.cotas; return html`
        <dt>${p.nome} (${p.cotas})</dt><dd class="ok">${m(cr + rs + px)}${div ? html`<small class="meta"> (${m(cr)}${rs > 0 ? ' + ' + m(rs) : ''}${px > 0 ? ' + ' + m(px) : ''})</small>` : ''}</dd>`; })}</dl>
    </div>`;
  }

  async _creditar() {
    const L = R(), c = this.c, valor = parseMoedaBRL(this.valor);
    this.erro = '';
    if (!valor || isNaN(valor) || valor <= 0) { aviso(sem(t('boloes.informe_valor_valido'))); return; }
    const rot = this.rodada !== '' ? this._rotuloRodada(c.rodadas[Number(this.rodada)]) : null;
    this.ocupado = true; this._att();
    try {
      const { data: dist, error } = await sb.rpc('rpc_creditar_premio_saldo', { p_bolao_id: this.bolaoId, p_valor: valor, p_rodada: rot || null });
      if (error) throw error;
      aviso('✓ ' + sem(t('boloes.creditando_saldo', { valor: fmt2(valor) })));
      // Um aviso por participante com conta (cada um recebe valores diferentes em cada destino). Falha aqui não desfaz o crédito.
      try {
        await Promise.allSettled((dist || []).filter(d => d.participante_user_id).map(d => sb.rpc('rpc_admin_enviar_push', {
          p_modo: 'participante', p_bolao_id: this.bolaoId, p_participante_user_id: d.participante_user_id,
          p_titulo: t('boloes.notif_premio_titulo_ind'), p_corpo: L._montarCorpoNotifPremio(d.valor_credito, d.valor_reserva, d.valor_pix, c.reservaAuto),
          p_chave: 'premio_individual', p_params: L._paramsPremioIndividual(d.valor_credito, d.valor_reserva, d.valor_pix, c.reservaAuto) })));
      } catch (e) { console.warn('[push prêmio]', e.message); }
      this.valor = ''; this.rodada = '';
      await this._carregar();
    } catch (e) { this.erro = sem(t('geral.erro_enviar', { msg: e.message })); }
    this.ocupado = false; this._att();
  }

  async _depositar() {
    const valor = parseMoedaBRL(this.depValor);
    this.depErro = '';
    if (!valor || isNaN(valor) || valor <= 0) { aviso(sem(t('boloes.informe_valor_valido'))); return; }
    if (!(await confirmar(sem(t('boloes.deposito_confirmar', { valor: valorCampo(valor) })), sem(t('boloes.deposito_btn'))))) return;
    this.ocupado = true; this._att();
    try {
      const { error } = await sb.rpc('rpc_creditar_deposito_avulso', { p_bolao_id: this.bolaoId, p_valor: valor, p_descricao: this.depDesc.trim() || null });
      if (error) throw error;
      aviso('✓ ' + sem(t('boloes.deposito_ok', { valor: valorCampo(valor) })));
      this.depValor = ''; this.depDesc = '';
      await this._carregar();
    } catch (e) { this.depErro = sem(t('geral.erro_enviar', { msg: e.message })); }
    this.ocupado = false; this._att();
  }

  // Chave das faixas: desligada, o prêmio vai INTEIRO para o saldo e as faixas somem dos documentos.
  async _alternarFaixas(ligado) {
    const { error } = await sb.from('boloes').update({ faixas_ativas: ligado }).eq('id', this.bolaoId);
    if (error) { aviso(sem(t('organizador.erro_salvar_modo', { msg: error.message }))); this._att(); return; }
    aviso('✓ ' + sem(t(ligado ? 'organizador.faixas_ativadas_toast' : 'organizador.faixas_desativadas_toast')));
    this._carregar();
  }

  // Faixa 1 (crédito no saldo): Desligado/Automático grava ao tocar.
  async _creditoAuto(auto) {
    if (this.c.creditoAuto === auto) return;
    const { error } = await sb.from('boloes').update({ premio_credito_auto: auto }).eq('id', this.bolaoId);
    if (error) { aviso(sem(t('organizador.erro_salvar_modo', { msg: error.message }))); this._att(); return; }
    this.c.creditoAuto = auto; this._att();
    aviso('✓ ' + sem(t(this.c.regra >= 2 ? (auto ? 'v7.pr.credito_on' : 'v7.pr.credito_off') : (auto ? 'organizador.credito_auto_ligado' : 'organizador.credito_auto_desligado'))));
  }

  // _salvarFaixasComumPWA: valida a ordem das faixas e grava; avisa os participantes da mudança.
  async _salvarFaixas() {
    const L = R(), e = this.e;
    this.faixasMsg = '';
    const f1de = parseMoedaBRL(e.f1de), f1pct = L._parseMoedaBRL(e.f1pct), f2ate = parseMoedaBRL(e.f2ate), f3ate = parseMoedaBRL(e.f3ate);
    if (!(f1pct >= 0) || f1pct > 100) { this.faixasMsg = sem(t('organizador.faixa_pct_invalida')); this._att(); return; }
    const f1Est = L._faixa1PorCotaEstimada(f1pct, this.c.precoCota || 0);
    if (!(f1de >= 0) || !(f2ate > f1Est) || !(f3ate > f2ate)) { this.faixasMsg = sem(t('organizador.faixa_fim_menor')); this._att(); return; }
    const { error } = await sb.from('boloes').update({ faixa1_inicio: f1de, faixa1_percentual: f1pct, faixa2_teto: f2ate, faixa3_fim: f3ate, reserva_transferencia_auto: e.reservaAuto }).eq('id', this.bolaoId);
    if (error) { this.faixasMsg = error.message; this._att(); return; }
    aviso('✓ ' + sem(t('organizador.faixas_salvas')));
    L._notificarFaixasAlteradas(this.bolaoId, f1de, f1pct, f2ate, f3ate, e.reservaAuto);
    this._carregar(); // o teto restante da Faixa 1 depende do percentual: refaz a conta com os dados do servidor
  }

  // Regra 2: salva o percentual e a reserva, e avisa os participantes do que passou a valer.
  async _salvarDivisao() {
    const L = R(), e = this.e, pct = L._parseMoedaBRL(e.f1pct);
    this.faixasMsg = '';
    if (!(pct >= 0) || pct > 100) { this.faixasMsg = sem(t('organizador.faixa_pct_invalida')); this._att(); return; }
    const { error } = await sb.from('boloes').update({ faixa1_percentual: pct, reserva_transferencia_auto: e.reservaAuto }).eq('id', this.bolaoId);
    if (error) { this.faixasMsg = error.message; this._att(); return; }
    aviso('✓ ' + sem(t('v7.pr.salvo')));
    const linhas = [t('v7.pr.notif_corpo', { nome: this.c.nome })];
    if (this.c.creditoAuto) linhas.push(t('v7.pr.notif_credito', { pct: traduzirValor(L._fmtPctPWA(pct)) }));
    if (e.reservaAuto) linhas.push(t('v7.pr.notif_reserva'));
    linhas.push(t('v7.pr.notif_pix'));
    sb.rpc('rpc_enviar_mensagem', { p_modo: 'bolao', p_bolao_id: this.bolaoId, p_participante_user_id: null, p_titulo: t('v7.pr.notif_titulo'), p_corpo: linhas.join('\n') }) // notificação + guardada em Avisos (29/12/2026)
      .then(r => { if (r.error) console.warn('[notificar divisão]', r.error.message); });
    this._carregar();
  }

  _divisao() {
    const L = R(), c = this.c, e = this.e;
    return html`
      <p class="meta">${sem(t('v7.pr.ajuda'))}</p>
      <div class="ps-faixa"><h3>${sem(t('v7.pr.credito_h'))}</h3>
        ${this._seletor(sem(t('organizador.faixa_modo_credito')), c.creditoAuto, sem(t('geral.desligado')), sem(t('geral.automatico')), a => this._creditoAuto(a))}
        ${c.creditoAuto ? html`<span class="rotulo-campo">${sem(t('organizador.faixa1_pct_label'))}</span>
          <m3e-form-field variant="outlined"><input type="text" inputmode="decimal" .value=${e.f1pct} @input=${ev => { e.f1pct = ev.target.value; }}><span slot="suffix">%</span></m3e-form-field>
          <p class="meta">${sem(t('v7.pr.credito_ajuda', { pct: traduzirValor(L._fmtPctPWA(c.f1Pct)) }))}</p>` : ''}</div>
      <div class="ps-faixa"><h3>${sem(t('v7.pr.reserva_h'))}</h3>
        ${this._seletor(sem(t('organizador.faixa_modo_reserva')), e.reservaAuto, sem(t('geral.desligada')), sem(t('geral.automatica')), a => { e.reservaAuto = a; this._att(); })}
        ${e.reservaAuto ? html`<p class="meta">${sem(t('v7.pr.reserva_ajuda', { cota: fmt2(c.precoCota) }))}</p>` : ''}</div>
      <div class="ps-faixa"><h3>${sem(t('v7.pr.pix_h'))}</h3><p class="meta">${sem(t('v7.pr.pix_ajuda'))}</p></div>
      ${this.faixasMsg ? html`<div class="erro" role="alert"><span>${this.faixasMsg}</span></div>` : ''}
      <button type="button" class="la-btn ouro" @click=${() => this._salvarDivisao()}><m3e-icon name="save"></m3e-icon>${sem(t('geral.salvar'))}</button>`;
  }

  async _aplicarReservas() {
    aviso(sem(t('geral.carregando_pontos')));
    const { data, error } = await sb.rpc('rpc_aplicar_reservas_pendentes_bolao', { p_bolao_id: this.bolaoId });
    if (error) { aviso(sem(t('organizador.erro_aplicar_reservas', { msg: error.message }))); return; }
    const itens = data || [];
    if (!itens.length) { aviso(sem(t('organizador.nenhuma_reserva_pendente'))); return; }
    const total = itens.reduce((a, i) => a + Number(i.valor_aplicado || 0), 0);
    aviso('✓ ' + sem(t('organizador.reservas_aplicadas_resumo', { n: itens.length, valor: traduzirValor(total.toLocaleString('pt-BR', { minimumFractionDigits: 2 })) })));
    this._carregar();
  }

  _rotuloRodada(r) { return r ? (r.semana || (R().loterianome(r.loteria) + ' — ' + r.concurso)) : null; }

  _seletor(rotulo, auto, rotDesl, rotAuto, aoMudar) {
    return html`<div class="ps-seletor"><span>${rotulo}</span>
      <m3e-segmented-button @click=${ev => { const s = ev.target.closest('m3e-button-segment'); if (s) aoMudar(s.getAttribute('value') === 'auto'); }}>
        <m3e-button-segment value="manual" ?checked=${!auto}>${rotDesl}</m3e-button-segment>
        <m3e-button-segment value="auto" ?checked=${auto}>${rotAuto}</m3e-button-segment></m3e-segmented-button></div>`;
  }

  _faixas() {
    const L = R(), c = this.c, e = this.e;
    const moeda = (valor, aoMudar, travado) => html`<m3e-form-field variant="outlined" class=${travado ? 'travado' : ''}><span slot="prefix">R$</span>
      <input type="text" inputmode="decimal" .value=${valor} ?disabled=${travado} title=${travado ? sem(t('organizador.de_automatico')) : ''} @input=${ev => aoMudar && aoMudar(ev.target.value)}></m3e-form-field>`;
    const f2de = c.f1Res ? fmt2(Number(c.f1Res.teto_total || 0) + 0.01) : null;
    const f3de = fmt2((parseMoedaBRL(e.f2ate) || c.f2Teto) + 0.01);
    const linha = (titulo, seletor, de, ateRot, ate) => html`<div class="ps-faixa"><h3>${titulo}</h3>${seletor || ''}
      <div class="ij-linha"><div><span class="rotulo-campo">${sem(t('geral.de'))}</span>${de}</div><div><span class="rotulo-campo">${ateRot}</span>${ate}</div></div></div>`;
    const exemplos = L._calcExemplosFaixasPWA(L._faixa1PorCotaEstimada(c.f1Pct, c.precoCota), c.f2Teto, c.precoCota, c.reservaAuto);
    const brl = v => traduzirValor(Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 2 }));
    return html`
      <p class="meta">${sem(t('organizador.faixas_ajuda'))}</p>
      ${linha(sem(t('organizador.faixa1_titulo_curto')), this._seletor(sem(t('organizador.faixa_modo_credito')), c.creditoAuto, sem(t('geral.desligado')), sem(t('geral.automatico')), a => this._creditoAuto(a)),
        moeda(e.f1de, v => { e.f1de = v; }), sem(t('organizador.faixa1_pct_label')),
        html`<m3e-form-field variant="outlined"><input type="text" inputmode="decimal" .value=${e.f1pct} @input=${ev => { e.f1pct = ev.target.value; }}><span slot="suffix">%</span></m3e-form-field>`)}
      ${c.f1Res ? html`<p class="meta">${sem(t('organizador.faixa1_pct_dica', { creditado: L._bMoney(c.f1Res.creditado), teto: L._bMoney(c.f1Res.teto_total), pct: traduzirValor(L._fmtPctPWA(c.f1Pct)) }))}</p>` : ''}
      ${linha(sem(t('organizador.faixa2_titulo_curto')), this._seletor(sem(t('organizador.faixa_modo_reserva')), e.reservaAuto, sem(t('geral.desligada')), sem(t('geral.automatica')), a => { e.reservaAuto = a; this._att(); }),
        f2de ? moeda(f2de, null, true) : html`<m3e-form-field variant="outlined" class="travado"><input type="text" disabled .value=${sem(t('organizador.faixa2_de_apos_f1'))}></m3e-form-field>`,
        sem(t('geral.ate')), moeda(e.f2ate, v => { e.f2ate = v; this._att(); }))}
      ${linha(sem(t('organizador.faixa3_titulo_curto')), null, moeda(f3de, null, true), sem(t('geral.ate')), moeda(e.f3ate, v => { e.f3ate = v; }))}
      <p class="meta">${sem(t('organizador.de_automatico'))}</p>
      <button type="button" class="la-btn texto" @click=${() => { this.exemplo = !this.exemplo; this._att(); }}>${sem(t(this.exemplo ? 'organizador.faixas_ler_menos' : 'organizador.faixas_ver_exemplo'))}</button>
      ${this.exemplo ? html`<div class="ps-exemplo">
        <p class="meta">${sem(t('organizador.faixas_exemplo_titulo_dinamico', { pct: traduzirValor(L._fmtPctPWA(c.f1Pct)), faixa1: brl(L._faixa1PorCotaEstimada(c.f1Pct, c.precoCota)), faixa2: brl(c.f2Teto), cota: brl(c.precoCota) }))}</p>
        ${exemplos.map(x => html`<b>${sem(x.titulo)}</b><p class="ps-notif">${x.notif}</p>`)}
        <p class="meta">${sem(t('organizador.faixas_exemplo_rodape'))}</p></div>` : ''}
      ${this.faixasMsg ? html`<div class="erro" role="alert"><span>${this.faixasMsg}</span></div>` : ''}
      <button type="button" class="la-btn ouro" @click=${() => this._salvarFaixas()}><m3e-icon name="save"></m3e-icon>${sem(t('geral.salvar'))}</button>`;
  }

  render() {
    const cab = html`<header class="cabeca">
      <m3e-icon-button aria-label=${t('geral.voltar')} @click=${() => (history.length > 1 ? history.back() : ir('/organizador/bolao/' + this.bolaoId))}><m3e-icon name="arrow_back"></m3e-icon></m3e-icon-button>
      ${iconeCab('trophy')}<div class="cabeca-txt"><h1>${sem(t('boloes.premio_saldo_titulo'))}</h1>${this.c ? html`<p class="meta">${this.c.nome}</p>` : ''}</div></header>`;
    if (this.falha) return html`<div class="tela">${cab}<div class="erro" role="alert"><span>${this.falha}</span></div>
      <button type="button" class="la-btn ouro" @click=${() => this._carregar()}>${sem(t('geral.tentar_de_novo'))}</button></div>`;
    if (!this.c) return html`<div class="centro"><m3e-loading-indicator aria-label=${t('geral.carregando_pontos')}></m3e-loading-indicator></div>`;
    const L = R(), c = this.c, m = L._bMoney;
    const reserva = c.todos.reduce((a, p) => a + Number(p.valor_reservado_proximo_bolao || 0), 0), pix = c.todos.reduce((a, p) => a + Number(p.valor_pix_premio || 0), 0);
    return html`
      <div class="tela premio-saldo">
        ${cab}
        <div class="solto em-colunas ps-colunas" style=${colunas(c.todos.length ? 5 : 4, 3)}>
        <section class="painel">
          <dl class="linhas">
            <dt>${sem(t('boloes.apurado'))}</dt><dd>${m(c.apurado)}</dd>
            <dt>${sem(t('boloes.ja_creditado'))}</dt><dd class="fraco">${m(c.jaCred)}</dd>
            <dt>${sem(t('boloes.disponivel_creditar'))}</dt><dd class=${c.disponivel > 0 ? 'destaque ok' : 'fraco'}>${m(c.disponivel)}</dd>
            <dt>${sem(t('organizador.total_reservado'))}</dt><dd>${m(reserva)}</dd>
            <dt>${sem(t('organizador.total_pix_pendente'))}</dt><dd class="warn">${m(pix)}</dd>
          </dl>
          <m3e-form-field variant="outlined"><label slot="label">${sem(t('boloes.rodada_opcional'))}</label>
            <select .value=${this.rodada} @change=${ev => { this.rodada = ev.target.value; }}><option value="">${sem(t('boloes.rodada_nao_especificada'))}</option>
              ${c.rodadas.map((r, i) => html`<option value=${String(i)}>${this._rotuloRodada(r)}</option>`)}</select></m3e-form-field>
          <div class="ps-valor">
            <m3e-form-field variant="outlined"><label slot="label">${sem(t('boloes.valor_a_creditar'))}</label><span slot="prefix">R$</span>
              <input type="text" inputmode="decimal" placeholder=${decimal(0, 2)} .value=${this.valor} @input=${ev => { this.valor = ev.target.value; this._att(); }}></m3e-form-field>
            <button type="button" class="la-btn" ?disabled=${!(c.disponivel > 0)} @click=${() => { this.valor = fmt2(c.disponivel); this._att(); }}>${sem(t('boloes.usar_tudo'))}</button>
          </div>
          ${this._previa()}
          ${this.erro ? html`<div class="erro" role="alert"><span>${this.erro}</span></div>` : ''}
          <button type="button" class="la-btn ouro" ?disabled=${this.ocupado} @click=${() => this._creditar()}><m3e-icon name="check_circle"></m3e-icon>${sem(t('boloes.creditar'))}</button>
        </section>

        <section class="painel">
          <h2><m3e-icon name="savings"></m3e-icon>${sem(t('boloes.deposito_titulo'))}</h2>
          <p class="meta">${sem(t('boloes.deposito_ajuda'))}</p>
          <m3e-form-field variant="outlined"><label slot="label">${sem(t('boloes.deposito_valor'))}</label><span slot="prefix">R$</span>
            <input type="text" inputmode="decimal" placeholder=${decimal(0, 2)} .value=${this.depValor} @input=${ev => { this.depValor = ev.target.value; }}></m3e-form-field>
          <m3e-form-field variant="outlined"><label slot="label">${sem(t('boloes.deposito_descricao'))}</label>
            <input type="text" maxlength="120" .value=${this.depDesc} @input=${ev => { this.depDesc = ev.target.value; }}></m3e-form-field>
          ${this.depErro ? html`<div class="erro" role="alert"><span>${this.depErro}</span></div>` : ''}
          <button type="button" class="la-btn ouro" ?disabled=${this.ocupado} @click=${() => this._depositar()}><m3e-icon name="check_circle"></m3e-icon>${sem(t('boloes.deposito_btn'))}</button>
          <h3>${sem(t('boloes.deposito_historico'))}</h3>
          ${c.depositos.length ? html`<dl class="linhas">${c.depositos.map(d => html`<dt>${dataHora(d.criado_em)}${d.descricao ? ' · ' + d.descricao : ''}</dt><dd class="ok">${m(d.valor)}</dd>`)}</dl>`
            : html`<div class="vazio"><m3e-icon name="info"></m3e-icon><span>${sem(t('boloes.deposito_nenhum'))}</span></div>`}
        </section>

        ${c.regra >= 2 ? html`<section class="painel">
          <h2><m3e-icon name="tune"></m3e-icon>${sem(t('v7.pr.titulo'))}</h2>${this._divisao()}</section>` : html`<section class="painel">
          <div class="ps-cab-faixas"><h2><m3e-icon name="tune"></m3e-icon>${sem(t('organizador.faixas_titulo'))}</h2>
            <m3e-switch ?checked=${c.faixasAtivas} @change=${ev => this._alternarFaixas(ev.target.checked)}></m3e-switch></div>
          ${c.faixasAtivas ? this._faixas() : html`<p class="meta">${sem(t('organizador.faixas_desligadas_nota'))}</p>
            ${this._seletor(sem(t('organizador.faixa_modo_credito')), c.creditoAuto, sem(t('geral.desligado')), sem(t('geral.automatico')), a => this._creditoAuto(a))}`}
        </section>`}

        ${c.todos.length ? html`<section class="painel">
          <h2><m3e-icon name="pending_actions"></m3e-icon>${sem(t('organizador.reserva_pix_pendentes_titulo'))}</h2>
          <dl class="linhas">${c.todos.map(p => html`<dt>${p.nome}</dt><dd><span class="ps-reserva">${m(p.valor_reservado_proximo_bolao || 0)}</span> · <span class="warn">PIX ${m(p.valor_pix_premio || 0)}</span></dd>`)}</dl>
          <button type="button" class="la-btn texto" @click=${() => this._aplicarReservas()}><m3e-icon name="published_with_changes"></m3e-icon>${sem(t('organizador.aplicar_reservas_titulo'))}</button>
        </section>` : ''}

        <section class="painel">
          <h2><m3e-icon name="history"></m3e-icon>${sem(t('boloes.historico_creditos'))}</h2>
          ${c.historico.length ? html`<dl class="linhas">${c.historico.map(h => html`<dt>${dataHora(h.criado_em)}${h.rodada ? ' · ' + h.rodada : ''} · ${h.participantes_pagos} pago(s)</dt><dd class="ok">${m(h.valor)}</dd>`)}</dl>`
            : html`<div class="vazio"><m3e-icon name="info"></m3e-icon><span>${sem(t('boloes.nenhum_credito_registrado'))}</span></div>`}
        </section></div>
      </div>`;
  }
}
customElements.define('la-premio-saldo', LaPremioSaldo);
