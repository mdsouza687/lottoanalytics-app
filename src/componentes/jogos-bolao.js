import { LitElement, html } from 'lit';
import { t, idiomaAtual } from '../lib/i18n.js';
import { sb } from '../lib/supabase.js';
import { nomeLoteria } from '../lib/loterias.js';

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

/** Um jogo (dezenas com acertos, trevos/extra, situação, valor premiado) — usado em várias telas. */
export function jogoHtml(j, i) {
  const sorteado = j.status === 'sorteado' || j.provisorio === true;
  const sorteadas = sorteado && j.dezenasSorteadas ? new Set(j.dezenasSorteadas.map(Number)) : null;
  const trevosS = sorteado && j.trevosSorteados ? new Set(j.trevosSorteados.map(Number)) : null;
  const extras = j.extras || {};
  const acertos = sorteadas ? (j.numeros || []).filter(n => sorteadas.has(Number(n))).length : null;
  const situacao = j.premiado ? ['premiado', 'trophy', t('jogo.legenda_premiado')] : j.status === 'vigente' ? ['ativo', 'circle', t('jogo.legenda_ativo')] : ['finalizado', 'check_circle', t('jogo.legenda_finalizado')];
  return html`
    <div class="jogo ${situacao[0]}">
      <span class="jogo-n">${i + 1}.</span>
      <div class="bolas">${(j.numeros || []).map(n => bola(n, sorteadas && sorteadas.has(Number(n))))}
        ${j.trevos && j.trevos.length ? html`<span class="meta">${t('jogo.trevo_abrev')}</span>${j.trevos.map(n => bola(n, trevosS && trevosS.has(Number(n)), 'trevo'))}` : ''}
        ${extras.extra != null ? html`<span class="meta">+</span>${bola(extras.extra, sorteado && j.bolaExtraSorteada != null && Number(j.bolaExtraSorteada) === Number(extras.extra), 'extra')}` : ''}
        ${extras.mes || extras.time ? html`<span class="tag neutra">${extras.mes || extras.time}</span>` : ''}
      </div>
      <span class="jogo-sit" title=${situacao[2]}><m3e-icon name=${situacao[1]}></m3e-icon>${acertos != null ? html`<b class="num">${acertos}</b>` : ''}</span>
      ${j.premiado ? html`<div class="jogo-premio">${j.dataSorteio ? html`<span class="meta">${j.dataSorteio}</span>` : ''}<b><m3e-icon name="trophy"></m3e-icon>${brl(j.valor)}</b></div>` : ''}
    </div>`;
}


class LaJogosBolao extends LitElement {
  static properties = { jogos: { attribute: false }, bilhetes: { attribute: false }, info: { attribute: false }, _premios: { state: true }, _filtro: { state: true } };
  createRenderRoot() { return this; }
  constructor() { super(); this._filtro = {}; }
  connectedCallback() { super.connectedCallback(); premiosEstimados().then(p => { this._premios = p; }, () => { this._premios = {}; }); }

  _jogo(j, i) { return jogoHtml(j, i); }

  _bloco(l, jogos) {
    const est = this._premios && this._premios[l];
    const parte = est ? parteEstimada(est, this.info) : null;
    const filtro = this._filtro[l] || 'todos';
    const mostrar = filtro === 'premiados' ? jogos.filter(j => j.premiado) : jogos;
    return html`
      <section class="painel bloco-loteria">
        ${parte != null ? html`
          <div class="parte-estimada"><span class="meta"><m3e-icon name="trophy"></m3e-icon>${rotuloSeGanhar(l)}</span>
            <b class="num">${brl(parte)}</b>
            <span class="meta">${t('boloes.sua_parte_estimada', { pct: this.info.pct_cota, estimativa: est })}</span></div>` : ''}
        <div class="bloco-cab"><h2><m3e-icon name="casino"></m3e-icon>${nomeLoteria(l)} (${jogos.length})</h2>
          <m3e-segmented-button @click=${e => { const s = e.target.closest('m3e-button-segment'); if (s) this._filtro = { ...this._filtro, [l]: s.getAttribute('value') }; }}>
            <m3e-button-segment value="todos" ?checked=${filtro === 'todos'}>${t('geral.todos')}</m3e-button-segment>
            <m3e-button-segment value="premiados" ?checked=${filtro === 'premiados'}><m3e-icon slot="icon" name="trophy"></m3e-icon>${t('geral.premiados')}</m3e-button-segment>
          </m3e-segmented-button></div>
        ${this._lista(mostrar, filtro)}
      </section>`;
  }

  // Como o celular (renderJogosAgrupados): os concursos vigentes ficam à mostra e os já realizados vão para um grupo
  // recolhido "Concursos finalizados (N)" — senão um bolão com muitos concursos vira uma rolagem enorme. No filtro
  // "Premiados" fica tudo aberto (é justamente o que a pessoa quer ver).
  _lista(jogos, filtro) {
    if (filtro === 'premiados') return html`<div class="lista-jogos">${jogos.map((j, i) => this._jogo(j, i))}</div>`;
    const vig = jogos.filter(j => j.status === 'vigente'), fin = jogos.filter(j => j.status !== 'vigente');
    const nConc = new Set(fin.map(j => j.concurso)).size;
    return html`${vig.length ? html`<div class="lista-jogos">${vig.map((j, i) => this._jogo(j, i))}</div>` : ''}
      ${fin.length ? html`<details class="jogos-finalizados"><summary class="resumo-det">${t('boloes.concursos_finalizados_n', { n: nConc })}</summary>
        <div class="lista-jogos">${fin.map((j, i) => this._jogo(j, vig.length + i))}</div></details>` : ''}`;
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
          <div class="grade-comprovantes">${bilhetes.map(b => /\.pdf(\?|$)/i.test(b.fotoUrl)
            ? html`<button type="button" class="comp-pdf" @click=${() => window.open(b.fotoUrl, '_blank', 'noopener')}><m3e-icon name="description"></m3e-icon><span>PDF</span></button>`
            : html`<img src=${b.fotoUrl} alt="" @click=${() => window.open(b.fotoUrl, '_blank', 'noopener')}>`)}</div>
        </details>` : ''}
      ${jogos.length ? html`
        <div class="legenda-jogos"><span><i class="ponto-ok"></i>${t('jogo.legenda_ativo')}</span><span><m3e-icon name="check_circle"></m3e-icon>${t('jogo.legenda_finalizado')}</span>
          <span><m3e-icon name="trophy"></m3e-icon>${t('jogo.legenda_premiado')}</span></div>
        ${ativos.map(l => this._bloco(l, por[l]))}
        ${semJogo.length ? html`<details class="painel"><summary class="resumo-det">${t('boloes.loterias_sem_jogo_n', { n: semJogo.length })}</summary>${semJogo.map(l => this._bloco(l, por[l]))}</details>` : ''}`
        : !bilhetes.length ? html`<div class="vazio"><m3e-icon name="casino"></m3e-icon><span>${t('boloes.nenhum_jogo_bolao') !== 'boloes.nenhum_jogo_bolao' ? t('boloes.nenhum_jogo_bolao') : '—'}</span></div>` : ''}`;
  }
}
customElements.define('la-jogos-bolao', LaJogosBolao);
