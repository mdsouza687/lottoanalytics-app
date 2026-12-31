import { LitElement, html } from 'lit';
import { t } from '../lib/i18n.js';
import { dataTela } from '../lib/datas.js';
import { sb } from '../lib/supabase.js';
import { ir } from '../lib/rotas.js';
import { aviso } from '../lib/avisos.js';
import { puro } from '../lib/texto.js';
import { regras, R, estiloLot, garantirAguardaBilhete, concursoDoBolao, rotuloBaseEspecial, historicoDaBase } from '../lib/jogos.js';
import { ordemVolante } from '../lib/loterias.js';
import { imprimirVolantes } from '../lib/impressao.js';
import { imprimirListaJogos } from '../lib/folha-jogos.js';
import { meusBoloesOrganizador } from './organizador.js';
import { opcoesBoloes } from '../componentes/abas-boloes.js';
import { opcoesIa, selecionarNumerosIA } from '../lib/ia-numeros.js';
import { guardarGerados } from '../lib/jogos-gerados.js';
import { iconeCab } from '../lib/cabecalho.js';
import { colunas } from '../lib/colunas.js';

// Gerar Jogos — a união dos dois apps ativos. Do celular (renderGerarJogosOrganizador + _gjGerar): loteria, concurso
// vigente calculado sozinho, quantidade (limite do gestor), base histórica, os 7 modos (Normal/Filtrado, Aleatório
// puro, CSPRNG, PRNG com seed, Fechamento, Score com Top N, Motor de IA), dezenas por jogo com o preço, teimosinha
// (impressão/online), aviso de aposta acima da mínima, fixos e excluídos, troca de jogos repetidos, prévia paginada
// com o score de cada jogo e o custo total, Vincular ao bolão (aguarda o bilhete, custo 0) e Imprimir volantes.
// Do Desktop: fixos e excluídos marcados tocando nos números do volante e "Salvar para conferência" (jogos salvos)
// quando não há bolão. O motor é o do app ativo (lib/jogos.js → legado), sem reescrita.
const sem = s => puro(String(s || '').replace(/<[^>]+>/g, '')).trim();
const pad2 = n => String(n).padStart(2, '0');
const MODOS = ['normal', 'urna', 'crypto', 'seed', 'fechamento', 'score', 'ia'];
const ICONE_MODO = { normal: 'filter_alt', urna: 'casino', crypto: 'lock', seed: 'key', fechamento: 'lock_reset', score: 'star', ia: 'smart_toy' };
const BASES = ['6', '12', '24', '36', '48', '72', '96', 'historica'];
const PAGINA = 100;
// Aposta Espelho (ESPELHO_CFG do Desktop): o universo vira 2 grupos fixos; o principal sai do grupo A e o espelho do
// grupo B. "disjunto" = os dois jogos só não podem repetir números (na Lotomania isso dá o complemento exato).
const ESPELHO_CFG = { megasena: { grupoA: 30 }, quina: { grupoA: 40 }, timemania: { grupoA: 40 }, duplasena: { grupoA: 25 }, diasorte: { grupoA: 16 },
  maismilionaria: { grupoA: 25 }, powerball: { disjunto: true }, megamillions: { disjunto: true }, lotomania: { disjunto: true } };

class LaGerarJogos extends LitElement {
  static properties = { bolaoId: { type: String, attribute: 'bolao-id' }, _v: { state: true } };
  createRenderRoot() { return this; }
  constructor() {
    super(); this._v = 0; this.pronto = false;
    this.loteria = 'megasena'; this.qty = '1'; this.base = '24'; this.modo = 'normal'; this.seed = ''; this.topN = ''; this.numDez = '';
    this.teim = '1'; this.teimTipo = 'online'; this.marcas = {}; this.erro = ''; this.previa = null; this.boloes = []; this.destino = '';
    this.espelho = false; this.limite = 50000; this.concurso = null; this.concursoData = null; this.ocupado = false; this.vinculado = false;
  }
  _att() { this._v++; }

  async connectedCallback() {
    super.connectedCallback();
    const L = await regras();
    try {
      const { data: { user } } = await sb.auth.getUser();
      const [r, teto, boloes] = await Promise.all([
        sb.from('perfis').select('limite_geracao_jogos').eq('id', user && user.id).maybeSingle(),
        L._obterTetoJogosGeracaoPWA().catch(() => null), meusBoloesOrganizador().catch(() => [])
      ]);
      this.limite = Math.max(1, (r && r.data && r.data.limite_geracao_jogos) || teto || 50000);
      this.boloes = boloes;
    } catch (e) {}
    this.destino = this.bolaoId || '';
    // Números enviados das Análises (Desvios/Resultados → "Enviar ao gerador", como no Desktop): viram fixos.
    let env = null; try { env = JSON.parse(sessionStorage.getItem('la7_fixos_gerador') || 'null'); sessionStorage.removeItem('la7_fixos_gerador'); } catch (e) {}
    if (env && R().LOTERIA_CFG_PWA[env.l]) this.loteria = env.l;
    await this._trocarLoteria(this.loteria);
    if (env && Array.isArray(env.nums)) { const m = {}; env.nums.forEach(n => { m[n] = 'fixo'; }); this.marcas = m; }
    this.pronto = true; this._att();
  }

  _cfg() { return R().LOTERIA_CFG_PWA[this.loteria]; }
  _numDez() { const c = this._cfg(); return c.min === c.max ? c.min : (parseInt(this.numDez, 10) || c.min); }

  _opcoesTopN() {
    const c = this._cfg(), min = c.min || 6, uni = c.universe || c.max || 60, ops = [];
    for (let x = 4; x <= 12; x++) { const v = min + x; if (v > uni) break; ops.push(v); }
    if (!ops.length) ops.push(min + 4 > uni ? uni : min + 4);
    return ops;
  }

  _histDaBase(L) { return this.base === 'especial' ? (this._histEsp || []) : L._gjHistoricoDoCachePWA(); }

  async _trocarLoteria(l) {
    const L = R();
    this.loteria = l; const c = this._cfg();
    if (this.base === 'especial' && !rotuloBaseEspecial(l)) this.base = '24'; // a base ⭐ só existe nas loterias com sorteio especial
    this.numDez = String(c.min); this.teim = '1'; this.marcas = {}; this.espelho = false;
    this.iaQtd = { fixos: String(opcoesIa(l, 'fixos').padrao), excluir: String(opcoesIa(l, 'excluir').padrao) }; this.previa = null; this.erro = ''; this.vinculado = false;
    const ops = this._opcoesTopN(); this.topN = String(ops[Math.min(2, ops.length - 1)]);
    this.concurso = null; this.concursoData = null; this._att();
    const v = await concursoDoBolao(this.destino || this.bolaoId, l); // bolão de sorteio especial: concurso da edição especial
    if (this.loteria !== l) return; // trocou de novo enquanto calculava
    this.concurso = v.num; this.concursoData = v.data; this._att();
  }

  // Volante: cada toque alterna livre → fixo → excluído → livre (como os botões do volante do Desktop).
  _marcar(n) {
    const atual = this.marcas[n];
    if (!atual) this.marcas[n] = 'fixo'; else if (atual === 'fixo') this.marcas[n] = 'excluido'; else delete this.marcas[n];
    this.marcas = { ...this.marcas }; this._att();
  }
  _lista(tipo) { return Object.keys(this.marcas).filter(k => this.marcas[k] === tipo).map(Number).sort((a, b) => a - b); }

  _embaralhador() {
    const L = R();
    if (this.modo === 'crypto') return L._shuffleCryptoPWA;
    if (this.modo === 'seed') {
      let tx = this.seed.trim(); if (!tx) { tx = String(Math.floor(Math.random() * 1e9)); this.seed = tx; }
      const rng = L._mulberry32PWA(/^-?\d+$/.test(tx) ? (parseInt(tx) >>> 0) : L._seedFromStringPWA(tx));
      return a => L._shuffleSeededPWA(a, rng);
    }
    return L._shuffleArr;
  }

  // Troca (no próprio array) jogos repetidos: mesmas dezenas de um jogo ativo do bolão no mesmo concurso, ou do lote.
  async _trocarRepetidos(cfg, numDez, fixos, excluidos, jogos) {
    if (cfg.superSete || jogos.some(j => j._espelho)) return 0; // com espelho o par já sai sem repetição (trocar quebraria o par)
    const L = R(), sig = j => (Array.isArray(j) ? j : []).slice(0, numDez).slice().sort((a, b) => a - b).join(',');
    const existentes = {}, concurso = parseInt(this.concurso, 10);
    if (this.destino && concurso > 0) {
      const r = await sb.from('jogos').select('numeros').eq('bolao_id', this.destino).eq('loteria', this.loteria).eq('concurso_ref', concurso).eq('status', 'ativo').is('deleted_at', null);
      ((r && r.data) || []).forEach(x => { existentes[sig(x.numeros)] = 1; });
    }
    const universo = []; for (let i = cfg.start; i < cfg.start + cfg.universe; i++) if (excluidos.indexOf(i) < 0) universo.push(i);
    const vistos = {}; let trocados = 0;
    for (let k = 0; k < jogos.length; k++) {
      let j = jogos[k], sg = sig(j), trocou = false, guarda = 0;
      while ((existentes[sg] || vistos[sg]) && guarda < 500) {
        guarda++; trocou = true;
        const novo = L._gerarJogoSimplesPWA(universo, numDez, fixos);
        Object.keys(j).forEach(p => { if (p.charAt(0) === '_') novo[p] = j[p]; });
        jogos[k] = novo; j = novo; sg = sig(novo);
      }
      if (trocou) trocados++;
      vistos[sg] = 1;
    }
    return trocados;
  }

  async _gerar() {
    const L = R(), cfg = this._cfg(), numDez = this._numDez(), l = this.loteria;
    this.erro = ''; this.vinculado = false;
    if (numDez < cfg.min || numDez > cfg.max) { this.erro = sem(t('organizador.quantidade_invalida', { min: cfg.min, max: cfg.max })); this._att(); return; }
    const pedida = parseInt(this.qty, 10) || 1, qty = Math.min(this.limite, Math.max(1, pedida));
    if (pedida > this.limite) aviso(sem(t('organizador.limite_geracao_toast', { n: this.limite })));
    const fixos = this._lista('fixo'), excluidos = this._lista('excluido');
    if (fixos.length >= numDez) { this.erro = sem(t('organizador.fixos_demais')); this._att(); return; }
    const shuf = this._embaralhador();
    this.ocupado = true; this._att();
    aviso(sem(t('organizador.verificando_historico')));
    let sorteados, filtros;
    this._histEsp = null;
    try {
      if (this.base === 'especial') { // base ⭐: só os resultados dos sorteios especiais desta loteria
        this._histEsp = await historicoDaBase(l, 'especial');
        sorteados = await L._gjObterSorteadosCacheadoPWA(l);
        filtros = this._histEsp.length ? L._calcFiltrosEstatCorePWA(this._histEsp, l, numDez) : null;
      } else [sorteados, filtros] = await Promise.all([L._gjObterSorteadosCacheadoPWA(l), L._gjCalcFiltrosEstatCacheadoPWA(l, this.base, numDez)]);
    } catch (e) { sorteados = new Set(); filtros = null; }
    let jogos = null;
    try {
      if (this.modo === 'normal') jogos = L._gjGerarEstatPWA(l, numDez, fixos, excluidos, qty, filtros, sorteados);
      else if (this.modo === 'score') {
        if (!filtros || !filtros.scoreGlobalPorNum) { this.erro = sem(t('organizador.score_indisponivel_loteria')); return; }
        const topN = parseInt(this.topN, 10) || (cfg.min + 8);
        if (fixos.length || excluidos.length) jogos = L._gjFechamentoProporcionalPWA(l, numDez, fixos, excluidos, qty, filtros, topN);
        else {
          const rk = L._calcularScoreRankingPWA(l, filtros, excluidos, topN);
          if (!rk || rk.topDez.length < numDez) { this.erro = sem(t('organizador.topn_deve_ser_maior', { numDez })); return; }
          const inedito = j => !sorteados.has(j.slice(0, numDez).join(','));
          jogos = (L._topCombosPWA(rk.topDez, qty, numDez, fixos, filtros) || []).filter(inedito);
          if (jogos.length < qty) { // alguma combinação já foi sorteada: completa com as próximas da mesma lista
            const ja = new Set(jogos.map(String));
            for (const j of L._topCombosPWA(rk.topDez, qty + 20, numDez, fixos, filtros) || []) if (jogos.length < qty && inedito(j) && !ja.has(String(j))) { ja.add(String(j)); jogos.push(j); }
          }
        }
        if (jogos && !jogos.length) jogos = null;
      } else if (this.modo === 'ia') { const h = this._histDaBase(L); jogos = h.length ? L._gerarComIAPWA(l, numDez, fixos, excluidos, qty, h, sorteados) : null; }
      else jogos = L._gjGerarUrna(l, numDez, fixos, excluidos, qty, shuf, sorteados);
      if (!jogos) { this.erro = sem(t('organizador.universo_insuficiente')); return; }
      const esp = this.espelho && ESPELHO_CFG[l];
      if (esp) {
        // Mesma divisão do Desktop: ponderada pela frequência quando há estatística, senão aleatória.
        const uni = []; if (cfg.universe === 100) for (let i = 0; i < 100; i++) uni.push(i); else for (let i = cfg.start; i <= cfg.start + cfg.universe - 1; i++) uni.push(i);
        const N = this._histDaBase(L).length || 1, mf = N / uni.length, peso = {};
        uni.forEach(n => { peso[n] = filtros && filtros.freq ? Math.max((filtros.freq[n] || 0) / mf, 0.05) : 1; });
        const sortPond = (pool, q) => { const p = [...pool], out = []; while (out.length < q && p.length) { const tot = p.reduce((a, n) => a + (peso[n] || 0.05), 0); let r = Math.random() * tot, ix = 0; for (; ix < p.length - 1; ix++) { r -= (peso[p[ix]] || 0.05); if (r <= 0) break; } out.push(p[ix]); p.splice(ix, 1); } return out; };
        let gA, gB;
        if (esp.disjunto) { gA = uni.slice(); gB = uni.slice(); }
        else { gA = [...fixos, ...sortPond(uni.filter(n => !fixos.includes(n)), esp.grupoA - fixos.length)].sort((a, b) => a - b); const sa = new Set(gA); gB = uni.filter(n => !sa.has(n)); }
        const novos = [], vistos = new Set(); let guarda = 0;
        while (novos.length < qty && guarda < qty * 400 + 4000) {
          guarda++;
          const pr = L._gerarJogoSimplesPWA(gA.filter(n => !excluidos.includes(n)), numDez, fixos.filter(x => gA.includes(x)));
          const poolB = (esp.disjunto ? gB.filter(n => !pr.includes(n)) : gB).filter(n => !excluidos.includes(n));
          const ep = L._gerarJogoSimplesPWA(poolB, numDez, []);
          if (!pr || pr.length < numDez || !ep || ep.length < numDez) continue;
          const k = pr.slice().sort((a, b) => a - b).join(','); if (vistos.has(k)) continue; vistos.add(k);
          pr._espelho = ep.slice().sort((a, b) => a - b); novos.push(pr);
        }
        if (!novos.length) { this.erro = sem(t('organizador.universo_insuficiente')); return; }
        jogos = novos;
      }
      try { const n = await this._trocarRepetidos(cfg, numDez, fixos, excluidos, jogos); if (n) aviso(sem(t('organizador.jogos_repetidos_trocados', { n }))); } catch (e) { console.warn('[repetidos]', e && e.message); }
      jogos.forEach(j => { j._extras = L._gjSortearExtras(l, shuf); j._trevos = L._gjSortearTrevos(cfg, shuf); if (j._espelho) { j._espExtras = L._gjSortearExtras(l, shuf); j._espTrevos = L._gjSortearTrevos(cfg, shuf); } });
      this.previa = { loteria: l, numDez, filtros, pag: 0, jogos, itens: jogos.map(j => ({ numeros: Array.from(j), ssCols: j._ssCols || null, extras: j._extras, trevos: j._trevos, espelho: j._espelho ? { numeros: j._espelho, trevos: j._espTrevos, extras: j._espExtras } : null })) };
      guardarGerados(l, this.previa.itens, { filtros, numDez, modo: this.modo, base: this.base }); // para Conferir e as demais ferramentas (como o jogosGerados do Desktop)
    } finally { this.ocupado = false; this._att(); }
  }

  _concursos() {
    const c = parseInt(this.concurso, 10), n = parseInt(this.teim, 10) || 1, out = [];
    for (let i = 0; i < n; i++) out.push(c + i);
    return out;
  }

  async _vincular() {
    const L = R(), P = this.previa; if (!P) return;
    this.erroAcao = '';
    if (!this.destino) { this.erroAcao = sem(t('boloes.escolha_bolao')); this._att(); return; }
    { const cb = await concursoDoBolao(this.destino, P.loteria); if (cb.especial) { this.concurso = cb.num; this.concursoData = cb.data; } }
    if (!(parseInt(this.concurso, 10) > 0)) {
      const v = await concursoDoBolao(this.destino, P.loteria); this.concurso = v.num; this.concursoData = v.data;
      if (!(parseInt(this.concurso, 10) > 0)) { this.erroAcao = sem(t('organizador.concurso_nao_calculado')); this._att(); return; }
    }
    const sel = this._selecionados(P);
    if (!sel.length) { this.erroAcao = sem(t('v7.fx.selecione_ao_menos_1_jogo')); this._att(); return; }
    const concursos = this._concursos(), cStr = concursos.length > 1 ? concursos.map(String) : null, itens = [];
    concursos.forEach(cc => sel.forEach(j => {
      const extras = Object.assign({ mes: null, time: null, extra: null, ssCols: null, teimosinhaConcursos: null }, j.extras || {});
      if (j.ssCols) extras.ssCols = j.ssCols;
      if (cStr) { extras.teimosinhaConcursos = cStr; extras.teimosinhaTipo = this.teimTipo; }
      extras.aguarda_bilhete = true; // o custo só entra quando o bilhete for vinculado
      const item = { loteria: P.loteria, numeros: j.numeros, trevos: j.trevos || null, extras, concurso_ref: cc };
      if (j.espelho) item.espelho = { numeros: j.espelho.numeros, trevos: j.espelho.trevos || null, extras: Object.assign({}, extras, j.espelho.extras || {}, { ssCols: null }) };
      itens.push(item);
    }));
    this.ocupado = true; this._att();
    try {
      const { data: { user } } = await sb.auth.getUser();
      if (!user) { aviso(sem(t('geral.sessao_expirada'))); return; }
      const { data, error } = await sb.rpc('rpc_vincular_jogos_bolao', { p_jogos: itens, p_bolao_id: this.destino });
      if (error) throw error;
      await garantirAguardaBilhete(data);
      const n = (data || []).length, esperados = itens.reduce((a, it) => a + (it.espelho ? 2 : 1), 0); // o espelho é mais um jogo
      aviso(n < esperados ? sem(t('organizador.jogo_ja_existia_parcial', { n: esperados - n })) : '✓ ' + sem(t('organizador.jogos_vinculados')));
      for (const cc of concursos) await L._ijUpsertCustoRodada(this.destino, P.loteria, cc, 0, user.id); // só garante a rodada; custo 0
      this.vinculado = true; // fica na tela: os volantes continuam disponíveis para imprimir
    } catch (e) { this.erroAcao = sem(t('organizador.erro_adicionar_jogo', { msg: e.message })); }
    finally { this.ocupado = false; this._att(); }
  }

  async _salvarConferencia() {
    const P = this.previa; if (!P) return;
    const c = parseInt(this.concurso, 10) > 0 ? parseInt(this.concurso, 10) : null;
    if (!this._planos(P).length) { this.erroAcao = sem(t('v7.fx.selecione_ao_menos_1_jogo')); this._att(); return; }
    const payload = this._planos(P).map(j => ({ loteria: P.loteria, numeros: j.numeros, trevos: j.trevos || null, extras: Object.assign({}, j.extras || {}, j.ssCols ? { ssCols: j.ssCols } : {}), concurso_ref: c }));
    this.ocupado = true; this._att();
    try {
      const { error } = await sb.rpc('rpc_salvar_jogos_salvos', { p_jogos: payload });
      if (error) throw error;
      aviso('✓ ' + sem(t('organizador.jogos_salvos_conferencia')));
    } catch (e) { this.erroAcao = sem(t('organizador.erro_salvar_jogos', { msg: e.message })); }
    finally { this.ocupado = false; this._att(); }
  }

  // Lista "achatada": cada espelho vira mais um jogo (salvar e imprimir os volantes).
  // Seleção de jogos (janela "Gerar com IA" do Desktop, iaToggleUm/iaGetSelecionados): cada aposta tem a própria marca —
  // principal = 'i', espelho = 'i-e'. Tudo vem marcado; salvar, vincular, imprimir e conferir usam só as marcadas.
  _marcado(P, k) { return !P.desmarcados || !P.desmarcados.has(k); }
  _alternar(P, k, on) { P.desmarcados = P.desmarcados || new Set(); if (on) P.desmarcados.delete(k); else P.desmarcados.add(k); this._att(); }
  _todos(P, on) { P.desmarcados = new Set(); if (!on) P.itens.forEach((j, i) => { P.desmarcados.add(String(i)); if (j.espelho) P.desmarcados.add(i + '-e'); }); this._att(); }
  _contagem(P) { let s = 0, tt = 0; P.itens.forEach((j, i) => { tt++; if (this._marcado(P, String(i))) s++; if (j.espelho) { tt++; if (this._marcado(P, i + '-e')) s++; } }); return { s, tt }; }
  // Apostas marcadas, cada uma com o espelho só se ele também estiver marcado; espelho sozinho vira aposta própria.
  _selecionados(P) {
    const out = [];
    P.itens.forEach((j, i) => {
      const p = this._marcado(P, String(i)), e = j.espelho && this._marcado(P, i + '-e');
      if (p) out.push(e ? j : Object.assign({}, j, { espelho: null }));
      else if (e) out.push({ numeros: j.espelho.numeros, trevos: j.espelho.trevos, extras: j.espelho.extras, ssCols: null });
    });
    return out;
  }
  _planos(P) { const out = []; this._selecionados(P).forEach(j => { out.push(j); if (j.espelho) out.push({ numeros: j.espelho.numeros, trevos: j.espelho.trevos, extras: j.espelho.extras, ssCols: null }); }); return out; }
  // Imprimir jogos (doPrint do Desktop): folha com a lista das apostas marcadas.
  _imprimirLista() {
    const P = this.previa; if (!P) return;
    const sel = this._selecionados(P);
    if (!sel.length) { this.erroAcao = sem(t('v7.fx.selecione_ao_menos_1_jogo')); this._att(); return; }
    imprimirListaJogos(P.loteria, sel, { fixos: this._lista('fixo'), excluidos: this._lista('excluido'), concurso: parseInt(this.concurso, 10) > 0 ? this.concurso : '' });
  }
  _imprimir() { const P = this.previa; if (P) imprimirVolantes(P.loteria, this._planos(P), { n: parseInt(this.teim, 10) || 1, tipo: this.teimTipo }); }

  _aviso() {
    const L = R(), cfg = this._cfg(), n = this._numDez(), nc = parseInt(this.teim, 10) || 1;
    const qty = (parseInt(this.qty, 10) || 1) * (this.espelho && ESPELHO_CFG[this.loteria] ? 2 : 1); // o espelho é mais uma aposta
    const ex = cfg.hasTrevo ? cfg.trevosMin : 0, unit = L._custoApostaPWA(this.loteria, n, ex, null);
    const info = L._ijAvisoAcimaInfo(this.loteria, n, ex, null);
    return html`${info ? html`<p class="meta aviso-txt">${sem(L._ijAvisoAcimaTexto(this.loteria, info))}</p>` : ''}
      ${unit > 0 && (qty > 1 || nc > 1) ? html`<p class="meta">${sem(t('ij.gj_total', { qty, nc, valor: L._bMoneyLot(this.loteria, unit), total: L._bMoneyLot(this.loteria, unit * qty * nc) }))}</p>` : ''}`;
  }

  _volante() {
    const cfg = this._cfg(); if (cfg.superSete) return '';
    const nums = []; for (let i = cfg.start; i < cfg.start + cfg.universe; i++) nums.push(i);
    const f = this._lista('fixo').length, e = this._lista('excluido').length;
    return html`<p class="rotulo-campo">${sem(t('v7.gj.volante_titulo'))}</p>
      <p class="meta">${sem(t('v7.gj.volante_dica'))}</p>
      <div class="gj-volante">${ordemVolante(this.loteria, nums).map(n => html`<button type="button" class="gj-num ${this.marcas[n] || ''}" @click=${() => this._marcar(n)}
        aria-label=${n + ' ' + (this.marcas[n] ? sem(t('v7.gj.' + this.marcas[n])) : '')}>${pad2(n)}</button>`)}</div>
      <p class="meta gj-legenda"><span class="gj-num fixo">01</span> ${sem(t('v7.gj.fixo'))} (${f}) · <span class="gj-num excluido">02</span> ${sem(t('v7.gj.excluido'))} (${e})
        ${f || e ? html` · <a href="#" @click=${ev => { ev.preventDefault(); this.marcas = {}; this._att(); }}>${sem(t('geral.limpar'))}</a>` : ''}</p>
      <div class="gj-ia">${['fixos', 'excluir'].map(a => html`<div class="gj-ia-item">
        <m3e-form-field variant="outlined" class="gj-ia-qtd"><label slot="label">${sem(t('v7.gj.qtd'))}</label>
          <select .value=${this.iaQtd[a]} @change=${ev => { this.iaQtd[a] = ev.target.value; }}>${opcoesIa(this.loteria, a).ops.map(v => html`<option value=${String(v)} ?selected=${String(v) === this.iaQtd[a]}>${v}</option>`)}</select></m3e-form-field>
        <button type="button" class="la-btn" ?disabled=${!!this.iaOcupado} @click=${() => this._ia(a)}><m3e-icon name=${a === 'fixos' ? 'auto_awesome' : 'block'}></m3e-icon>${sem(t(a === 'fixos' ? 'v7.gj.fixos_ia' : 'v7.gj.excluir_ia'))}</button></div>`)}</div>`;
  }

  // "Fixos com IA" / "Excluir com IA" (Desktop): substitui o grupo escolhido, sem mexer no outro.
  async _ia(alvo) {
    const qtd = parseInt(this.iaQtd[alvo], 10) || 1, fixos = this._lista('fixo'), excl = this._lista('excluido');
    this.iaOcupado = alvo; this._att();
    try {
      const nums = await selecionarNumerosIA(this.loteria, alvo, qtd, this.base, fixos, excl);
      if (!nums) { aviso(sem(t('v7.gj.ia_sem_hist'))); return; }
      const tipo = alvo === 'fixos' ? 'fixo' : 'excluido', m = {};
      Object.keys(this.marcas).forEach(k => { if (this.marcas[k] !== tipo) m[k] = this.marcas[k]; });
      nums.forEach(n => { m[n] = tipo; });
      this.marcas = m;
      aviso(sem(t(alvo === 'fixos' ? 'v7.gj.ia_fixos_ok' : 'v7.gj.ia_excluir_ok', { n: nums.length })));
    } catch (e) { aviso(sem(t('geral.erro_enviar', { msg: e.message }))); }
    finally { this.iaOcupado = null; this._att(); }
  }

  _previaHtml() {
    const L = R(), P = this.previa, tot = P.jogos.length, np = Math.max(1, Math.ceil(tot / PAGINA));
    P.pag = Math.min(np - 1, Math.max(0, P.pag || 0));
    const ini = P.pag * PAGINA, fim = Math.min(tot, ini + PAGINA), cfg = L.LOTERIA_CFG_PWA[P.loteria];
    const custo = L._calcCustoJogoPWA(P.loteria, cfg.superSete ? 7 : P.numDez) * this._planos(P).length;
    const pager = np > 1 ? html`<div class="gj-pager">
      <m3e-icon-button ?disabled=${P.pag <= 0} @click=${() => { P.pag = 0; this._att(); }}><m3e-icon name="first_page"></m3e-icon></m3e-icon-button>
      <m3e-icon-button ?disabled=${P.pag <= 0} @click=${() => { P.pag--; this._att(); }}><m3e-icon name="chevron_left"></m3e-icon></m3e-icon-button>
      <span>${sem(t('organizador.pagina_x_de_y', { p: P.pag + 1, t: np }))}</span>
      <m3e-icon-button ?disabled=${P.pag >= np - 1} @click=${() => { P.pag++; this._att(); }}><m3e-icon name="chevron_right"></m3e-icon></m3e-icon-button>
      <m3e-icon-button ?disabled=${P.pag >= np - 1} @click=${() => { P.pag = np - 1; this._att(); }}><m3e-icon name="last_page"></m3e-icon></m3e-icon-button>
      <small class="meta">${sem(t('organizador.jogos_a_b_de_n', { a: ini + 1, b: fim, n: tot }))}</small></div>` : '';
    const linhas = [];
    // trevos, bola extra, mês da sorte e time do coração: iguais no jogo e na Aposta espelho dele (cada um tem os seus)
    const comp = x => { const ex = x.extras || {}; return html`
          ${x.trevos && x.trevos.length ? html`<span class="meta">${t('jogo.trevo_abrev')}</span>${x.trevos.map(n => html`<span class="bola trevo">${n}</span>`)}` : ''}
          ${ex.extra != null ? html`<span class="meta">+</span><span class="bola extra">${pad2(ex.extra)}</span>` : ''}
          ${ex.mes ? html`<span class="tag neutra">${L.MESES_PWA[Number(ex.mes) - 1] || ex.mes}</span>` : ''}
          ${ex.time != null && ex.time !== '' ? html`<span class="tag neutra">${L.LA_TIMEMANIA_TIMES[Number(ex.time)] || ex.time}</span>` : ''}`; };
    for (let i = ini; i < fim; i++) {
      const j = P.jogos[i], it = P.itens[i];
      const kp = String(i), ke = i + '-e';
      linhas.push(html`<li class=${this._marcado(P, kp) ? '' : 'gj-off'}><input type="checkbox" class="gj-chk" .checked=${this._marcado(P, kp)} aria-label=${String(i + 1)} @change=${e => this._alternar(P, kp, e.target.checked)}><span class="meta gj-i">${i + 1}.</span>
        <span class="bolas">${j._ssCols ? j._ssCols.map((c, ci) => html`<span class="ss-col"><small>${ci + 1}</small>${c.map(d => html`<span class="bola lot">${d}</span>`)}</span>`)
          : ordemVolante(P.loteria, j).map(n => html`<span class="bola lot">${pad2(n)}</span>`)}${comp(it)}</span>
        ${it.espelho ? html`<span class="bolas gj-esp ${this._marcado(P, ke) ? '' : 'gj-off'}"><input type="checkbox" class="gj-chk" .checked=${this._marcado(P, ke)} @change=${e => this._alternar(P, ke, e.target.checked)}><m3e-icon name="flip"></m3e-icon>${ordemVolante(P.loteria, it.espelho.numeros).map(n => html`<span class="bola lot">${pad2(n)}</span>`)}${comp(it.espelho)}</span>` : ''}
        ${P.filtros ? html`<span class="gj-score"><m3e-icon name="star"></m3e-icon>${L._calcScoreJogoPWA(j, P.filtros, P.loteria)}</span>` : ''}</li>`);
    }
    return html`<section class="la-cartao gj-previa" style=${estiloLot(P.loteria)}>
      <h2>${sem(t('organizador.jogos_gerados_n', { n: tot }))}</h2>
      <label class="gj-todos"><input type="checkbox" class="gj-chk" .checked=${this._contagem(P).s === this._contagem(P).tt} .indeterminate=${this._contagem(P).s > 0 && this._contagem(P).s < this._contagem(P).tt} @change=${e => this._todos(P, e.target.checked)}>${sem(t('v7.fx.selecionar_todos'))}
        <span class="meta">${sem(t('v7.gj.sel_contagem', { sel: this._contagem(P).s, total: this._contagem(P).tt }))}</span></label>
      ${pager}<ul class="gj-lista">${linhas}</ul>${pager}
      <p><b>${sem(t('organizador.custo_total_geracao', { valor: L._bMoneyLot(P.loteria, custo) }))}</b></p>
      ${this.vinculado ? html`<div class="entrar-aviso ok"><span>✓ ${sem(t('organizador.jogos_vinculados'))}</span></div>` : ''}
      ${this.erroAcao ? html`<div class="erro" role="alert"><span>${this.erroAcao}</span></div>` : ''}
      <div class="gj-acoes">
        ${this.boloes.length && !this.vinculado ? html`
          <m3e-form-field variant="outlined"><label slot="label">${sem(t('organizador.vincular_bolao_label'))}</label>
            <select .value=${this.destino} @change=${e => { this.destino = e.target.value; concursoDoBolao(this.destino, this.loteria).then(v => { this.concurso = v.num; this.concursoData = v.data; this._att(); }); }}><option value="">${sem(t('boloes.escolha_bolao'))}</option>
              ${opcoesBoloes(this.boloes, this.destino)}</select></m3e-form-field>
          <button type="button" class="la-btn ouro" ?disabled=${this.ocupado} @click=${() => this._vincular()}><m3e-icon name="link"></m3e-icon>${sem(t('organizador.vincular_ao_bolao'))}</button>` : ''}
        ${!this.vinculado ? html`<button type="button" class="la-btn" ?disabled=${this.ocupado} @click=${() => this._salvarConferencia()}><m3e-icon name="bookmark"></m3e-icon>${sem(t('organizador.salvar_conferencia_btn'))}</button>` : ''}
        <div class="gj-ferr">
          <button type="button" class="la-btn texto" @click=${() => ir('/ferramentas/estatisticas/' + P.loteria)}><m3e-icon name="query_stats"></m3e-icon>${sem(t('v7.fx.estatisticas'))}</button>
          <button type="button" class="la-btn texto" @click=${() => ir('/ferramentas/mais-sorteados/' + P.loteria)}><m3e-icon name="format_list_numbered"></m3e-icon>${sem(t('v7.fx.mais_sorteados'))}</button>
          <button type="button" class="la-btn texto" @click=${() => ir('/qualidade/' + P.loteria)}><m3e-icon name="verified"></m3e-icon>${sem(t('v7.fx.painel_qualidade'))}</button>
          <button type="button" class="la-btn texto" @click=${() => ir('/ferramentas/padroes/' + P.loteria)}><m3e-icon name="pie_chart"></m3e-icon>${sem(t('v7.fx.padroes'))}</button>
        </div>
        <button type="button" class="la-btn" @click=${() => ir('/conferir/' + P.loteria)}><m3e-icon name="fact_check"></m3e-icon>${sem(t('v7.conf.titulo'))}</button>
        <button type="button" class="la-btn" @click=${() => this._imprimir()}><m3e-icon name="print"></m3e-icon>${sem(t('organizador.imprimir_volantes'))}</button>
        <button type="button" class="la-btn" @click=${() => this._imprimirLista()}><m3e-icon name="list_alt"></m3e-icon>${sem(t('v7.fx.imprimir_jogos'))}</button>
        <button type="button" class="la-btn texto" @click=${() => { this.previa = null; this.vinculado = false; this._att(); }}><m3e-icon name="delete_sweep"></m3e-icon>${sem(t('organizador.limpar_jogos_gerados'))}</button>
        ${this.vinculado && this.bolaoId ? html`<button type="button" class="la-btn ouro" @click=${() => ir('/organizador/bolao/' + this.bolaoId)}><m3e-icon name="arrow_back"></m3e-icon>${sem(t('geral.voltar'))}</button>` : ''}
      </div>
    </section>`;
  }

  render() {
    if (!this.pronto) return html`<div class="gj"><div class="la-esqueleto" style="height:300px"></div></div>`;
    const L = R(), cfg = this._cfg();
    const campo = (rot, conteudo, cls = '') => html`<m3e-form-field variant="outlined" class=${cls}><label slot="label">${rot}</label>${conteudo}</m3e-form-field>`;
    const dez = []; for (let n = cfg.min; n <= cfg.max; n++) dez.push(n);
    const teimOps = cfg.teimosinha && cfg.teimosinha.length ? L._teimosinhaOpcoes(this.loteria, this.teimTipo) : [];
    return html`
      <div class="gj gerar-jogos" style=${estiloLot(this.loteria)}>
        <header class="la-cab">${iconeCab('casino')}<div><h1>${sem(t('organizador.gerar_jogos_titulo'))}</h1><p>${sem(t('v7.gj.desc', { n: this.limite }))}</p></div></header>
        <div class="gj-colunas"><div class="gj-col">
        <section class="la-cartao">
          <div class="la-secao-cab"><h2>${t('v7.gj.configuracao')}</h2></div>
          <div class="ij-linha">
            ${campo(sem(t('organizador.selecione_loteria')), html`<select .value=${this.loteria} @change=${e => this._trocarLoteria(e.target.value)}>
              ${Object.keys(L.LOTERIA_CFG_PWA).map(l => html`<option value=${l} ?selected=${l === this.loteria}>${L.loterianome(l)}</option>`)}</select>`)}
            ${campo(sem(t('organizador.qtd_jogos')), html`<input type="number" min="1" max=${this.limite} inputmode="numeric" .value=${this.qty} @input=${e => { this.qty = e.target.value; this._att(); }}>`)}
          </div>
          <p class="meta">${this.concurso ? sem(t('organizador.concurso_vigente_info', { n: this.concurso, data: dataTela(this.concursoData) || '—' })) : sem(t('organizador.calculando_concurso'))}</p>
          <div class="ij-linha">
            ${campo(sem(t('organizador.base_historica')), html`<select .value=${this.base} @change=${e => { this.base = e.target.value; }}>
              ${[...BASES, ...(rotuloBaseEspecial(this.loteria) ? ['especial'] : [])].map(v => html`<option value=${v} ?selected=${v === this.base}>${sem(v === 'especial' ? rotuloBaseEspecial(this.loteria) : v === 'historica' ? t('organizador.base_historica_opcao') : t('organizador.base_ultimos_n', { n: v }))}</option>`)}</select>`)}
            ${cfg.min !== cfg.max ? campo(sem(t('organizador.qtd_dezenas')), html`<select .value=${this.numDez} @change=${e => { this.numDez = e.target.value; this._att(); }}>
              ${dez.map(n => html`<option value=${String(n)} ?selected=${String(n) === this.numDez}>${sem(t('ij.n_numeros', { n }))}${cfg.superSete || cfg.fixo ? '' : ' · ' + L._bMoneyLot(this.loteria, L._custoApostaPWA(this.loteria, n, cfg.hasTrevo ? cfg.trevosMin : 0, null))}</option>`)}</select>`) : ''}
          </div>
          <p class="rotulo-campo">${sem(t('organizador.modo_geracao'))}</p>
          <div class="gj-modos em-colunas" style=${colunas(MODOS.length, 4, 3)}>${MODOS.map(m => html`<button type="button" id=${'gj-modo-' + m} class="gj-modo ${m === this.modo ? 'on' : ''}" aria-pressed=${m === this.modo} @click=${() => { this.modo = m; this._att(); }}>
            <m3e-icon name=${ICONE_MODO[m]}></m3e-icon><span>${sem(t('organizador.modo_' + m))}</span></button>`)}</div>
          ${MODOS.map(m => html`<m3e-tooltip for=${'gj-modo-' + m}>${sem(t('v7.fx.tt_' + (m === 'normal' ? 'filtrado' : m)))}</m3e-tooltip>`)}
          <p class="meta gj-modo-desc"><m3e-icon name="info"></m3e-icon>${sem(t('v7.fx.tt_' + (this.modo === 'normal' ? 'filtrado' : this.modo))).replace(/\s*\n\s*/g, ' ')}</p>
          ${this.modo === 'seed' ? campo(sem(t('organizador.seed_label')), html`<input type="text" placeholder=${sem(t('organizador.seed_placeholder'))} .value=${this.seed} @input=${e => { this.seed = e.target.value; }}>`) : ''}
          ${this.modo === 'score' ? campo(sem(t('organizador.topn_label')), html`<select .value=${this.topN} @change=${e => { this.topN = e.target.value; }}>
            ${this._opcoesTopN().map(v => html`<option value=${String(v)} ?selected=${String(v) === this.topN}>${sem(t('organizador.topn_opcao', { n: v, extra: v - cfg.min }))}</option>`)}</select>`) : ''}
          ${teimOps.length ? html`<div class="ij-linha">
            ${campo(sem(t('ij.teimosinha')), html`<select .value=${this.teim} @change=${e => { this.teim = e.target.value; this._att(); }}><option value="1">${sem(t('v7.gj.nao_usar'))}</option>
              ${teimOps.map(n => html`<option value=${String(n)} ?selected=${String(n) === this.teim}>${n} ${sem(t('organizador.concursos_plural'))}</option>`)}</select>`)}
            ${campo(sem(t('ij.teimosinha_tipo')), html`<select .value=${this.teimTipo} @change=${e => { this.teimTipo = e.target.value; this.teim = '1'; this._att(); }}>
              <option value="impressao" ?selected=${this.teimTipo === 'impressao'}>${sem(t('ij.tipo_impressao'))}</option><option value="online" ?selected=${this.teimTipo === 'online'}>${sem(t('ij.tipo_online'))}</option></select>`)}</div>` : ''}
          ${ESPELHO_CFG[this.loteria] ? html`<label class="ij-check"><m3e-checkbox ?checked=${this.espelho} @change=${e => { this.espelho = e.target.checked; this._att(); }}></m3e-checkbox>
            <m3e-icon name="flip"></m3e-icon>${sem(t('gerador.aposta_espelho'))}</label>` : ''}
          ${this._aviso()}
          ${this._volante()}
          ${this.erro ? html`<div class="erro" role="alert"><span>${this.erro}</span></div>` : ''}
          <button type="button" class="la-btn ouro" ?disabled=${this.ocupado} @click=${() => this._gerar()}><m3e-icon name="casino"></m3e-icon>${sem(t('organizador.gerar'))}</button>
        </section>
        </div><div class="gj-col">
        ${this.previa ? this._previaHtml() : html`<section class="la-cartao la-vazio"><m3e-icon name="casino"></m3e-icon><span>${t('v7.gj.vazio')}</span></section>`}
        </div></div>
      </div>`;
  }
}
customElements.define('la-gerar-jogos', LaGerarJogos);
