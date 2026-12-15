import { LitElement, html } from 'lit';
import { t, idiomaAtual } from '../lib/i18n.js';
import { sb } from '../lib/supabase.js';
import { aviso, confirmar } from '../lib/avisos.js';
import { nomeLoteria } from '../lib/loterias.js';
import { estiloLot, R, regras } from '../lib/jogos.js';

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
  (br.data || []).forEach(r => { const v = r.dados && r.dados.valorEstimadoProximoConcurso; if (v) mapa[r.loteria] = 'R$ ' + Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 2 }); });
  (us.data || []).forEach(r => { mapa[r.loteria] = r.jackpot || null; });
  cachePremios = mapa; cacheEm = Date.now();
  return mapa;
}

// Mesma fórmula do ativo (_calcPremioProporcional): desconta a organização e divide pelas cotas pagas.
function parteEstimada(estimativa, info) {
  if (!estimativa || info.pct_cota == null) return null;
  const bruto = parseFloat(String(estimativa).replace(/[^\d,]/g, '').replace(/\./g, '').replace(',', '.'));
  if (isNaN(bruto)) return null;
  let liquido = bruto;
  if (info.tipo_organizacao === 'percentual') liquido = bruto * (1 - (info.admin_percentual_premio == null ? 10 : Number(info.admin_percentual_premio)) / 100);
  else if (info.tipo_organizacao === 'fixo' && info.valor_fixo_organizacao) liquido = Math.max(0, bruto - Number(info.valor_fixo_organizacao));
  return info.cotas_pagas_total ? liquido * (Number(info.cotas || 0) / Number(info.cotas_pagas_total)) : liquido * (Number(info.pct_cota) / 100);
}

function rotuloSeGanhar(l) {
  const dias = DIAS[l];
  if (!dias) return t('boloes.se_ganhar_na', { nome: nomeLoteria(l) });
  const hoje = new Date().getDay();
  let alvo = hoje;
  if (!dias.includes(hoje)) for (let i = 1; i <= 7; i++) { const d = (hoje + i) % 7; if (dias.includes(d)) { alvo = d; break; } }
  return t('boloes.se_ganhar_na_dia', { nome: nomeLoteria(l), dia: t('geral.dia_semana_' + alvo) });
}

const brl = v => Number(v || 0).toLocaleString(idiomaAtual(), { style: 'currency', currency: 'BRL' });

function bola(n, acertou, extra) { return html`<span class="bola ${acertou ? 'acerto' : ''} ${extra || ''}">${String(n).padStart(2, '0')}</span>`; }

// Mês da Sorte / Time do Coração do jogo (_mesTimeCorRotulo do celular): o NOME (o banco guarda o número do mês e o
// índice do time) e marcado quando bateu com o sorteado — eles também premiam.
function mesTime(l, ex, j) {
  if (ex.mes == null && ex.time == null) return '';
  const L = R(); if (!L) return '';
  const rotulo = ex.mes != null ? (L.MESES_PWA[Number(ex.mes) - 1] || ex.mes) : (L.LA_TIMEMANIA_TIMES[Number(ex.time)] || ('Time #' + ex.time));
  const sorteadoNome = j && (j.status === 'sorteado' || j.provisorio) ? (ex.mes != null ? j.mesSorteado : j.timeSorteado) : null;
  const bateu = sorteadoNome != null && String(sorteadoNome).trim().toLowerCase() === String(rotulo).trim().toLowerCase();
  return html`<span class="tag ${bateu ? 'acerto-tag' : 'lot-tag'}">${rotulo}</span>`;
}
// Dupla Sena: os dois sorteios (_duplaSorteios — o 1º e o 2º podem vir juntos em 12 dezenas).
function duplaSorteios(j) {
  if (!j || j.loteria !== 'duplasena' || (j.status !== 'sorteado' && !j.provisorio)) return null;
  let d1 = j.dezenasSorteadas || null, d2 = j.dezenasSorteadas2 || null;
  if (d1 && !(d2 && d2.length) && d1.length === 12) { d2 = d1.slice(6); d1 = d1.slice(0, 6); }
  return d1 && d1.length && d2 && d2.length ? { d1: d1.map(Number), d2: d2.map(Number) } : null;
}
const pilulaAcertos = (n, um, varios) => html`<span class="pilula-acertos">${n} ${t(n === 1 ? um : varios)}</span>`;

/** Um jogo (renderJogo do celular): dezenas com acertos (Dupla Sena em 2 linhas), trevos, bola extra, mês/time, situação,
 *  linha "Acertos" (com trevos e bola extra, que mudam o prêmio), valor premiado e "Vinculado em". Usado em várias telas. */
export function jogoHtml(j, i) {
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
    <div class="jogo ${situacao[0]}">
      <span class="jogo-n">${i + 1}.</span>
      ${ds ? html`<div class="jogo-dupla"><small class="meta">${t('resultado.primeiro_sorteio')}</small>${linhaDupla(ds.d1)}<small class="meta">${t('resultado.segundo_sorteio')}</small>${linhaDupla(ds.d2)}</div>`
        : html`<div class="bolas">${(j.numeros || []).map(n => bola(n, sorteadas && sorteadas.has(Number(n))))}
        ${j.trevos && j.trevos.length ? html`<span class="meta">${t('jogo.trevo_abrev')}</span>${j.trevos.map(n => bola(n, trevosS && trevosS.has(Number(n)), 'trevo'))}` : ''}
        ${extras.extra != null ? html`<span class="meta">+</span>${bola(extras.extra, extraBateu, 'extra')}` : ''}
        ${mesTime(j.loteria, extras, j)}
      </div>`}
      <span class="jogo-sit" title=${situacao[2]}><m3e-icon name=${situacao[1]}></m3e-icon>${acertos != null && !ds ? html`<b class="num">${acertos}</b>` : ''}</span>
      ${ds ? html`<div class="jogo-acertos">${t('resultado.primeiro_sorteio')} — ${t('jogo.acertos_label')} ${pilulaAcertos(conta(ds.d1), 'jogo.numero_um', 'jogo.numero_varios')}</div>
        <div class="jogo-acertos">${t('resultado.segundo_sorteio')} — ${t('jogo.acertos_label')} ${pilulaAcertos(conta(ds.d2), 'jogo.numero_um', 'jogo.numero_varios')}</div>`
        : acertos != null ? html`<div class="jogo-acertos">${t('jogo.acertos_label')} ${pilulaAcertos(acertos, 'jogo.numero_um', 'jogo.numero_varios')}${adicionais}</div>` : ''}
      ${j.premiado ? html`<div class="jogo-premio">${j.dataSorteio ? html`<span class="meta">${j.dataSorteio}</span>` : ''}<b><m3e-icon name="trophy"></m3e-icon>${brl(j.valor)}</b></div>` : ''}
      ${aguarda ? html`<span class="quebra"></span><span class="tag aguarda-tag" title=${t('v7.jogo.aguardando_bilhete_tt')}><m3e-icon name="hourglass_top"></m3e-icon>${t('v7.jogo.aguardando_bilhete')}</span>` : ''}
      ${vinculadoEm(j.vinculadoEm)}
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
  static properties = { org: { type: Boolean }, bolaoId: { attribute: 'bolao-id' }, jogos: { attribute: false }, bilhetes: { attribute: false }, info: { attribute: false }, _premios: { state: true }, _filtro: { state: true } };
  createRenderRoot() { return this; }
  constructor() { super(); this._filtro = {}; }
  connectedCallback() {
    super.connectedCallback(); premiosEstimados().then(p => { this._premios = p; }, () => { this._premios = {}; });
    // Nomes de meses/times e cores das loterias vêm das regras: redesenha quando carregarem (sem isso o mês e o time sumiam).
    if (!R()) regras().then(() => this.requestUpdate(), () => {});
  }

  _jogo(j, i) {
    return this.org && j.id ? html`<div class="jogo-com-lixeira">${jogoHtml(j, i)}${this._lixeira([j])}</div>` : jogoHtml(j, i);
  }

  // Lixeira do organizador (_jbLixeiraHtml / _jbApagar do celular): apaga o jogo (e o espelho dele) com rpc_excluir_jogo e
  // devolve o custo ao saldo — só de jogo que já tinha bilhete (aguarda_bilhete nunca teve custo); a rodada sem jogo some.
  _lixeira(jogos) {
    if (!this.org || !jogos.length) return '';
    return html`<m3e-icon-button class="jogo-lixeira" aria-label=${t('organizador.jb_excluir')} title=${t('organizador.jb_excluir')} @click=${() => this._apagar(jogos)}><m3e-icon name="delete"></m3e-icon></m3e-icon-button>`;
  }

  async _apagar(jogos) {
    if (!(await confirmar(jogos.length > 1 ? t('organizador.jb_confirma_familia', { n: jogos.length }) : t('organizador.jb_confirma'), t('organizador.jb_excluir'), true))) return;
    const L = R(), rodadas = {};
    try {
      for (const j of jogos) {
        const esp = await sb.from('jogos').select('id').eq('espelho_of', j.id).is('deleted_at', null);
        for (const e of (esp && esp.data) || []) { const e1 = await sb.rpc('rpc_excluir_jogo', { p_jogo_id: e.id }); if (e1.error) throw e1.error; }
        const rr = await sb.rpc('rpc_excluir_jogo', { p_jogo_id: j.id }); if (rr.error) throw rr.error;
        const k = j.loteria + '|' + j.concurso;
        if (!rodadas[k]) rodadas[k] = { loteria: j.loteria, concurso: j.concurso, v: 0 };
        if (!(j.extras && j.extras.aguarda_bilhete)) { const cfg = L.LOTERIA_CFG_PWA[j.loteria]; rodadas[k].v += L._calcCustoJogoPWA(j.loteria, cfg && cfg.superSete ? 7 : (j.numeros || []).length); }
      }
      for (const k in rodadas) await this._ajustarRodada(rodadas[k].loteria, rodadas[k].concurso == null || rodadas[k].concurso === '' ? null : Number(rodadas[k].concurso), rodadas[k].v);
      aviso('✓ ' + t('organizador.jb_excluido'));
    } catch (e) { aviso(t('organizador.jb_erro', { msg: (e && e.message) || String(e) })); }
    this.dispatchEvent(new CustomEvent('recarregar', { bubbles: true, composed: true }));
  }

  // Organizador apaga um bilhete (_excluirBilheteOrganizadorPWA do celular / _excluirBilheteBolao do Desktop).
  async _excluirBilhete(id) {
    if (!(await confirmar(t('organizador.confirma_excluir_bilhete'), t('geral.remover'), true))) return;
    const { error } = await sb.from('bolao_bilhetes').delete().eq('id', id);
    if (error) { aviso(t('organizador.erro_excluir_bilhete', { msg: error.message })); return; }
    aviso(t('organizador.bilhete_excluido'));
    this.bilhetes = (this.bilhetes || []).filter(b => b.id !== id);
    this.dispatchEvent(new CustomEvent('recarregar', { bubbles: true, composed: true }));
  }

  // Excluir a rodada inteira (excluirRodadaDoBolao do Desktop): os jogos do concurso saem do bolão e voltam a ser
  // Jogos Salvos (rpc_desvincular_jogo, não apaga), e a rodada some — o custo dela volta ao saldo.
  async _excluirRodada(loteria, concurso) {
    try {
      const { data: lista, error } = await sb.from('jogos').select('id').eq('bolao_id', this.bolaoId).eq('loteria', loteria).eq('concurso_ref', Number(concurso)).is('deleted_at', null);
      if (error) throw error;
      const ids = (lista || []).map(x => x.id), nJogos = (this.jogos || []).filter(j => j.loteria === loteria && String(j.concurso) === String(concurso) && !j.isEspelho).length || ids.length;
      if (!(await confirmar(t(nJogos !== 1 ? 'v7.fx.confirm_excluir_rodada_pl' : 'v7.fx.confirm_excluir_rodada_sing', { num: concurso, n: nJogos }), t('v7.fx.btn_excluir_rodada_inteira'), true))) return;
      for (const id of ids) { const r = await sb.rpc('rpc_desvincular_jogo', { p_jogo_id: id }); if (r.error) throw r.error; }
      const d = await sb.from('bolao_concursos').delete().eq('bolao_id', this.bolaoId).eq('loteria', loteria).eq('concurso_ref', Number(concurso)); if (d.error) throw d.error;
      aviso(t('v7.fx.rodada_excluida_toast'));
    } catch (e) { console.warn('[excluir rodada]', e && e.message); aviso(t('v7.fx.erro_excluir_rodada')); }
    this.dispatchEvent(new CustomEvent('recarregar', { bubbles: true, composed: true }));
  }

  // _jbAjustarRodada: tira o custo devolvido da rodada; sem nenhum jogo restante, a rodada sai do bolão.
  async _ajustarRodada(loteria, conc, custoRemovido) {
    let q = sb.from('bolao_concursos').select('id,custo').eq('bolao_id', this.bolaoId).eq('loteria', loteria);
    q = conc == null ? q.is('concurso_ref', null) : q.eq('concurso_ref', conc);
    const { data: linha } = await q.maybeSingle(); if (!linha) return;
    let qj = sb.from('jogos').select('id', { count: 'exact', head: true }).eq('bolao_id', this.bolaoId).eq('loteria', loteria).eq('is_espelho', false).is('deleted_at', null);
    qj = conc == null ? qj.is('concurso_ref', null) : qj.eq('concurso_ref', conc);
    const { count } = await qj;
    if (!count) { await sb.from('bolao_concursos').delete().eq('id', linha.id); return; }
    await sb.from('bolao_concursos').update({ custo: Math.max(0, Math.round((Number(linha.custo || 0) - custoRemovido) * 100) / 100), updated_at: new Date().toISOString() }).eq('id', linha.id);
  }

  _bloco(l, jogos) {
    const est = this._premios && this._premios[l];
    const parte = est ? parteEstimada(est, this.info) : null;
    const filtro = this._filtro[l] || 'todos';
    const mostrar = filtro === 'premiados' ? jogos.filter(j => j.premiado) : jogos;
    return html`
      <section class="painel bloco-loteria" style=${estiloLot(l)}>
        ${parte != null ? html`
          <div class="parte-estimada"><span class="meta"><m3e-icon name="trophy"></m3e-icon>${rotuloSeGanhar(l)}</span>
            <b class="num">${brl(parte)}</b>
            <span class="meta">${t('boloes.sua_parte_estimada', { pct: this.info.pct_cota, estimativa: est })}</span></div>` : ''}
        <div class="bloco-cab"><h2><m3e-icon name="casino"></m3e-icon>${nomeLoteria(l)} (${jogos.length})</h2>
          <m3e-segmented-button @click=${e => { const s = e.target.closest('m3e-button-segment'); if (s) this._filtro = { ...this._filtro, [l]: s.getAttribute('value') }; }}>
            <m3e-button-segment value="todos" ?checked=${filtro === 'todos'}>${t('geral.todos')}</m3e-button-segment>
            <m3e-button-segment value="premiados" ?checked=${filtro === 'premiados'}><m3e-icon slot="icon" name="trophy"></m3e-icon>${t('geral.premiados')}</m3e-button-segment>
          </m3e-segmented-button></div>
        ${this._lista(mostrar)}
      </section>`;
  }

  // Como o celular (renderJogosAgrupados): os concursos vigentes ficam à mostra e os já realizados vão para um grupo
  // recolhido "Concursos finalizados (N)" — senão um bolão com muitos concursos vira uma rolagem enorme. No filtro
  // "Premiados" fica tudo aberto (é justamente o que a pessoa quer ver).
  // Cópia de renderJogosAgrupados do celular 6.2.1 (o mesmo vale para o filtro Premiados, como _filtrarSecaoJogos):
  //  • a mesma aposta (assinatura = números, trevos e extras, sem o concurso) em 2+ concursos vigentes vira UMA família
  //    teimosinha: o jogo aparece uma vez, com a grade dos concursos e a situação de cada um (_renderFamiliaTeimosinha);
  //  • teimosinha com algum concurso ainda vigente mostra TODOS os concursos dela (15/12/2026); se todos já saíram, viram avulsos; avulsos agrupados por concurso, com título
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
        // Teimosinha com ao menos 1 concurso ainda vigente: UMA família com TODOS os concursos (o que já saiu aparece marcado como
        // finalizado/premiado) e o total certo (ex.: 2 ou 3). Antes o concurso já sorteado virava jogo avulso e a contagem só
        // mostrava os vigentes (achado em 15/12/2026: teimosinha de 2 concursos aparecia como jogo comum). Se todos já saíram,
        // continua como concursos avulsos no grupo "finalizados".
        const vigC = f.concursos.filter(c => f.porConcurso[c].status === 'vigente');
        if (vigC.length) { const todosC = f.concursos.slice().sort((x, y) => parseInt(x, 10) - parseInt(y, 10));
          teim.push({ ...f, tipo: 'teimosinha', status: 'vigente', concursos: todosC, porConcurso: f.porConcurso, ordem: Math.max(...vigC.map(c => parseInt(c, 10) || 0)) }); }
        else f.concursos.forEach(c => avulsos.push(f.porConcurso[c]));
      } else avulsos.push(f.porConcurso[f.concursos[0]]);
    });
    const grupos = {}, ordemG = [];
    avulsos.forEach(j => { const k = j.loteria + '|' + j.concurso; if (!grupos[k]) { grupos[k] = { tipo: 'avulso', loteria: j.loteria, concurso: j.concurso, status: j.status, itens: [] }; ordemG.push(k); } grupos[k].itens.push(j); });
    const todos = ordemG.map(k => grupos[k]).concat(teim).sort((a, b) => (a.tipo === 'teimosinha' ? a.ordem : parseInt(a.concurso, 10)) > (b.tipo === 'teimosinha' ? b.ordem : parseInt(b.concurso, 10)) ? -1 : 1);
    const vig = todos.filter(x => x.status === 'vigente'), fin = todos.filter(x => x.status !== 'vigente');
    let n = 0;
    const desenhar = it => it.tipo === 'teimosinha' ? this._familia(it, n++) : html`<p class="grupo-concurso">${t('boloes.concurso_esc_loteria', { nome: nomeLoteria(it.loteria), n: it.concurso })}${this.org && it.status === 'vigente' ? html`<m3e-button variant="text" class="btn-excluir-rodada" title=${t('v7.fx.title_excluir_rodada_devolve_saldo')} @click=${() => this._excluirRodada(it.loteria, it.concurso)}><m3e-icon slot="icon" name="delete"></m3e-icon>${t('v7.fx.btn_excluir_rodada_inteira')}</m3e-button>` : ''}</p>
      <div class="lista-jogos">${it.itens.map((j, i) => this._jogo(j, i))}</div>`;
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
    return html`<div class="jogo teim-familia ${this.org && vig.length ? 'jogo-com-lixeira' : ''}">${this._lixeira(vig)}
      <div class="bolas"><span class="jogo-n">${idx + 1}.</span>${(f.numeros || []).map(x => bola(x, false))}
        ${f.trevos && f.trevos.length ? html`<span class="meta">${t('jogo.trevo_abrev')}</span>${f.trevos.map(x => bola(x, false, 'trevo'))}` : ''}
        ${e.extra != null ? html`<span class="meta">+</span>${bola(e.extra, false, 'extra')}` : ''}
        ${mesTime(f.loteria, e, null)}</div>
      <span class="tag teim-tag"><m3e-icon name="sync"></m3e-icon>${t(americana ? 'jogo.multidraw' : 'jogo.teimosinha')} (${f.concursos.length})</span>
      <div class="teim-grade">${conc.map(c => html`<span><b>${c}</b>${sit(f.porConcurso[c])}</span>`)}</div>
      ${conc.filter(c => f.porConcurso[c].premiado).map(c => { const j = f.porConcurso[c]; return html`<div class="teim-premio"><span class="meta">${c}${j.dataSorteio ? ' · ' + j.dataSorteio : ''}</span><b><m3e-icon name="trophy"></m3e-icon>${brl(j.valor)}</b></div>`; })}
      ${vinculadoEm(conc.map(c => f.porConcurso[c].vinculadoEm).filter(Boolean).sort()[0])}
    </div>`;
  }

  render() {
    const jogos = this.jogos || [], bilhetes = this.bilhetes || [];
    const ordem = [], por = {};
    jogos.forEach(j => { if (!por[j.loteria]) { por[j.loteria] = []; ordem.push(j.loteria); } por[j.loteria].push(j); });
    const ativos = ordem.filter(l => por[l].some(j => j.status === 'vigente'));
    const semJogo = ordem.filter(l => !ativos.includes(l));
    return html`
      ${bilhetes.length ? html`
        <details class="painel"><summary class="resumo-det"><m3e-icon name="attach_file"></m3e-icon>${t('boloes.bilhetes_n', { n: bilhetes.length })}</summary>
          <div class="grade-comprovantes">${bilhetes.map(b => html`<div class="bil-item">${/\.pdf(\?|$)/i.test(b.fotoUrl)
            ? html`<button type="button" class="comp-pdf" @click=${() => window.open(b.fotoUrl, '_blank', 'noopener')}><m3e-icon name="description"></m3e-icon><span>PDF</span></button>`
            : html`<img src=${b.fotoUrl} alt="" @click=${() => window.open(b.fotoUrl, '_blank', 'noopener')}>`}
            ${this.org && b.id ? html`<m3e-icon-button class="bil-excluir" aria-label=${t('geral.remover')} title=${t('geral.remover')} @click=${() => this._excluirBilhete(b.id)}><m3e-icon name="close"></m3e-icon></m3e-icon-button>` : ''}</div>`)}</div>
        </details>` : ''}
      ${jogos.length ? html`
        <div class="legenda-jogos"><span><i class="ponto-ok"></i>${t('jogo.legenda_ativo')}</span><span><m3e-icon name="check_circle"></m3e-icon>${t('jogo.legenda_finalizado')}</span>
          <span><m3e-icon name="trophy"></m3e-icon>${t('jogo.legenda_premiado')}</span>
          ${jogos.some(j => j.status === 'vigente' && j.extras && j.extras.aguarda_bilhete) ? html`<span><m3e-icon name="hourglass_top"></m3e-icon>${t('v7.jogo.aguardando_bilhete')}</span>` : ''}</div>
        ${ativos.map(l => this._bloco(l, por[l]))}
        ${semJogo.length ? html`<details class="painel"><summary class="resumo-det">${t('boloes.loterias_sem_jogo_n', { n: semJogo.length })}</summary>${semJogo.map(l => this._bloco(l, por[l]))}</details>` : ''}`
        : !bilhetes.length ? html`<div class="vazio"><m3e-icon name="casino"></m3e-icon><span>${t('boloes.nenhum_jogo_bolao') !== 'boloes.nenhum_jogo_bolao' ? t('boloes.nenhum_jogo_bolao') : '—'}</span></div>` : ''}`;
  }
}
customElements.define('la-jogos-bolao', LaJogosBolao);
