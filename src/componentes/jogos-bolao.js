import { logoLoteria } from '../lib/jogos.js';
import { puro } from '../lib/texto.js';
import { LitElement, html } from 'lit';
import { t, idiomaAtual, traduzirValor, moeda, decimal } from '../lib/i18n.js';
import { dataTela } from '../lib/datas.js';
import { sb, rpc } from '../lib/supabase.js';
import { aviso, confirmar, pedirMotivo } from '../lib/avisos.js';
import { nomeLoteria, ordemVolante } from '../lib/loterias.js';
import { estiloLot, R, regras } from '../lib/jogos.js';
import { base } from '../telas/agenda.js';
import { fracaoCotas } from '../lib/premio-jogo.js';
import { simbolosJogo, legendaSimbolos, TEIMOSINHA } from '../lib/simbolos.js';

// Aba Jogos do bolão, com o conteúdo do app ativo (_secaoBilhetesHtml, _secaoJogosPorLoteriaHtml, renderJogo):
// bilhetes (fotos/PDF) · legenda Ativo/Finalizado/Premiado · um bloco por loteria com "Se ganhar na X — sorteio de
// <dia>" e a parte estimada da pessoa · filtro Todos | Premiados · cada jogo com as dezenas, os acertos destacados,
// trevos/bola extra, situação e o valor quando premiado · loterias sem jogo vigente recolhidas no fim.
const DIAS = { megasena: [2, 4, 0], lotofacil: [1, 2, 3, 4, 5, 0], quina: [1, 2, 3, 4, 5, 0], lotomania: [1, 3, 5], duplasena: [1, 3, 5],
  diasorte: [1, 2, 3, 4, 5, 0], supersete: [1, 3, 5], timemania: [2, 4, 0], maismilionaria: [3, 5], powerball: [1, 3, 6], megamillions: [2, 5] };
let cachePremios = null, cacheEm = 0;

async function premiosEstimados() {
  if (cachePremios && Date.now() - cacheEm < 5 * 60 * 1000) return cachePremios;
  const mapa = {};
  const [br, us] = await Promise.all([sb.from('resultados').select('loteria,dados'), sb.from('us_jackpots').select('loteria,jackpot,cash')]);
  (br.data || []).forEach(r => { const v = r.dados && r.dados.valorEstimadoProximoConcurso; if (v) mapa[r.loteria] = 'R$\u00a0' + Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 2 }); });
  (us.data || []).forEach(r => { mapa[r.loteria] = r.jackpot || null; });
  cachePremios = mapa; cacheEm = Date.now();
  return mapa;
}

// Mesma fórmula do ativo (_calcPremioProporcional): desconta a organização e divide pelas cotas pagas. `fracao` é a do jogo que é
// cota de bolão da Caixa: se ele ganhar, só minhas ÷ total do prêmio entra no bolão (24/12/2026: a estimativa usava o prêmio cheio).
function parteEstimada(estimativa, info, fracao) {
  if (!estimativa || info.pct_cota == null) return null;
  const bruto = (fracao ? fracao.minhas / fracao.total : 1) * parseFloat(String(estimativa).replace(/[^\d,]/g, '').replace(/\./g, '').replace(',', '.'));
  if (isNaN(bruto)) return null;
  let liquido = bruto;
  if (info.tipo_organizacao === 'percentual') liquido = bruto * (1 - (info.admin_percentual_premio == null ? 10 : Number(info.admin_percentual_premio)) / 100);
  else if (info.tipo_organizacao === 'fixo' && info.valor_fixo_organizacao) liquido = Math.max(0, bruto - Number(info.valor_fixo_organizacao));
  return info.cotas_pagas_total ? liquido * (Number(info.cotas || 0) / Number(info.cotas_pagas_total)) : liquido * (Number(info.pct_cota) / 100);
}

function rotuloSeGanhar(l, prox) {
  const dias = DIAS[l];
  if (!dias) return t('boloes.se_ganhar_na', { nome: nomeLoteria(l) });
  // A data OFICIAL do próximo concurso manda: a Caixa antecipa e adia sorteios (o de domingo feito no sábado 19/12/2026 aparecia
  // como "domingo"). Sem ela, vale a tabela de dias da semana.
  const agora = new Date(), hoje0 = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate());
  if (prox instanceof Date && !isNaN(prox) && prox >= hoje0) return t('boloes.se_ganhar_na_dia', { nome: nomeLoteria(l), dia: t('geral.dia_semana_' + prox.getDay()) });
  const hoje = new Date().getDay();
  let alvo = hoje;
  if (!dias.includes(hoje)) for (let i = 1; i <= 7; i++) { const d = (hoje + i) % 7; if (dias.includes(d)) { alvo = d; break; } }
  return t('boloes.se_ganhar_na_dia', { nome: nomeLoteria(l), dia: t('geral.dia_semana_' + alvo) });
}

// A quais jogos o quadro "Se ganhar na…" se refere (pedido de 28/12/2026): "1 jogo individual", "Bolão da Caixa: 9 jogos, cota 1 de 5".
// Só aparece quando há cota da Caixa: sem ela, o quadro é um só por loteria. Conta os do concurso vigente mais próximo (na teimosinha, o
// mesmo jogo tem uma linha por concurso).
const MAX_QUADROS = 8; // acima disso, os bolões da Caixa de cota igual ficam num quadro só ("12 bolões da Caixa: 60 jogos, cota 1 de 4")
function rotuloJogos(lista, f, bilheteDe) {
  const conc = j => parseInt(j.concurso, 10) || 0, prox = lista.reduce((m, j) => Math.min(m, conc(j)), Infinity), vale = lista.filter(j => conc(j) === prox);
  const num = v => v.toLocaleString(idiomaAtual()), n = vale.length;
  if (!f) return t(n === 1 ? 'v7.cota.q_individual' : 'v7.cota.q_individuais', { n: num(n) });
  const jogos = t(n === 1 ? 'v7.cota.q_jogo' : 'v7.cota.q_jogos', { n: num(n) });
  const cota = t(f.minhas === 1 ? 'v7.cota.q_cota' : 'v7.cota.q_cotas', { jogos, minhas: f.minhas, total: f.total });
  const bilhetes = new Set(vale.map(bilheteDe));
  if (bilhetes.has(undefined)) return cota; // jogo sem o bilhete dele guardado: não dá para dizer quantos bolões são
  return t(bilhetes.size === 1 ? 'v7.cota.q_bolao' : 'v7.cota.q_boloes', { n: num(bilhetes.size), cota });
}

const brl = v => moeda(Number(v || 0));

function bola(n, acertou, extra) { return html`<span class="la-bola ${acertou ? 'acerto' : ''} ${extra || ''}">${String(n).padStart(2, '0')}</span>`; }

// Mês da Sorte / Time do Coração do jogo (_mesTimeCorRotulo do celular): o NOME (o banco guarda o número do mês e o
// índice do time) e marcado quando bateu com o sorteado — eles também premiam.
function mesTime(l, ex, j) {
  if (ex.mes == null && ex.time == null) return '';
  const L = R(); if (!L) return '';
  const rotulo = ex.mes != null ? (L.MESES_PWA[Number(ex.mes) - 1] || ex.mes) : (L.LA_TIMEMANIA_TIMES[Number(ex.time)] || ('Time #' + ex.time));
  const sorteadoNome = j && (j.status === 'sorteado' || j.provisorio) ? (ex.mes != null ? j.mesSorteado : j.timeSorteado) : null;
  const bateu = sorteadoNome != null && String(sorteadoNome).trim().toLowerCase() === String(rotulo).trim().toLowerCase();
  return html`<span class="la-selo ${bateu ? 'ok' : ''}">${rotulo}</span>`;
}
// Dupla Sena: os dois sorteios (_duplaSorteios — o 1º e o 2º podem vir juntos em 12 dezenas).
function duplaSorteios(j) {
  if (!j || j.loteria !== 'duplasena' || (j.status !== 'sorteado' && !j.provisorio)) return null;
  let d1 = j.dezenasSorteadas || null, d2 = j.dezenasSorteadas2 || null;
  if (d1 && !(d2 && d2.length) && d1.length === 12) { d2 = d1.slice(6); d1 = d1.slice(0, 6); }
  return d1 && d1.length && d2 && d2.length ? { d1: d1.map(Number), d2: d2.map(Number) } : null;
}
// Quantas dezenas o jogo tem, para o acabamento.css dividir de 10 em 10 quando não cabem em uma linha (17 ou mais: sempre).
const porLinha = j => { const n = (j.numeros || []).length; return '--n:' + (n > 16 ? 99 : n); };
const pilulaAcertos = (n, um, varios) => html`<span class="pilula-acertos">${n} ${t(n === 1 ? um : varios)}</span>`;

/** Um jogo (renderJogo do celular): dezenas com acertos (Dupla Sena em 2 linhas), trevos, bola extra, mês/time, situação,
 *  linha "Acertos" (com trevos e bola extra, que mudam o prêmio), valor premiado e "Vinculado em". Usado em várias telas.
 *  À direita, a lixeira do organizador e, embaixo dela, os símbolos de Surpresinha e Teimosinha (30/12/2026). */
export function jogoHtml(j, i, lixeira = '') {
  const sorteado = j.status === 'sorteado' || j.provisorio === true;
  const sorteadas = sorteado && j.dezenasSorteadas ? new Set(j.dezenasSorteadas.map(Number)) : null;
  const trevosS = sorteado && j.trevosSorteados ? new Set(j.trevosSorteados.map(Number)) : null;
  const extraS = sorteado && j.bolaExtraSorteada != null ? Number(j.bolaExtraSorteada) : null;
  const extras = j.extras || {}, ds = duplaSorteios(j);
  const acertos = sorteadas ? (j.numeros || []).filter(n => sorteadas.has(Number(n))).length : null;
  const aguarda = j.status === 'vigente' && !!extras.aguarda_bilhete; // vinculado sem bilhete ainda (o custo entra com o bilhete)
  const situacao = j.premiado ? ['premiado', 'trophy', t('jogo.legenda_premiado')] : aguarda ? ['aguardando', 'hourglass_top', t('v7.jogo.aguardando_bilhete')] : j.status === 'vigente' ? ['ativo', 'circle', t('jogo.legenda_ativo')] : ['finalizado', 'check_circle', t('jogo.legenda_finalizado')];
  const nt = trevosS && j.trevos && j.trevos.length ? j.trevos.filter(x => trevosS.has(Number(x))).length : null;
  const extraBateu = extraS != null && extras.extra != null && Number(extras.extra) === extraS;
  const adicionais = html`${nt != null ? html` + <span class="pilula-acertos trevo">${nt} ${t(nt === 1 ? 'jogo.trevo_um' : 'jogo.trevo_varios')}</span>` : ''}${extraBateu ? html` + <span class="pilula-acertos extra">${t('jogo.bola_extra_acertou')}</span>` : ''}`;
  const linhaDupla = arr => { const st = new Set(arr); return html`<div class="bolas">${(j.numeros || []).map(n => bola(n, st.has(Number(n))))}</div>`; };
  const conta = arr => { const st = new Set(arr); return (j.numeros || []).filter(n => st.has(Number(n))).length; };
  return html`
    <div class="jogo ${situacao[0]}" style=${porLinha(j)}>
      <span class="jogo-n">${i + 1}.</span>
      ${ds ? html`<div class="jogo-dupla"><small class="meta">${t('resultado.primeiro_sorteio')}</small>${linhaDupla(ds.d1)}<small class="meta">${t('resultado.segundo_sorteio')}</small>${linhaDupla(ds.d2)}</div>`
        : html`<div class="bolas">${ordemVolante(j.loteria, j.numeros).map(n => bola(n, sorteadas && sorteadas.has(Number(n))))}
        ${j.trevos && j.trevos.length ? html`<span class="bolas-grupo"><span class="meta">${t('jogo.trevo_abrev')}</span>${j.trevos.map(n => bola(n, trevosS && trevosS.has(Number(n)), 'trevo'))}</span>` : ''}
        ${extras.extra != null ? html`<span class="bolas-grupo"><span class="meta">+</span>${bola(extras.extra, extraBateu, 'extra')}</span>` : ''}
        ${mesTime(j.loteria, extras, j)}
      </div>`}
      <span class="jogo-sit" title=${situacao[2]}><m3e-icon name=${situacao[1]}></m3e-icon>${acertos != null && !ds ? html`<b class="num">${acertos}</b>` : ''}</span>
      <div class="jogo-info">
      ${ds ? html`<div class="jogo-acertos">${t('resultado.primeiro_sorteio')} — ${t('jogo.acertos_label')} ${pilulaAcertos(conta(ds.d1), 'jogo.numero_um', 'jogo.numero_varios')}</div>
        <div class="jogo-acertos">${t('resultado.segundo_sorteio')} — ${t('jogo.acertos_label')} ${pilulaAcertos(conta(ds.d2), 'jogo.numero_um', 'jogo.numero_varios')}</div>`
        : acertos != null ? html`<div class="jogo-acertos">${t('jogo.acertos_label')} ${pilulaAcertos(acertos, 'jogo.numero_um', 'jogo.numero_varios')}${adicionais}</div>` : ''}
      ${j.premiado ? html`<div class="jogo-premio">${j.dataSorteio ? html`<span class="meta">${dataTela(j.dataSorteio)}</span>` : ''}<b><m3e-icon name="trophy"></m3e-icon>${brl(j.valor)}</b></div>` : ''}
      ${aguarda ? html`<span class="la-selo alerta" title=${t('v7.jogo.aguardando_bilhete_tt')}><m3e-icon name="hourglass_top"></m3e-icon>${t('v7.jogo.aguardando_bilhete')}</span>` : ''}
      ${vinculadoEm(j.vinculadoEm)}
      </div>
      <div class="jogo-lado">${lixeira}${simbolosJogo(j)}</div>
    </div>`;
}

// "Vinculado em DD/MM/AAAA HH:MM" (_vincEmHtml do celular).
function vinculadoEm(iso) {
  if (!iso) return '';
  const d = new Date(iso); if (isNaN(d)) return '';
  const q = d.toLocaleDateString(idiomaAtual()) + ' ' + d.toLocaleTimeString(idiomaAtual(), { hour: '2-digit', minute: '2-digit' });
  return html`<div class="jogo-vinc meta">${t('jogo.vinculado_em', { quando: q })}</div>`;
}


class LaJogosBolao extends LitElement {
  static properties = { org: { type: Boolean }, bolaoId: { attribute: 'bolao-id' }, jogos: { attribute: false }, bilhetes: { attribute: false }, info: { attribute: false }, _excluidos: { state: true }, _premios: { state: true }, _prox: { state: true }, _filtro: { state: true }, _cotas: { state: true } };
  createRenderRoot() { return this; }
  constructor() { super(); this._filtro = {}; }
  connectedCallback() {
    super.connectedCallback(); this._carregarExcluidos(); premiosEstimados().then(p => { this._premios = p; }, () => { this._premios = {}; });
    base().then(b => { this._prox = b; }, () => {});
    // Nomes de meses/times e cores das loterias vêm das regras: redesenha quando carregarem (sem isso o mês e o time sumiam).
    if (!R()) regras().then(() => this.requestUpdate(), () => {});
  }

  _jogo(j, i) {
    return jogoHtml(j, i, this.org && j.id ? this._lixeira([j]) : '');
  }

  // Lixeira do organizador (_jbLixeiraHtml / _jbApagar do celular): apaga o jogo (e o espelho dele) com rpc_excluir_jogo e
  // devolve o custo ao saldo — só de jogo que já tinha bilhete (aguarda_bilhete nunca teve custo); a rodada sem jogo some.
  _lixeira(jogos) {
    if (!this.org || !jogos.length) return '';
    return html`<m3e-icon-button class="jogo-lixeira" aria-label=${t('organizador.jb_excluir')} title=${t('organizador.jb_excluir')} @click=${() => this._apagar(jogos)}><m3e-icon name="delete"></m3e-icon></m3e-icon-button>`;
  }

  // Exclusão com COMPLIANCE (pedido de 15/12/2026): em bolão com 2+ participantes o motivo é obrigatório, todos os
  // participantes recebem o jogo excluído e o motivo (aviso no app + notificação no celular) e tudo fica no registro
  // "Jogos excluídos" (data, hora, quem e motivo), que todos podem consultar. O custo do jogo que já tinha bilhete volta
  // ao saldo; o bilhete some junto quando não sobra nenhum jogo dele no bolão (rpc_excluir_jogos_bolao).
  _resumo(jogos) {
    const dois = n => String(n).padStart(2, '0'), por = {};
    for (const j of jogos) { const k = nomeLoteria(j.loteria) + ' — ' + t('v7.aviso.concurso', { n: j.concurso }); (por[k] = por[k] || []).push(ordemVolante(j.loteria, (j.numeros || []).slice().sort((a, b) => a - b)).map(dois).join(' ') + (j.trevos && j.trevos.length ? ' + ' + t('jogo.trevo_abrev') + ' ' + j.trevos.map(dois).join(' ') : '')); }
    return Object.entries(por).map(([k, v]) => k + '\n' + v.map((x, i) => (i + 1) + ') ' + x).join('\n')).join('\n\n');
  }
  async _excluirComMotivo(jogos, modo) {
    const L = R();
    const n = await sb.rpc('rpc_bolao_participantes_ativos', { p_bolao_id: this.bolaoId }).then(r => Number(r.data) || 0, () => 0);
    const obrig = n >= 2, resumo = this._resumo(jogos);
    const motivo = await pedirMotivo({
      titulo: t(modo === 'rodada' ? 'v7.exc.titulo_rodada' : 'v7.exc.titulo'), resumo, obrigatorio: obrig,
      explicacao: t(obrig ? 'v7.exc.explica_obrig' : 'v7.exc.explica_opc', { n }),
      rotuloConfirmar: t(modo === 'rodada' ? 'v7.fx.btn_excluir_rodada_inteira' : 'organizador.jb_excluir')
    });
    if (motivo === null) return;
    const custos = {}, rodadas = {};
    for (const j of jogos) {
      const cfg = L.LOTERIA_CFG_PWA[j.loteria];
      const fc = fracaoCotas(j); // cota de bolão da Caixa: custo = preço cheio × minhas ÷ total
      const v = j.extras && j.extras.aguarda_bilhete ? 0 : L._calcCustoJogoPWA(j.loteria, cfg && cfg.superSete ? 7 : (j.numeros || []).length) * (fc ? fc.minhas / fc.total : 1);
      custos[j.id] = v;
      const k = j.loteria + '|' + j.concurso; (rodadas[k] = rodadas[k] || { loteria: j.loteria, concurso: j.concurso, v: 0 }).v += v;
    }
    try {
      const { data, error } = await sb.rpc('rpc_excluir_jogos_bolao', { p_bolao_id: this.bolaoId, p_jogo_ids: jogos.map(j => j.id), p_motivo: motivo, p_custos: custos, p_modo: modo === 'rodada' ? 'rodada' : 'excluir' });
      if (error) throw error;
      // custo de volta ao saldo: a rodada inteira sai; jogo avulso tira o custo dele (e a rodada vazia some)
      for (const k in rodadas) {
        const r = rodadas[k], conc = r.concurso == null || r.concurso === '' ? null : Number(r.concurso);
        if (modo === 'rodada') { const d = await sb.from('bolao_concursos').delete().eq('bolao_id', this.bolaoId).eq('loteria', r.loteria).eq('concurso_ref', conc); if (d.error) throw d.error; }
        else await this._ajustarRodada(r.loteria, conc, r.v);
      }
      if (obrig) sb.rpc('rpc_admin_enviar_push', { p_modo: 'bolao', p_bolao_id: this.bolaoId, p_participante_user_id: null, p_titulo: t('v7.exc.push_titulo'), p_corpo: t('v7.exc.push_corpo', { motivo }) + '\n' + resumo }).then(() => {}, () => {});
      aviso('✓ ' + t(modo === 'rodada' ? 'v7.fx.rodada_excluida_toast' : 'organizador.jb_excluido') + (data && data.avisados ? ' · ' + t('v7.exc.avisados', { n: data.avisados }) : '') + (data && data.bilhetes_removidos ? ' · ' + t('v7.exc.bilhetes_removidos', { n: data.bilhetes_removidos }) : ''));
    } catch (e) { aviso(/MOTIVO_OBRIGATORIO/.test((e && e.message) || '') ? t('v7.exc.motivo_obrig') : t('organizador.jb_erro', { msg: (e && e.message) || String(e) })); }
    this._excluidos = null;
    this.dispatchEvent(new CustomEvent('recarregar', { bubbles: true, composed: true }));
  }

  // O servidor exclui a Aposta espelho junto com o jogo dela (espelho_of): ela entra no resumo que todos recebem e o custo dela
  // também volta ao saldo (antes só o do jogo principal voltava).
  async _apagar(jogos) {
    try {
      const ids = jogos.map(j => j.id).filter(Boolean);
      const { data, error } = await sb.from('jogos').select('id,loteria,concurso_ref,numeros,trevos,extras').eq('bolao_id', this.bolaoId).in('espelho_of', ids).is('deleted_at', null);
      if (error) throw error;
      jogos = [...jogos, ...(data || []).filter(e => !ids.includes(e.id)).map(e => ({ ...e, concurso: e.concurso_ref }))];
    } catch (e) { aviso(t('organizador.jb_erro', { msg: (e && e.message) || String(e) })); return; }
    await this._excluirComMotivo(jogos, 'excluir');
  }

  // Organizador apaga um bilhete (foto/PDF): mesma regra de motivo, aviso e registro.
  async _excluirBilhete(id) {
    const n = await sb.rpc('rpc_bolao_participantes_ativos', { p_bolao_id: this.bolaoId }).then(r => Number(r.data) || 0, () => 0);
    const obrig = n >= 2;
    const motivo = await pedirMotivo({ titulo: t('v7.exc.titulo_bilhete'), explicacao: t(obrig ? 'v7.exc.explica_obrig' : 'v7.exc.explica_opc', { n }), obrigatorio: obrig, rotuloConfirmar: t('geral.remover') });
    if (motivo === null) return;
    const { error } = await sb.rpc('rpc_excluir_bilhete_bolao', { p_bilhete_id: id, p_motivo: motivo });
    if (error) { aviso(/MOTIVO_OBRIGATORIO/.test(error.message) ? t('v7.exc.motivo_obrig') : t('organizador.erro_excluir_bilhete', { msg: error.message })); return; }
    if (obrig) sb.rpc('rpc_admin_enviar_push', { p_modo: 'bolao', p_bolao_id: this.bolaoId, p_participante_user_id: null, p_titulo: t('v7.exc.push_titulo_bilhete'), p_corpo: t('v7.exc.push_corpo', { motivo }) }).then(() => {}, () => {});
    aviso(t('organizador.bilhete_excluido'));
    this.bilhetes = (this.bilhetes || []).filter(b => b.id !== id); this._excluidos = null;
    this.dispatchEvent(new CustomEvent('recarregar', { bubbles: true, composed: true }));
  }

  // Excluir a rodada inteira: os jogos do concurso saem do bolão e voltam a ser Jogos Salvos; a rodada some e o custo
  // dela volta ao saldo — com a mesma regra de motivo, aviso e registro.
  async _excluirRodada(loteria, concurso) {
    const jogos = (this.jogos || []).filter(j => j.loteria === loteria && String(j.concurso) === String(concurso) && j.id);
    if (!jogos.length) return;
    await this._excluirComMotivo(jogos, 'rodada');
  }

  // _jbAjustarRodada: tira o custo devolvido da rodada; sem nenhum jogo restante, a rodada sai do bolão.
  async _ajustarRodada(loteria, conc, custoRemovido) {
    let q = sb.from('bolao_concursos').select('id,custo').eq('bolao_id', this.bolaoId).eq('loteria', loteria);
    q = conc == null ? q.is('concurso_ref', null) : q.eq('concurso_ref', conc);
    const { data: linha } = await q.maybeSingle(); if (!linha) return;
    let qj = sb.from('jogos').select('id', { count: 'exact', head: true }).eq('bolao_id', this.bolaoId).eq('loteria', loteria).is('deleted_at', null);
    qj = conc == null ? qj.is('concurso_ref', null) : qj.eq('concurso_ref', conc);
    const { count } = await qj;
    if (!count) { await sb.from('bolao_concursos').delete().eq('id', linha.id); return; }
    await sb.from('bolao_concursos').update({ custo: Math.max(0, Math.round((Number(linha.custo || 0) - custoRemovido) * 100) / 100), updated_at: new Date().toISOString() }).eq('id', linha.id);
  }

  _bloco(l, jogos) {
    const est = this._premios && this._premios[l];
    // Uma estimativa para os jogos individuais vigentes (prêmio cheio) e uma para cada bolão da Caixa, isto é, cada bilhete em cota
    // (ex.: 1/39 do prêmio). Até 28/12/2026 era uma por fração, e dois bolões de cota igual pareciam um só.
    const vivos = jogos.filter(j => j.status === 'vigente'), emCota = vivos.filter(fracaoCotas), grupos = new Map();
    const bilheteDe = j => (this._cotas || {})[j.id], separar = new Set(emCota.map(bilheteDe)).size <= MAX_QUADROS;
    (vivos.length ? vivos : jogos).forEach(j => {
      const f = fracaoCotas(j), k = f ? f.minhas + '/' + f.total + (vivos.length && separar ? '|' + (bilheteDe(j) || '') : '') : '';
      if (!grupos.has(k)) grupos.set(k, { f, lista: [] }); grupos.get(k).lista.push(j);
    });
    const parte = f => f ? f.minhas / f.total : 2, pronto = !emCota.length || !this.bolaoId || this._cotas; // espera saber os bilhetes, para os quadros não mudarem na frente da pessoa
    const partes = est && pronto ? [...grupos.values()].sort((a, b) => parte(b.f) - parte(a.f)).map(({ f, lista }) => ({ f, valor: parteEstimada(est, this.info, f),
      jogos: emCota.length ? rotuloJogos(lista, f, bilheteDe) : '' })).filter(p => p.valor != null) : [];
    const filtro = this._filtro[l] || 'todos';
    const mostrar = filtro === 'premiados' ? jogos.filter(j => j.premiado) : jogos;
    return html`
      <section class="la-cartao bloco-loteria" style=${estiloLot(l)}>
        ${partes.map(p => html`
          <div class="parte-estimada"><m3e-icon name="trophy" aria-hidden="true"></m3e-icon><span class="pe2-rot">${rotuloSeGanhar(l, this._prox && this._prox[l] ? this._prox[l].proxData : null)}</span>
            <b class="num">${brl(p.valor)}</b>${p.jogos ? html`<span class="pe2-jogos">${p.jogos}</span>` : ''}
            <span class="pe2-txt">${p.f ? t('v7.cota.parte_estimada', { pct: decimal(this.info.pct_cota), estimativa: traduzirValor(est), minhas: p.f.minhas, total: p.f.total }) : t('boloes.sua_parte_estimada', { pct: decimal(this.info.pct_cota), estimativa: traduzirValor(est) })}</span></div>`)}
        <div class="bloco-cab"><h2>${logoLoteria(l) ? html`<span class="la-chip-lot g"><img src=${logoLoteria(l)} alt=${nomeLoteria(l)}></span>` : html`<m3e-icon name="casino"></m3e-icon>${nomeLoteria(l)}`}</h2><span class="bloco-qtd" title=${t('organizador.jogos_vinculados_agora_titulo')} aria-label=${jogos.length + ' · ' + t('organizador.jogos_vinculados_agora_titulo')}>${jogos.length}</span>
          <div class="la-abas" role="tablist">
            <button type="button" role="tab" aria-selected=${filtro === 'todos'} class=${filtro === 'todos' ? 'on' : ''} @click=${() => { this._filtro = { ...this._filtro, [l]: 'todos' }; }}>${t('geral.todos')}</button>
            <button type="button" role="tab" aria-selected=${filtro === 'premiados'} class=${filtro === 'premiados' ? 'on' : ''} @click=${() => { this._filtro = { ...this._filtro, [l]: 'premiados' }; }}>${t('geral.premiados')}</button>
          </div></div>
        ${this._lista(mostrar)}
      </section>`;
  }

  // Como o celular (renderJogosAgrupados): os concursos vigentes ficam à mostra e os já realizados vão para um grupo
  // recolhido "Concursos finalizados (N)" — senão um bolão com muitos concursos vira uma rolagem enorme. No filtro
  // "Premiados" fica tudo aberto (é justamente o que a pessoa quer ver).
  // Cópia de renderJogosAgrupados do celular 6.2.1 (o mesmo vale para o filtro Premiados, como _filtrarSecaoJogos):
  //  • a mesma aposta (assinatura = números, trevos e extras, sem o concurso) em 2+ concursos vigentes vira UMA família
  //    teimosinha: o jogo aparece uma vez, com a grade dos concursos e a situação de cada um (_renderFamiliaTeimosinha);
  //  • cada concurso da teimosinha vai para o lugar do seu status (o que já saiu vira finalizado); avulsos agrupados por concurso, com título
  //    "Loteria — Concurso N" (_renderGrupoJogos);
  //  • vigentes à mostra; finalizados num grupo recolhido "Concursos finalizados (N)".
  _lista(jogos) {
    const assin = j => { const e = j.extras || {}; return [j.loteria, JSON.stringify(j.numeros || []), JSON.stringify(j.trevos || null), e.mes || '', e.time || '', e.extra || '', JSON.stringify(e.ssCols || null)].join('§'); };
    const porAss = {}, ordemAss = [];
    jogos.forEach(j => { const k = assin(j); if (!porAss[k]) { porAss[k] = { loteria: j.loteria, numeros: j.numeros, trevos: j.trevos, extras: j.extras, concursos: [], porConcurso: {} }; ordemAss.push(k); }
      const f = porAss[k]; if (!f.porConcurso[j.concurso]) f.concursos.push(j.concurso); f.porConcurso[j.concurso] = j; });
    const teim = [], avulsos = [];
    ordemAss.forEach(k => { const f = porAss[k];
      if (f.concursos.length > 1) {
        // Igual ao celular 6.2.1 (renderJogosAgrupados): cada concurso da teimosinha vai para o lugar do SEU status. O concurso que
        // já saiu (com ou sem prêmio) sai do cartão da teimosinha e vira um concurso finalizado normal, com os acertos dele em
        // dourado e o número de acertos escrito. Na área principal ficam só os concursos ainda ativos; o cartão da teimosinha
        // continua enquanto restarem 2 ou mais; com 1 só, vira jogo avulso.
        const vigC = [];
        f.concursos.forEach(c => { const jr = f.porConcurso[c]; if (jr.status === 'vigente') vigC.push(c); else avulsos.push(jr); });
        if (vigC.length > 1) { const porC = {}; vigC.forEach(c => { porC[c] = f.porConcurso[c]; });
          teim.push({ ...f, tipo: 'teimosinha', status: 'vigente', concursos: vigC, porConcurso: porC, ordem: Math.max(...vigC.map(c => parseInt(c, 10) || 0)) }); }
        else if (vigC.length === 1) avulsos.push(f.porConcurso[vigC[0]]);
      } else avulsos.push(f.porConcurso[f.concursos[0]]);
    });
    const grupos = {}, ordemG = [];
    avulsos.forEach(j => { const k = j.loteria + '|' + j.concurso; if (!grupos[k]) { grupos[k] = { tipo: 'avulso', loteria: j.loteria, concurso: j.concurso, status: j.status, itens: [] }; ordemG.push(k); } grupos[k].itens.push(j); });
    const todos = ordemG.map(k => grupos[k]).concat(teim).sort((a, b) => (a.tipo === 'teimosinha' ? a.ordem : parseInt(a.concurso, 10)) > (b.tipo === 'teimosinha' ? b.ordem : parseInt(b.concurso, 10)) ? -1 : 1);
    const vig = todos.filter(x => x.status === 'vigente'), fin = todos.filter(x => x.status !== 'vigente');
    let n = 0;
    const desenhar = it => it.tipo === 'teimosinha' ? this._familia(it, n++) : html`<p class="grupo-concurso">${t('boloes.concurso_esc_loteria', { nome: nomeLoteria(it.loteria), n: it.concurso })}</p>
      <div class="lista-jogos">${it.itens.map((j, i) => this._jogo(j, i))}</div>
      ${this.org && it.status === 'vigente' ? html`<button type="button" class="jg-excluir-rodada" title=${t('v7.fx.title_excluir_rodada_devolve_saldo')} @click=${() => this._excluirRodada(it.loteria, it.concurso)}><m3e-icon name="delete"></m3e-icon>${puro(t('v7.fx.btn_excluir_rodada_inteira'))}</button>` : ''}`;
    return html`${vig.map(desenhar)}
      ${fin.length ? html`<details class="jogos-finalizados"><summary class="resumo-det">${t('boloes.concursos_finalizados_n', { n: fin.length })}</summary>${fin.map(desenhar)}</details>` : ''}`;
  }

  // _renderFamiliaTeimosinha do celular: o jogo uma vez (cor normal da loteria), a etiqueta "Teimosinha (N)" (Multi-Draw nas
  // americanas), a grade de concursos (até 4 por linha, do mais novo ao mais antigo) com a situação de cada um, e o prêmio
  // de cada concurso premiado.
  _familia(f, idx) {
    const e = f.extras || {}, conc = f.concursos.slice().sort((a, b) => parseInt(b, 10) - parseInt(a, 10));
    const sit = j => j.premiado ? html`<m3e-icon name="trophy" class="sit-premiado" title=${t('jogo.legenda_premiado')}></m3e-icon>`
      : j.status === 'sorteado' ? html`<m3e-icon name="check_circle" class="sit-finalizado" title=${t('jogo.status_sorteado_tt')}></m3e-icon>`
      : j.extras && j.extras.aguarda_bilhete ? html`<m3e-icon name="hourglass_top" class="sit-aguarda" title=${t('v7.jogo.aguardando_bilhete')}></m3e-icon>`
      : html`<i class="ponto-ok" title=${t('jogo.status_vigente_tt')}></i>`;
    const americana = f.loteria === 'powerball' || f.loteria === 'megamillions';
    const vig = conc.map(c => f.porConcurso[c]).filter(j => j.status === 'vigente' && j.id);
    return html`<div class="jogo teim-familia" style=${porLinha(f)}>
      <span class="jogo-n">${idx + 1}.</span>
      <div class="bolas">${ordemVolante(f.loteria, f.numeros).map(x => bola(x, false))}
        ${f.trevos && f.trevos.length ? html`<span class="bolas-grupo"><span class="meta">${t('jogo.trevo_abrev')}</span>${f.trevos.map(x => bola(x, false, 'trevo'))}</span>` : ''}
        ${e.extra != null ? html`<span class="bolas-grupo"><span class="meta">+</span>${bola(e.extra, false, 'extra')}</span>` : ''}
        ${mesTime(f.loteria, e, null)}</div>
      <div class="teim-dados">
      <span class="la-selo ouro">${americana ? html`<m3e-icon name="sync"></m3e-icon>` : TEIMOSINHA}${t(americana ? 'jogo.multidraw' : 'jogo.teimosinha')} (${f.concursos.length})</span>
      <div class="teim-grade">${conc.map(c => html`<span><b>${c}</b>${sit(f.porConcurso[c])}</span>`)}</div>
      ${conc.filter(c => f.porConcurso[c].premiado).map(c => { const j = f.porConcurso[c]; return html`<div class="teim-premio"><span class="meta">${c}${j.dataSorteio ? ' · ' + dataTela(j.dataSorteio) : ''}</span><b><m3e-icon name="trophy"></m3e-icon>${brl(j.valor)}</b></div>`; })}
      ${vinculadoEm(conc.map(c => f.porConcurso[c].vinculadoEm).filter(Boolean).sort()[0])}
      </div>
      <div class="jogo-lado">${this._lixeira(vig)}${simbolosJogo(vig[0] || f.porConcurso[conc[0]])}</div>
    </div>`;
  }

  // Registro de exclusões do bolão (compliance): todos os participantes veem data, hora, quem, o quê e o motivo.
  async _carregarExcluidos() {
    if (!this.bolaoId) return;
    const r = await sb.rpc('rpc_jogos_excluidos', { p_bolao_id: this.bolaoId }).then(x => x, () => null);
    this._excluidos = (r && !r.error && r.data) || [];
  }
  updated(m) { if (m.has('jogos') && this._excluidos === null) this._carregarExcluidos(); if (m.has('jogos')) this._carregarCotas(); }
  // Quais jogos em cota vieram no mesmo bilhete (cada bilhete é um bolão da Caixa). Só pergunta quando há cota; sem resposta, junta por fração.
  async _carregarCotas() {
    if (!this.bolaoId || !(this.jogos || []).some(j => j.status === 'vigente' && fracaoCotas(j))) return;
    const mapa = {}, bilhetes = await rpc('rpc_cotas_por_bilhete', { p_bolao_id: this.bolaoId }, 8000).catch(() => []);
    (bilhetes || []).forEach(b => (b.jogo_ids || []).forEach(id => { mapa[id] = b.bilhete_id; }));
    this._cotas = mapa;
  }
  _secaoExcluidos() {
    const lista = this._excluidos || [];
    if (!lista.length) return '';
    const dois = n => String(n).padStart(2, '0');
    const quando = d => new Date(d).toLocaleString(idiomaAtual(), { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    return html`<details class="la-cartao excluidos">
      <summary class="resumo-det"><m3e-icon name="history"></m3e-icon>${t('v7.exc.secao', { n: lista.length })}</summary>
      <p class="meta">${t('v7.exc.secao_desc')}</p>
      <ul class="exc-lista">${lista.map(e => html`<li>
        <div class="exc-cab"><b>${e.tipo === 'bilhete' ? t('v7.exc.tipo_bilhete') : nomeLoteria(e.loteria) + ' — ' + t('v7.aviso.concurso', { n: e.concurso_ref })}</b>
          <span class="la-selo ${e.tipo === 'rodada' ? 'alerta' : 'erro'}">${t('v7.exc.tipo_' + e.tipo)}</span></div>
        ${e.numeros && e.numeros.length ? html`<div class="exc-nums num">${ordemVolante(e.loteria, e.numeros.slice().sort((a, b) => a - b)).map(dois).join(' ')}${e.trevos && e.trevos.length ? ' + ' + t('jogo.trevo_abrev') + ' ' + e.trevos.map(dois).join(' ') : ''}</div>` : ''}
        <div class="exc-motivo"><m3e-icon name="chat"></m3e-icon><span>${e.motivo || t('v7.exc.sem_motivo')}</span></div>
        <small class="meta">${quando(e.excluido_em)} · ${e.excluido_por_nome || ''}${Number(e.custo_devolvido) > 0 ? ' · ' + t('v7.exc.devolvido', { valor: brl(e.custo_devolvido) }) : ''}${e.participantes_avisados ? ' · ' + t('v7.exc.avisados', { n: e.participantes_avisados }) : ''}</small>
        ${e.bilhete_url ? html`<a class="exc-bilhete" href=${e.bilhete_url} target="_blank" rel="noopener"><m3e-icon name="receipt_long"></m3e-icon>${t('v7.exc.ver_bilhete')}</a>` : ''}
      </li>`)}</ul></details>`;
  }

  render() {
    const jogos = this.jogos || [], bilhetes = this.bilhetes || [];
    const ordem = [], por = {};
    jogos.forEach(j => { if (!por[j.loteria]) { por[j.loteria] = []; ordem.push(j.loteria); } por[j.loteria].push(j); });
    const ativos = ordem.filter(l => por[l].some(j => j.status === 'vigente'));
    const semJogo = ordem.filter(l => !ativos.includes(l));
    return html`
      ${bilhetes.length ? html`
        <details class="la-cartao"><summary class="resumo-det"><m3e-icon name="attach_file"></m3e-icon>${t('boloes.bilhetes_n', { n: bilhetes.length })}</summary>
          <div class="grade-comprovantes">${bilhetes.map(b => html`<div class="bil-item">${/\.pdf(\?|$)/i.test(b.fotoUrl)
            ? html`<button type="button" class="comp-pdf" @click=${() => window.open(b.fotoUrl, '_blank', 'noopener')}><m3e-icon name="description"></m3e-icon><span>PDF</span></button>`
            : html`<img src=${b.fotoUrl} alt="" @click=${() => window.open(b.fotoUrl, '_blank', 'noopener')}>`}
            ${this.org && b.id ? html`<m3e-icon-button class="bil-excluir" aria-label=${t('geral.remover')} title=${t('geral.remover')} @click=${() => this._excluirBilhete(b.id)}><m3e-icon name="close"></m3e-icon></m3e-icon-button>` : ''}</div>`)}</div>
        </details>` : ''}
      ${jogos.length ? html`
        <div class="legenda-jogos"><span><i class="ponto-ok"></i>${t('jogo.legenda_ativo')}</span><span><m3e-icon name="check_circle"></m3e-icon>${t('jogo.legenda_finalizado')}</span>
          <span><m3e-icon name="trophy"></m3e-icon>${t('jogo.legenda_premiado')}</span>
          ${jogos.some(j => j.status === 'vigente' && j.extras && j.extras.aguarda_bilhete) ? html`<span><m3e-icon name="hourglass_top"></m3e-icon>${t('v7.jogo.aguardando_bilhete')}</span>` : ''}
          ${legendaSimbolos(jogos)}</div>
        ${ativos.map(l => this._bloco(l, por[l]))}
        ${semJogo.length ? html`<details class="la-cartao"><summary class="resumo-det">${t('boloes.loterias_sem_jogo_n', { n: semJogo.length })}</summary>${semJogo.map(l => this._bloco(l, por[l]))}</details>` : ''}`
        : !bilhetes.length ? html`<div class="la-cartao la-vazio"><m3e-icon name="casino"></m3e-icon><span>${t('v7.exc.nenhum_jogo')}</span></div>` : ''}
      ${this._secaoExcluidos()}`;
  }
}
customElements.define('la-jogos-bolao', LaJogosBolao);
