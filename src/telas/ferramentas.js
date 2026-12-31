import { LitElement, html } from 'lit';
import { t, decimal } from '../lib/i18n.js';
import { ir } from '../lib/rotas.js';
import { puro } from '../lib/texto.js';
import { regras, R, estiloLot, historicoDaBase } from '../lib/jogos.js';
import { CONCURSOS_ESPECIAIS, SORTEIOS_ESPECIAIS } from '../lib/especiais.js';
import { iconeCab } from '../lib/cabecalho.js';

// Ferramentas do Desktop 6.2.1 sobre o histórico (painel "Ferramentas" do gerador): Estatísticas (abrirEstatisticas),
// Mais Sorteados (abrirNumsSorteados) e Padrões (abrirPadroes), com a mesma conta (calcEstatisticas) e o mesmo
// seletor de período (12, 24, 48, 72, 96 ou histórica). Padrões usa as mesmas faixas do motor de geração
// (quadrantes na Mega-Sena/Timemania/Lotomania; faixas nas demais; Super Sete por coluna).
// Rota: #/ferramentas/<estatisticas|mais-sorteados|padroes>/<loteria>.
const sem = s => puro(String(s || '').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ')).trim();
const pad2 = n => String(n).padStart(2, '0');
const PERIODOS = ['12', '24', '48', '72', '96', 'historica'];
// Período "Especial" (Desktop: período 'especial' e abrirEspecialIndependente): só os concursos especiais (Mega da Virada,
// Lotofácil da Independência, Quina de São João, Dupla Sena de Páscoa). Como no Desktop (garantirHistorico), os períodos
// comuns contam só os concursos regulares, sem os especiais.
const nomeEspecial = l => { const e = SORTEIOS_ESPECIAIS.find(x => x.loteria === l); return e ? t('boloes.sorteio_' + e.valor) : ''; };
const ABAS = [['estatisticas', 'query_stats'], ['mais-sorteados', 'format_list_numbered'], ['padroes', 'pie_chart']];

// calcEstatisticas do Desktop: médias de pares/ímpares/soma, soma mín./máx., frequência e atraso de cada número.
function calcEstatisticas(hist) {
  if (!hist.length) return null;
  const n = hist.length, freq = {}, somas = []; let sp = 0, si = 0, st = 0;
  hist.forEach(({ dezenas }) => { let p = 0, i = 0, s = 0; dezenas.forEach(x => { const num = parseInt(x, 10); freq[num] = (freq[num] || 0) + 1; if (num % 2 === 0) p++; else i++; s += num; }); sp += p; si += i; st += s; somas.push(s); });
  const atraso = {}, desc = [...hist].sort((a, b) => parseInt(b.concurso, 10) - parseInt(a.concurso, 10)), visto = new Set();
  desc.forEach(({ dezenas }) => dezenas.forEach(x => { const num = parseInt(x, 10); if (!visto.has(num)) { atraso[num] = 0; visto.add(num); } }));
  let pos = 0; for (const { dezenas } of desc) { pos++; dezenas.forEach(x => { const num = parseInt(x, 10); if (atraso[num] === undefined) atraso[num] = pos; }); }
  return { n, avgPares: decimal(sp / n, 2), avgImpares: decimal(si / n, 2), avgSoma: decimal(st / n, 1), minSoma: Math.min(...somas), maxSoma: Math.max(...somas), freq, atraso };
}

class LaFerramentas extends LitElement {
  static properties = { aba: { type: String }, loteria: { type: String }, _v: { state: true } };
  createRenderRoot() { return this; }
  constructor() { super(); this._v = 0; this.periodo = '48'; this.hist = null; }
  connectedCallback() { super.connectedCallback(); this._carregar(); }
  updated(m) { if ((m.has('loteria') && m.get('loteria') !== undefined) || (m.has('aba') && m.get('aba') !== undefined)) this._carregar(); }

  async _carregar() {
    const L = await regras(), esp = CONCURSOS_ESPECIAIS[this.loteria];
    if (this.periodo === 'especial' && !esp) this.periodo = '48';
    const qtd = this.periodo === 'historica' ? 3000 : parseInt(this.periodo, 10) || 48;
    this.hist = null; this._v++;
    try {
      // Busca 2 a mais para compensar os especiais que saem do período comum.
      const h = this.periodo === 'especial' ? await historicoDaBase(this.loteria, 'especial') : await L._historicoBuscarLotePWA(this.loteria, esp && /^\d+$/.test(this.periodo) ? qtd + 2 : qtd);
      this.hist = !esp || this.periodo === 'especial' ? h : h.filter(x => !esp.has(Number(x.concurso))).slice(0, this.periodo === 'historica' ? undefined : qtd);
    } catch (e) { this.hist = []; }
    this.histEsp = null;
    if (esp && this.periodo !== 'especial' && this.aba === 'padroes') { try { this.histEsp = await historicoDaBase(this.loteria, 'especial'); } catch (e) { this.histEsp = []; } }
    this._v++;
  }

  _cards(itens) {
    return html`<div class="fx-cards">${itens.map(([ic, v, rot]) => html`<div><m3e-icon name=${ic}></m3e-icon><b>${v}</b><small>${rot}</small></div>`)}</div>`;
  }

  _estatisticas(est) {
    const sorted = Object.entries(est.freq).sort((a, b) => b[1] - a[1]), maxF = (sorted[0] || [0, 1])[1] || 1;
    const media = Object.values(est.freq).reduce((a, b) => a + b, 0) / Object.keys(est.freq).length || 0;
    const ultN = Math.min(est.n, 100), freqUlt = {};
    this.hist.slice(0, ultN).forEach(({ dezenas }) => dezenas.forEach(n => { freqUlt[n] = (freqUlt[n] || 0) + 1; }));
    return html`
      ${this._cards([['balance', est.avgPares, sem(t('v7.fx.pares_jogo_media'))], ['tag', est.avgImpares, sem(t('v7.fx.impares_jogo_media'))], ['functions', est.avgSoma, sem(t('v7.fx.soma_media_jogo'))]])}
      <div class="fx-tabela-wrap"><table class="fx-tabela fx-estat fx-dupla" style="--metade:${Math.ceil(sorted.length / 2)}"><thead><tr><th>${sem(t('v7.fx.th_no'))}</th><th>${sem(t('v7.fx.th_freq'))}</th><th>${sem(t('v7.fx.th_pct_hist'))}</th><th>${sem(t('v7.fx.th_situacao'))}</th><th>${sem(t('v7.fx.th_rank'))}</th><th>${sem(t('v7.fx.th_ult_n', { n: ultN }))}</th><th>${sem(t('v7.fx.th_dist'))}</th></tr><tr class="fx-cab2" aria-hidden="true"><th>${sem(t('v7.fx.th_no'))}</th><th>${sem(t('v7.fx.th_freq'))}</th><th>${sem(t('v7.fx.th_pct_hist'))}</th><th>${sem(t('v7.fx.th_situacao'))}</th><th>${sem(t('v7.fx.th_rank'))}</th><th>${sem(t('v7.fx.th_ult_n', { n: ultN }))}</th><th>${sem(t('v7.fx.th_dist'))}</th></tr></thead>
        <tbody>${sorted.map(([num, f], i) => { const q = f >= media; return html`<tr>
          <td><span class="bola lot-cheia">${pad2(parseInt(num, 10))}</span></td><td><b>${f}</b></td><td class="fx-cor">${decimal((f / est.n) * 100, 2)}%</td>
          <td class=${q ? 'fx-quente' : 'fx-frio'}>${sem(t(q ? 'v7.fx.quente' : 'v7.fx.frio'))}</td><td class=${i < 3 ? 'fx-cor' : ''}><b>${i + 1}°</b></td><td>${freqUlt[parseInt(num, 10)] || 0}</td>
          <td><div class="fx-barra"><i style=${'width:' + (f / maxF * 100).toFixed(1) + '%'}></i></div></td></tr>`; })}</tbody></table></div>
      <p class="meta">${sem(t('v7.fx.legenda_quente_frio', { media: decimal(media, 1) }))}</p>`;
  }

  _maisSorteados(est) {
    const sorted = Object.entries(est.freq).sort((a, b) => b[1] - a[1]);
    const media = Object.values(est.freq).reduce((a, b) => a + b, 0) / Object.keys(est.freq).length || 0;
    return html`<div class="fx-tabela-wrap"><table class="fx-tabela fx-mais fx-dupla" style="--metade:${Math.ceil(sorted.length / 2)}"><thead><tr><th>#</th><th>${sem(t('v7.fx.th_dezena'))}</th><th>${sem(t('v7.fx.th_saidas'))}</th><th>${sem(t('v7.fx.th_pct_freq'))}</th><th>${sem(t('v7.fx.th_situacao'))}</th><th id="fx-th-atraso">${sem(t('v7.fx.th_atraso'))}</th></tr><tr class="fx-cab2" aria-hidden="true"><th>#</th><th>${sem(t('v7.fx.th_dezena'))}</th><th>${sem(t('v7.fx.th_saidas'))}</th><th>${sem(t('v7.fx.th_pct_freq'))}</th><th>${sem(t('v7.fx.th_situacao'))}</th><th>${sem(t('v7.fx.th_atraso'))}</th></tr></thead>
      <tbody>${sorted.map(([num, f], i) => { const q = f >= media, top = i < 5, bot = i >= sorted.length - 5; return html`<tr class=${top ? 'fx-top' : bot ? 'fx-baixo' : ''}>
        <td>${i + 1}</td><td><span class="bola lot-cheia">${pad2(parseInt(num, 10))}</span></td><td><b>${f}</b></td><td>${decimal((f / est.n) * 100, 2)}%</td>
        <td class=${q ? 'fx-quente' : 'fx-frio'}>${sem(t(q ? 'v7.fx.quente' : 'v7.fx.frio'))}</td><td>${est.atraso[parseInt(num, 10)] ?? '—'}</td></tr>`; })}</tbody></table></div>
      <p class="meta gj-modo-desc"><m3e-icon name="info"></m3e-icon>${sem(t('v7.fx.ajuda_atraso'))}</p>
      <m3e-tooltip for="fx-th-atraso">${sem(t('v7.fx.ajuda_atraso'))}</m3e-tooltip>`;
  }

  _padroes(est, hist) {
    const L = R(), l = this.loteria, cfg = L.LOTERIA_CFG_PWA[l];
    const cards = this._cards([['balance', est.avgPares, sem(t('v7.fx.pares_jogo'))], ['tag', est.avgImpares, sem(t('v7.fx.impares_jogo'))], ['functions', est.avgSoma, sem(t('v7.fx.soma_media'))], ['show_chart', est.minSoma + '/' + est.maxSoma, sem(t('v7.fx.min_max'))]]);
    if (cfg.superSete) {
      const col = Array.from({ length: 7 }, () => Array(10).fill(0));
      hist.forEach(({ dezenas }) => dezenas.forEach((v, c) => { if (c < 7) col[c][v % 10]++; }));
      return html`${cards}<table class="fx-tabela"><thead><tr><th>${sem(t('v7.fx.th_coluna'))}</th><th>${sem(t('v7.fx.th_top_digitos'))}</th></tr></thead><tbody>
        ${col.map((arr, c) => html`<tr><td class="fx-cor"><b>C${c + 1}</b></td><td>${arr.map((v, dg) => ({ dg, v })).sort((a, b) => b.v - a.v).slice(0, 4).map(x => html`<b class="fx-cor">${x.dg}</b> <span class="meta">(${((x.v / Math.max(est.n, 1)) * 100).toFixed(0)}%)</span> `)}</td></tr>`)}</tbody></table>`;
    }
    const faixas = L._getPadraoFaixasPWA(l);
    if (!faixas) return cards;
    const quad = ['megasena', 'timemania'].includes(l), modo = L._getPadraoModoPWA(l);
    // Lotomania: faixas do volante, de 01–25 a 76–00 (o 00 é o último número e conta como 100)
    const nomes = faixas.map((f, i) => quad ? 'Q' + (i + 1) : 'F' + (i + 1) + ' (' + pad2(f.min) + '–' + pad2(f.max % 100) + ')');
    const cont = {}, mediaFx = faixas.map(() => 0);
    hist.forEach(({ dezenas }) => { const c = faixas.map(f => dezenas.filter(n => (n || 100) >= f.min && (n || 100) <= f.max).length); faixas.forEach((_, i) => { mediaFx[i] += c[i]; }); const k = modo === 'spread' ? (c.filter(x => x > 0).length + '-' + Math.max(...c)) : c.join('-'); cont[k] = (cont[k] || 0) + 1; });
    const ord = Object.entries(cont).sort((a, b) => b[1] - a[1]), maxP = (ord[0] || [0, 1])[1] || 1;
    const cab = modo === 'spread' ? t('v7.fx.padrao_dispersao') : (quad ? t('v7.fx.padrao_q1q4') : t('v7.fx.padrao_n_faixas', { n: faixas.length }));
    return html`${cards}
      <div class="fx-faixas">${faixas.map((f, i) => html`<div><b>${decimal(mediaFx[i] / est.n, 2)}</b><small>${nomes[i]}</small></div>`)}</div>
      ${modo !== 'spread' ? html`<p class="meta gj-modo-desc"><m3e-icon name="info"></m3e-icon>${sem(t('v7.fx.ajuda_padrao'))}</p>` : ''}
      <table class="fx-tabela"><thead><tr><th id="fx-th-padrao">${sem(cab)}</th><th>${sem(t('v7.fx.th_ocorrencias'))}</th><th>%</th><th>${sem(t('v7.fx.th_dist'))}</th></tr></thead>
        <tbody>${ord.slice(0, 15).map(([p, v]) => html`<tr><td class="fx-cor"><b>${p}</b></td><td>${v}×</td><td><b>${decimal((v / est.n) * 100, 1)}%</b></td><td><div class="fx-barra"><i style=${'width:' + (v / maxP * 100).toFixed(1) + '%'}></i></div></td></tr>`)}</tbody></table>
      ${modo !== 'spread' ? html`<m3e-tooltip for="fx-th-padrao">${sem(t('v7.fx.ajuda_padrao'))}</m3e-tooltip>` : ''}
      ${ord.length > 15 ? html`<p class="meta">${sem(t('v7.fx.mais_n_padroes', { n: ord.length - 15 }))}</p>` : ''}`;
  }

  // Padrões do Desktop: com o período comum, mostra embaixo um 2º bloco só com os concursos especiais da loteria.
  _blocoEspecial(aba) {
    if (aba !== 'padroes' || this.periodo === 'especial' || !this.histEsp) return '';
    const e = this.histEsp.length ? calcEstatisticas(this.histEsp) : null;
    return html`<section class="painel"><div class="res-tit"><m3e-icon name="star"></m3e-icon><h2>${sem(nomeEspecial(this.loteria))}</h2></div>
      ${e ? html`<p class="meta">${sem(t('v7.fx.n_concursos_simples', { n: e.n }))}</p>${this._padroes(e, this.histEsp)}` : html`<p class="meta">${sem(t('v7.gj.ia_sem_hist'))}</p>`}</section>`;
  }

  render() {
    const L = R(), l = this.loteria, aba = this.aba || 'estatisticas';
    const titulo = { estatisticas: 'v7.fx.estatisticas', 'mais-sorteados': 'v7.fx.mais_sorteados', padroes: 'v7.fx.padroes' };
    const est = this.hist && this.hist.length ? calcEstatisticas(this.hist) : null;
    return html`<div class="tela ferramentas" style=${estiloLot(l)}>
      <header class="cabeca">
        <m3e-icon-button aria-label=${t('geral.voltar')} @click=${() => history.length > 1 ? history.back() : ir('/gerar')}><m3e-icon name="arrow_back"></m3e-icon></m3e-icon-button>
        ${iconeCab({ estatisticas: 'query_stats', 'mais-sorteados': 'format_list_numbered', padroes: 'pie_chart' }[aba])}<div class="cabeca-txt"><h1>${sem(t(titulo[aba]))}</h1><p class="meta">${L ? L.loterianome(l) : ''}</p></div>
      </header>
      <div class="fx-abas">${ABAS.map(([a, ic]) => html`<m3e-filter-chip ?selected=${a === aba} @click=${() => ir('/ferramentas/' + a + '/' + l)}><m3e-icon slot="icon" name=${ic}></m3e-icon>${sem(t(titulo[a]))}</m3e-filter-chip>`)}</div>
      ${L ? html`<div class="ij-linha">
        <m3e-form-field variant="outlined"><label slot="label">${sem(t('organizador.selecione_loteria'))}</label>
          <select .value=${l} @change=${e => ir('/ferramentas/' + aba + '/' + e.target.value)}>${L.LOTERIAS_HOME.map(x => html`<option value=${x} ?selected=${x === l}>${L.loterianome(x)}</option>`)}</select></m3e-form-field>
        <m3e-form-field variant="outlined"><label slot="label">${sem(t('organizador.base_historica'))}</label>
          <select .value=${this.periodo} @change=${e => { this.periodo = e.target.value; this._carregar(); }}>${PERIODOS.map(p => html`<option value=${p} ?selected=${p === this.periodo}>${sem(p === 'historica' ? t('organizador.base_historica_opcao') : t('organizador.base_ultimos_n', { n: p }))}</option>`)}${CONCURSOS_ESPECIAIS[l] ? html`<option value="especial" ?selected=${this.periodo === 'especial'}>${sem(nomeEspecial(l))}</option>` : ''}</select></m3e-form-field>
      </div>` : ''}
      ${!this.hist ? html`<div class="centro"><m3e-loading-indicator></m3e-loading-indicator></div>`
        : !est ? html`<section class="painel"><div class="vazio"><m3e-icon name="info"></m3e-icon><span>${sem(t('v7.gj.ia_sem_hist'))}</span></div></section>`
        : html`<section class="painel"><p class="meta">${sem(t('v7.fx.n_concursos_simples', { n: est.n }))}${l === 'duplasena' ? ' · ' + sem(t('v7.fx.primeiro_sorteio')) : ''}</p>
          ${aba === 'mais-sorteados' ? this._maisSorteados(est) : aba === 'padroes' ? this._padroes(est, this.hist) : this._estatisticas(est)}</section>${this._blocoEspecial(aba)}`}
    </div>`;
  }
}
customElements.define('la-ferramentas', LaFerramentas);
