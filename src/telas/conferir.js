import { LitElement, html } from 'lit';
import { t, idiomaAtual } from '../lib/i18n.js';
import { dataTela } from '../lib/datas.js';
import { sb } from '../lib/supabase.js';
import { ir } from '../lib/rotas.js';
import { puro } from '../lib/texto.js';
import { regras, R, estiloLot, logoLoteria } from '../lib/jogos.js';
import { ordemVolante } from '../lib/loterias.js';
import { ultimosGerados } from '../lib/jogos-gerados.js';
import { imprimirConferencia } from '../lib/folha-jogos.js';
import { calcPremioJogo } from '../lib/premio-jogo.js';
import { iconeCab } from '../lib/cabecalho.js';
import { colunas } from '../lib/colunas.js';

// Conferir Bilhetes (conferirTodos do Desktop 6.2.1): os jogos gerados nesta sessão + os jogos salvos e inseridos da
// loteria, conferidos contra o resultado mais recente. Resumo (total ganho · premiados · conferidos), o resultado
// oficial (com bola extra, trevos, 2º sorteio, mês e time), os premiados primeiro (maior prêmio, depois mais acertos)
// e os demais recolhidos. Prêmio de cada jogo = faixa "N acertos" do resultado (mesma regra do Desktop).
// Rota: #/conferir/<loteria>.
const sem = s => puro(String(s || '').replace(/<[^>]+>/g, '')).trim();
const pad2 = n => String(n).padStart(2, '0');
const plural = n => n !== 1 ? 's' : '';

class LaConferir extends LitElement {
  static properties = { loteria: { type: String }, _v: { state: true } };
  createRenderRoot() { return this; }
  constructor() { super(); this._v = 0; this.d = null; this.erro = ''; }
  connectedCallback() { super.connectedCallback(); this._carregar(); }
  updated(m) { if (m.has('loteria') && m.get('loteria') !== undefined) this._carregar(); }

  async _carregar() {
    const L = await regras(), l = this.loteria;
    this.d = null; this.erro = ''; this._v++;
    try {
      const [{ data: rr }, { data: salvos }] = await Promise.all([
        sb.from('resultados').select('dados').eq('loteria', l).maybeSingle(),
        sb.from('jogos').select('id,nome,numeros,trevos,extras,lote_id,created_at').eq('destino', 'salvo').eq('loteria', l).is('deleted_at', null).order('created_at', { ascending: true })
      ]);
      if (!rr || !rr.dados) { this.erro = sem(t('v7.conf.carregue_resultado')); this._v++; return; }
      const isUs = !!L.LOTERIA_AMERICANA[l], dd = rr.dados, r = isUs ? null : L._normalizarResultadoBr(dd);
      const res = isUs
        ? { concurso: dd.concurso, data: dd.data, dezenas: dd.dezenas || [], bolaExtra: dd.bolaExtra, faixas: (dd.faixas || []).map(f => ({ descricao: f.descricao, valorPremio: f.valorPremio })) }
        : { concurso: r.concurso, data: r.data, dezenas: r.dezenas || [], dezenas2: r.dezenas2, trevos: r.trevos, mes: l === 'diasorte' ? r.mes : null, time: l === 'timemania' ? r.time : null, faixas: r.faixas || [], faixas2: r.faixas2 || [] };
      const jogos = [];
      const g = ultimosGerados.loteria === l ? ultimosGerados.itens : [];
      g.forEach((j, i) => { jogos.push({ j, fonte: sem(t('v7.conf.gerado_n', { n: i + 1 })), icone: 'casino' }); if (j.espelho) jogos.push({ j: { ...j.espelho, espelho: null, ehEspelho: true }, fonte: sem(t('v7.conf.gerado_n', { n: i + 1 })), icone: 'flip' }); });
      (salvos || []).forEach((s, i) => jogos.push({ j: { numeros: s.numeros, trevos: s.trevos, extras: s.extras || {} }, fonte: (s.nome || L.loterianome(l)) + ' #' + (i + 1), icone: (s.extras && s.extras.manual) ? 'edit_note' : 'bookmark' }));
      const sorteadas = new Set(res.dezenas.map(n => parseInt(n, 10)));
      let total = 0;
      // Prêmio com as regras de cada loteria (_calcPremioJogo do Desktop): trevos, bola extra, mês, time, Dupla Sena…
      const lista = jogos.map(({ j, fonte, icone }, idx) => {
        const nums = (j.numeros || []).map(Number), pr = calcPremioJogo(l, j, res, L.LA_TIMEMANIA_TIMES) || { acertos: nums.filter(n => sorteadas.has(n)).length, valor: 0 };
        total += pr.valor;
        return { idx, j, nums, fonte, icone, acertos: pr.acertos, valor: pr.valor, pr };
      }).sort((a, b) => b.valor - a.valor || b.acertos - a.acertos);
      this.d = { res, isUs, lista, total, nGerados: g.length, nSalvos: (salvos || []).length };
    } catch (e) { this.erro = sem(t('geral.erro_enviar', { msg: e.message })); }
    this._v++;
  }

  // Imprimir conferência (_imprimirConferirImpl do Desktop): todos os jogos conferidos ou só os premiados.
  _imprimir(soPremiados) {
    const L = R(), d = this.d; if (!d) return;
    const moeda = v => d.isUs ? 'US$ ' + Number(v || 0).toLocaleString(idiomaAtual()) : L._fmtBRL(v);
    imprimirConferencia(this.loteria, d.res, d.lista.map(x => ({ j: x.j, valorNum: x.valor, valor: moeda(x.valor), acertos: x.acertos })), moeda(d.total), soPremiados);
  }

  _bolas(nums, sorteadas, ehEspelho) {
    return ordemVolante(this.loteria, nums).map(n => html`<span class="la-bola ${sorteadas.has(n) ? 'acerto' : ''} ${ehEspelho ? 'espelho' : ''}">${this.loteria === 'supersete' ? n : pad2(n)}</span>`);
  }

  // bola extra, trevos, mês e time do jogo, marcados quando bateram
  _extras(j, res) {
    const L = R(), ex = j.extras || {}, out = [];
    if (ex.extra != null) out.push(html`<span class="la-bola extra ${Number(res.bolaExtra) === Number(ex.extra) ? 'acerto' : ''}">${pad2(ex.extra)}</span>`);
    if (j.trevos && j.trevos.length) { const st = new Set((res.trevos || []).map(Number)); out.push(html`${j.trevos.map(tv => html`<span class="la-bola trevo ${st.has(Number(tv)) ? 'acerto' : ''}" title=${t('jogo.trevo_abrev')}>${tv}</span>`)}`); }
    if (ex.mes != null && ex.mes !== '') { const nome = L.MESES_PWA[Number(ex.mes) - 1] || ''; const hit = !!res.mes && String(res.mes).trim().toLowerCase() === nome.toLowerCase(); out.push(html`<span class="la-selo ${hit ? 'ok' : ''}">${nome}</span>`); }
    if (ex.time != null && ex.time !== '') { const nome = L.LA_TIMEMANIA_TIMES[Number(ex.time)] || ''; const nrm = x => String(x || '').replace(/\s*\/\s*/g, '/').replace(/\s+/g, ' ').trim().toLowerCase(); const hit = !!res.time && nrm(res.time) === nrm(nome); out.push(html`<span class="la-selo ${hit ? 'ok' : ''}">${nome}</span>`); }
    return out;
  }

  render() {
    const L = R(), l = this.loteria;
    const cab = html`<header class="la-cab">${iconeCab('fact_check')}<div><h1>${sem(t('v7.conf.titulo'))}</h1><p>${sem(t('v7.conf.sub'))}</p></div>
      ${L ? html`<label class="conf-lot"><small>${sem(t('v7.conf.loteria')).toUpperCase()}</small>
        <select .value=${l} aria-label=${sem(t('organizador.selecione_loteria'))} @change=${e => ir('/conferir/' + e.target.value)}>${L.LOTERIAS_HOME.map(x => html`<option value=${x} ?selected=${x === l}>${L.loterianome(x)}</option>`)}</select></label>` : ''}</header>`;
    if (this.erro) return html`<div class="conf" style=${estiloLot(l)}>${cab}<div class="la-cartao la-vazio" role="alert"><m3e-icon name="cloud_off"></m3e-icon><span>${this.erro}</span></div></div>`;
    if (!this.d) return html`<div class="conf">${cab}<div class="la-esqueleto" style="height:130px"></div><div class="la-esqueleto" style="height:90px"></div></div>`;
    const { res, lista, total } = this.d, sorteadas = new Set(res.dezenas.map(n => parseInt(n, 10)));
    const moedaLot = v => this.d.isUs ? 'US$ ' + Number(v || 0).toLocaleString(idiomaAtual()) : L._fmtBRL(v);
    const premiados = lista.filter(x => x.valor > 0), outros = lista.filter(x => !x.valor);
    const logo = logoLoteria(l);
    const linha = x => html`<article class="conf-jogo ${x.valor ? 'premiado' : ''}">
      <div class="conf-cab"><m3e-icon name=${x.icone}></m3e-icon><span class="la-linha-sub">${x.fonte}</span>
        <span class="la-selo ${x.valor ? 'ok' : ''}">${sem(t('v7.conf.n_acertos', { n: x.acertos, s: plural(x.acertos) }))}</span>
        <b class="conf-valor">${x.valor ? moedaLot(x.valor) : '—'}</b></div>
      <div class="la-bolas">${this._bolas(x.nums, (x.pr && x.pr.dezenasAcertadas) || sorteadas, x.j.ehEspelho)}${this._extras(x.j, res)}</div></article>`;
    return html`<div class="conf" style=${estiloLot(l)}>
      ${cab}
      ${!lista.length ? html`<section class="la-cartao la-vazio"><m3e-icon name="info"></m3e-icon><span>${sem(t('v7.conf.nenhum_jogo'))}</span>
        <button type="button" class="la-btn ouro" @click=${() => ir('/gerar')}><m3e-icon name="casino"></m3e-icon>${sem(t('organizador.gerar_jogos_titulo'))}</button></section>` : html`
      <section class="la-cartao">
        <div class="la-secao-cab"><span class="conf-oficial">${logo ? html`<span class="la-chip-lot"><img src=${logo} alt=${L.loterianome(l)} height="20"></span>` : ''}<h2>${sem(t('v7.conf.resultado_oficial'))}</h2></span>
          <span class="la-linha-sub">${sem(t('v7.conf.concurso_data', { n: res.concurso, data: dataTela(res.data) }))}</span></div>
        <div class="la-bolas">${ordemVolante(l, res.dezenas).map(n => html`<span class="la-bola">${l === 'supersete' ? n : pad2(parseInt(n, 10))}</span>`)}
          ${res.bolaExtra != null ? html`<span class="la-bola extra">${pad2(res.bolaExtra)}</span>` : ''}
          ${res.trevos && res.trevos.length ? res.trevos.map(tv => html`<span class="la-bola trevo" title=${t('jogo.trevo_abrev')}>${tv}</span>`) : ''}
          ${res.mes ? html`<span class="la-selo ouro">${res.mes}</span>` : ''}${res.time ? html`<span class="la-selo ouro">${res.time}</span>` : ''}</div>
        ${res.dezenas2 && res.dezenas2.length ? html`<p class="rotulo-campo">${sem(t('resultado.segundo_sorteio'))}</p><div class="la-bolas">${res.dezenas2.map(n => html`<span class="la-bola">${pad2(parseInt(n, 10))}</span>`)}</div>` : ''}
      </section>
      <div class="conf-indic">
        <div class="la-cartao"><small>${sem(t('v7.conf.total_ganho'))}</small><b class="ok">${moedaLot(total)}</b></div>
        <div class="la-cartao"><small>${sem(t('v7.conf.premiados', { s: plural(premiados.length) }))}</small><b>${premiados.length}</b></div>
        <div class="la-cartao"><small>${sem(t('v7.conf.conferidos'))}</small><b>${lista.length}</b></div>
      </div>
      <section class="la-cartao">
        <div class="la-secao-cab"><h2>${sem(t('v7.conf.premiados_n', { n: premiados.length }))}</h2></div>
        ${premiados.length ? html`<div class="solto em-colunas em-linhas" style=${colunas(premiados.length, 2, 1)}>${premiados.map(linha)}</div>` : html`<div class="la-vazio"><m3e-icon name="info"></m3e-icon><span>${sem(t('v7.conf.nenhum_premiado'))}</span></div>`}
      </section>
      ${outros.length ? html`<details class="la-cartao conf-demais"><summary>${sem(t('v7.conf.demais_jogos', { n: outros.length }))}</summary><div class="solto em-colunas em-linhas" style=${colunas(outros.length, 2, 1)}>${outros.map(linha)}</div></details>` : ''}
      <div class="res-acoes conf-imprimir">
        <button type="button" class="la-btn" @click=${() => this._imprimir(false)}><m3e-icon name="print"></m3e-icon>${sem(t('v7.fx.todos_os_jogos'))}</button>
        <button type="button" class="la-btn" @click=${() => this._imprimir(true)}><m3e-icon name="emoji_events"></m3e-icon>${sem(t('v7.fx.so_premiados'))}</button>
      </div>`}
    </div>`;
  }
}
customElements.define('la-conferir', LaConferir);
