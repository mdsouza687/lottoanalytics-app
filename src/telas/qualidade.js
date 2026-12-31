import { LitElement, html } from 'lit';
import { t, decimal } from '../lib/i18n.js';
import { ir } from '../lib/rotas.js';
import { puro } from '../lib/texto.js';
import { regras, R, estiloLot, historicoDaBase } from '../lib/jogos.js';
import { ultimosGerados } from '../lib/jogos-gerados.js';
import { iconeCab } from '../lib/cabecalho.js';
import { colunas } from '../lib/colunas.js';

// Ferramentas de qualidade do Desktop 6.2.1, numa tela só (#/qualidade/<loteria>):
//  • Painel de Qualidade (abrirPainelQualidade): score dos jogos gerados (mín./médio/máx., faixas baixo/médio/alto)
//    e o teste qui-quadrado do histórico (calcChiQuadradoHistorico/exibirSeloChi2);
//  • Comparar Motores (compararMotores): lote de até 30 jogos no motor estatístico × motor de IA, score médio;
//  • Validar Histórico (backtestMotor): gera jogos para cada um dos últimos concursos usando SÓ o histórico anterior
//    e compara a taxa de acerto por faixa com a esperada por puro acaso (hipergeométrica).
// Os motores são os da v7 (os mesmos do celular, portados do Desktop). Super Sete fica fora, como no Desktop.
const sem = s => puro(String(s || '').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ')).trim();
const espera = () => new Promise(r => setTimeout(r, 0));

function lnComb(n, k) { if (k < 0 || k > n) return -Infinity; k = Math.min(k, n - k); let r = 0; for (let i = 0; i < k; i++) r += Math.log(n - i) - Math.log(i + 1); return r; }
function probHiper(N, K, n, k) { const c = Math.exp(lnComb(K, k) + lnComb(N - K, n - k) - lnComb(N, n)); return isFinite(c) ? c : 0; }
function dezenasSorteadas(hist, reserva) {
  const cont = {}; let melhor = 0, vezes = 0;
  (hist || []).slice(0, 200).forEach(h => { const L = (h && h.dezenas || []).length; if (!L) return; cont[L] = (cont[L] || 0) + 1; if (cont[L] > vezes) { vezes = cont[L]; melhor = L; } });
  return melhor || reserva || 0;
}
function universo(cfg) { const u = []; if (cfg.universe === 100) for (let i = 0; i < 100; i++) u.push(i); else for (let i = cfg.start; i <= cfg.start + cfg.universe - 1; i++) u.push(i); return u; }

// calcChiQuadradoHistorico do Desktop.
function chiQuadrado(hist, cfg) {
  if (!hist || hist.length < 10) return null;
  const n = hist.length, u = cfg.superSete ? [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] : universo(cfg), N = u.length, freq = {};
  u.forEach(x => { freq[x] = 0; }); let total = 0;
  hist.forEach(h => (h.dezenas || []).forEach(x => { if (freq[x] !== undefined) { freq[x]++; total++; } }));
  const esperado = n * ((total / n) / N); if (esperado <= 0) return null;
  let chi2 = 0; u.forEach(x => { chi2 += Math.pow((freq[x] || 0) - esperado, 2) / esperado; });
  const df = N - 1, z = 1.645, h = 2 / (9 * df), critico = df * Math.pow(1 - h + z * Math.sqrt(h), 3);
  return { chi2: Math.round(chi2 * 100) / 100, n, significativo: chi2 >= critico };
}

class LaQualidade extends LitElement {
  static properties = { loteria: { type: String }, _v: { state: true } };
  createRenderRoot() { return this; }
  constructor() { super(); this._v = 0; this.hist = null; this.comp = null; this.bt = null; }
  connectedCallback() { super.connectedCallback(); this._carregar(); }
  updated(m) { if (m.has('loteria') && m.get('loteria') !== undefined) { this.comp = null; this.bt = null; this._carregar(); } }
  _att() { this._v++; }
  _numDez() { const L = R(), cfg = L.LOTERIA_CFG_PWA[this.loteria]; return (ultimosGerados.loteria === this.loteria && ultimosGerados.numDez) || cfg.min; }

  async _carregar() {
    const L = await regras(); this.hist = null; this._att();
    try { this.hist = await L._historicoBuscarLotePWA(this.loteria, 3000); } catch (e) { this.hist = []; }
    this._att();
  }

  // compararMotores do Desktop: lote pequeno (máx. 30) em cada motor, score médio de cada um. Não mexe nos jogos gerados.
  async _comparar() {
    const L = R(), l = this.loteria, numDez = this._numDez();
    const qty = Math.min(ultimosGerados.loteria === l && ultimosGerados.itens.length ? ultimosGerados.itens.length : 10, 30);
    this.comp = { ocupado: true }; this._att(); await espera();
    try {
      const base = ultimosGerados.loteria === l ? ultimosGerados.base : '24';
      // base ⭐ (só sorteios especiais): filtros e histórico do motor de IA saem só dos resultados especiais (como no Gerar Jogos)
      const hEsp = base === 'especial' ? await historicoDaBase(l, 'especial') : null;
      const [sorteados, filtros] = hEsp
        ? [await L._gjObterSorteadosCacheadoPWA(l), hEsp.length ? L._calcFiltrosEstatCorePWA(hEsp, l, numDez) : null]
        : await Promise.all([L._gjObterSorteadosCacheadoPWA(l), L._gjCalcFiltrosEstatCacheadoPWA(l, base, numDez)]);
      const m1 = L._gjGerarEstatPWA(l, numDez, [], [], qty, filtros, sorteados) || [];
      const h = hEsp || L._gjHistoricoDoCachePWA();
      const m2 = (h.length ? L._gerarComIAPWA(l, numDez, [], [], qty, h, sorteados) : null) || [];
      const media = js => js.length ? Math.round(js.reduce((a, j) => a + L._calcScoreJogoPWA(Array.from(j), filtros, l), 0) / js.length) : null;
      this.comp = { qty, m1: media(m1), m2: media(m2), n1: m1.length, n2: m2.length };
    } catch (e) { this.comp = { erro: e.message }; }
    this._att();
  }

  // backtestMotor do Desktop (até 100 concursos, 30 jogos cada), com os motores da v7.
  async _validar() {
    const L = R(), l = this.loteria, cfg = L.LOTERIA_CFG_PWA[l], numDez = this._numDez();
    const motor = ultimosGerados.loteria === l && ultimosGerados.modo === 'ia' ? 'm2' : 'm1';
    const hist = this.hist || [];
    if (hist.length < 20) { this.bt = { erro: sem(t('v7.fx.historico_insuficiente')) }; this._att(); return; }
    this.bt = { ocupado: true, feito: 0 }; this._att(); await espera();
    const asc = [...hist].sort((a, b) => (a.concurso || 0) - (b.concurso || 0)), N = asc.length, nTestar = Math.min(100, N - 10);
    const u = universo(cfg), porFaixa = {}; let testes = 0, total = 0;
    for (let idx = N - nTestar; idx < N; idx++) {
      if (idx < 10 || !this.isConnected) continue;
      const real = asc[idx]; if (!real || !real.dezenas) continue;
      const anterior = asc.slice(0, idx), setReal = new Set(real.dezenas.map(Number));
      let jogos = [];
      if (motor === 'm1') {
        try { const f = L._calcFiltrosEstatCorePWA(anterior, l, numDez); jogos = (f && L._gjGerarEstatPWA(l, numDez, [], [], 30, f, new Set())) || []; } catch (e) { jogos = []; }
      }
      while (jogos.length < 30) jogos.push(L._gerarJogoSimplesPWA(u, numDez, []));
      jogos.forEach(j => { if (!j || j.length < numDez) return; const a = Array.from(j).filter(n => setReal.has(Number(n))).length; porFaixa[a] = (porFaixa[a] || 0) + 1; total++; });
      testes++;
      if (testes % 5 === 0) { this.bt = { ocupado: true, feito: testes, de: nTestar }; this._att(); await espera(); }
    }
    if (!testes) { this.bt = { erro: sem(t('v7.fx.nao_concluir_validacao')) }; this._att(); return; }
    const K = dezenasSorteadas(asc.slice(-nTestar), numDez), topo = Math.min(numDez, K), comparativo = [];
    for (let p = Math.max(0, topo - 4); p <= topo; p++) {
      const obs = porFaixa[p] || 0;
      comparativo.push({ pontos: p, observado: obs, taxaObs: Math.round((total ? obs / total : 0) * 10000) / 100, taxaTeo: Math.round(probHiper(cfg.universe, K, numDez, p) * 10000) / 100 });
    }
    this.bt = { testes, total, comparativo, motor }; this._att();
  }

  _painel(cfg) {
    const L = R(), l = this.loteria, g = ultimosGerados.loteria === l ? ultimosGerados : null;
    if (!g || !g.itens.length) return html`<div class="vazio"><m3e-icon name="info"></m3e-icon><span>${sem(t('v7.fx.gere_jogos_primeiro_qualidade'))}</span>
      <m3e-button variant="tonal" @click=${() => ir('/gerar')}><m3e-icon slot="icon" name="casino"></m3e-icon>${sem(t('organizador.gerar_jogos_titulo'))}</m3e-button></div>`;
    const scores = g.filtros && !cfg.superSete ? g.itens.map(i => L._calcScoreJogoPWA(i.numeros, g.filtros, l)) : [];
    if (!scores.length) return html`<p class="meta">${sem(t('v7.fx.lote_sem_score'))}</p>`;
    const media = Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
    const baixo = scores.filter(s => s < 40).length, medio = scores.filter(s => s >= 40 && s < 70).length, alto = scores.filter(s => s >= 70).length;
    return html`<p class="meta">${sem(t('v7.fx.resumo_lote', { n: g.itens.length }))}</p>
      <div class="qd-tres">
        <div><small>${sem(t('v7.fx.minimo'))}</small><b class="qd-baixo">${Math.min(...scores)}</b></div>
        <div><small>${sem(t('v7.fx.medio'))}</small><b class="qd-medio">${media}</b></div>
        <div><small>${sem(t('v7.fx.maximo'))}</small><b class="qd-alto">${Math.max(...scores)}</b></div>
      </div>
      <h3>${sem(t('v7.fx.distribuicao_faixa_score'))}</h3>
      <div class="qd-barra">${baixo ? html`<i class="qd-baixo-bg" style=${'flex:' + baixo}></i>` : ''}${medio ? html`<i class="qd-medio-bg" style=${'flex:' + medio}></i>` : ''}${alto ? html`<i class="qd-alto-bg" style=${'flex:' + alto}></i>` : ''}</div>
      <div class="qd-legenda"><span>${sem(t('v7.fx.faixa_baixo', { n: baixo }))}</span><span>${sem(t('v7.fx.faixa_medio', { n: medio }))}</span><span>${sem(t('v7.fx.faixa_alto', { n: alto }))}</span></div>`;
  }

  render() {
    const L = R(), l = this.loteria;
    if (!L) return html`<div class="centro"><m3e-loading-indicator></m3e-loading-indicator></div>`;
    const cfg = L.LOTERIA_CFG_PWA[l], chi = this.hist ? chiQuadrado(this.hist, cfg) : null, c = this.comp, b = this.bt;
    return html`<div class="tela qualidade" style=${estiloLot(l)}>
      <header class="cabeca">
        <m3e-icon-button aria-label=${t('geral.voltar')} @click=${() => history.length > 1 ? history.back() : ir('/gerar')}><m3e-icon name="arrow_back"></m3e-icon></m3e-icon-button>
        ${iconeCab('verified')}<div class="cabeca-txt"><h1>${sem(t('v7.fx.painel_qualidade'))}</h1><p class="meta">${L.loterianome(l)}</p></div>
      </header>
      <m3e-form-field variant="outlined"><label slot="label">${sem(t('organizador.selecione_loteria'))}</label>
        <select .value=${l} @change=${e => ir('/qualidade/' + e.target.value)}>${L.LOTERIAS_HOME.map(x => html`<option value=${x} ?selected=${x === l}>${L.loterianome(x)}</option>`)}</select></m3e-form-field>

      <div class="solto em-colunas" style=${colunas(cfg.superSete ? 2 : 3, 3)}><section class="painel"><div class="res-tit"><m3e-icon name="verified"></m3e-icon><h2>${sem(t('v7.fx.painel_qualidade'))}</h2></div>
        ${this._painel(cfg)}
        <h3>${sem(t('v7.fx.teste_aleatoriedade'))}</h3>
        <p class="qd-chi">${!this.hist ? '…' : chi ? (chi.significativo ? sem(t('v7.fx.chi_desvio', { chi2: decimal(chi.chi2), n: chi.n })) : sem(t('v7.fx.chi_ok', { chi2: decimal(chi.chi2), n: chi.n }))) : sem(t('v7.fx.historico_insuficiente'))}</p>
        <p class="meta qd-nota">${sem(t('v7.fx.disclaimer_score'))}</p>
      </section>

      ${cfg.superSete ? html`<section class="painel"><p class="meta">${sem(t('v7.fx.comparador_indisponivel_ss'))}</p><p class="meta">${sem(t('v7.fx.validacao_indisponivel_ss'))}</p></section>` : html`
      <section class="painel"><div class="res-tit"><m3e-icon name="compare_arrows"></m3e-icon><h2>${sem(t('v7.fx.comparar_motores'))}</h2></div>
        ${!c ? html`<m3e-button variant="tonal" @click=${() => this._comparar()}><m3e-icon slot="icon" name="play_arrow"></m3e-icon>${sem(t('v7.fx.comparar_motores'))}</m3e-button>`
          : c.ocupado ? html`<div class="centro"><m3e-loading-indicator></m3e-loading-indicator><span class="meta">${sem(t('v7.fx.comparando_motores'))}</span></div>`
          : c.erro ? html`<p class="erro">${c.erro}</p>`
          : html`<p class="meta">${sem(t('v7.fx.lote_comparacao', { n: c.qty }))}</p>
            <div class="qd-dois"><div><small>${sem(t('v7.fx.motor1_classico'))}</small><b>${c.m1 ?? '—'}</b><span class="meta">${sem(t('v7.fx.n_jogos_gerados', { n: c.n1 }))}</span></div>
              <div><small>${sem(t('v7.fx.motor2_ia'))}</small><b>${c.m2 ?? '—'}</b><span class="meta">${sem(t('v7.fx.n_jogos_gerados', { n: c.n2 }))}</span></div></div>
            <m3e-button variant="text" @click=${() => this._comparar()}><m3e-icon slot="icon" name="refresh"></m3e-icon>${sem(t('v7.fx.comparar_motores'))}</m3e-button>`}
        <p class="meta qd-nota">${sem(t('v7.fx.disclaimer_comparador'))}</p>
      </section>

      <section class="painel"><div class="res-tit"><m3e-icon name="history"></m3e-icon><h2>${sem(t('v7.fx.validar_historico'))}</h2></div>
        ${!b ? html`<m3e-button variant="tonal" @click=${() => this._validar()}><m3e-icon slot="icon" name="play_arrow"></m3e-icon>${sem(t('v7.fx.validar_historico'))}</m3e-button>`
          : b.ocupado ? html`<div class="centro"><m3e-loading-indicator></m3e-loading-indicator><span class="meta">${sem(t('v7.fx.testando_concursos'))}${b.de ? ' ' + b.feito + '/' + b.de : ''}</span></div>`
          : b.erro ? html`<p class="meta">${b.erro}</p>`
          : html`<p class="meta">${sem(t('v7.fx.motor_testado'))} <b>${sem(t(b.motor === 'm2' ? 'v7.fx.motor_ia' : 'v7.fx.motor_estatistico'))}</b> · ${sem(t('v7.fx.n_concursos_testados', { n: b.testes }))} · ${sem(t('v7.fx.n_jogos_gerados_total', { n: b.total }))}</p>
            <table class="fx-tabela"><thead><tr><th></th><th>${sem(t('v7.fx.observado_dois_pontos')).replace(/:$/, '')}</th><th>${sem(t('v7.fx.esperado_dois_pontos')).replace(/:$/, '')}</th></tr></thead>
              <tbody>${b.comparativo.map(x => html`<tr><td><b>${sem(t('v7.fx.n_pontos', { n: x.pontos }))}</b></td>
                <td class=${x.taxaObs > x.taxaTeo ? 'qd-alto' : x.taxaObs < x.taxaTeo * 0.7 ? 'qd-baixo' : ''}><b>${decimal(x.taxaObs, 2)}%</b> <span class="meta">(${sem(t('v7.fx.n_jogos_parenteses', { n: x.observado }))})</span></td>
                <td>${decimal(x.taxaTeo, 2)}%</td></tr>`)}</tbody></table>
            <m3e-button variant="text" @click=${() => this._validar()}><m3e-icon slot="icon" name="refresh"></m3e-icon>${sem(t('v7.fx.validar_historico'))}</m3e-button>`}
        <p class="meta qd-nota">${sem(t('v7.fx.explicacao_backtest'))}</p>
      </section>`}</div>
    </div>`;
  }
}
customElements.define('la-qualidade', LaQualidade);
