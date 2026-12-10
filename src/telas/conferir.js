import { LitElement, html } from 'lit';
import { t, idiomaAtual } from '../lib/i18n.js';
import { sb } from '../lib/supabase.js';
import { ir } from '../lib/rotas.js';
import { puro } from '../lib/texto.js';
import { regras, R, estiloLot } from '../lib/jogos.js';
import { ultimosGerados } from '../lib/jogos-gerados.js';
import { imprimirConferencia } from '../lib/folha-jogos.js';
import { calcPremioJogo } from '../lib/premio-jogo.js';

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
    return nums.map(n => html`<span class="bola ${sorteadas.has(n) ? 'acerto' : 'errou'} ${ehEspelho ? 'espelho' : ''}">${this.loteria === 'supersete' ? n : pad2(n)}</span>`);
  }

  // bola extra, trevos, mês e time do jogo, marcados quando bateram
  _extras(j, res) {
    const L = R(), ex = j.extras || {}, out = [];
    if (ex.extra != null) out.push(html`<span class="meta">+</span><span class="bola extra ${Number(res.bolaExtra) === Number(ex.extra) ? 'acerto' : 'errou'}">${pad2(ex.extra)}</span>`);
    if (j.trevos && j.trevos.length) { const st = new Set((res.trevos || []).map(Number)); out.push(html`<span class="meta">${t('jogo.trevo_abrev')}</span>${j.trevos.map(tv => html`<span class="bola trevo ${st.has(Number(tv)) ? 'acerto' : 'errou'}">${tv}</span>`)}`); }
    if (ex.mes != null && ex.mes !== '') { const nome = L.MESES_PWA[Number(ex.mes) - 1] || ''; const hit = !!res.mes && String(res.mes).trim().toLowerCase() === nome.toLowerCase(); out.push(html`<span class="tag ${hit ? 'acerto-tag' : 'lot-tag'}">${nome}</span>`); }
    if (ex.time != null && ex.time !== '') { const nome = L.LA_TIMEMANIA_TIMES[Number(ex.time)] || ''; const nrm = x => String(x || '').replace(/\s*\/\s*/g, '/').replace(/\s+/g, ' ').trim().toLowerCase(); const hit = !!res.time && nrm(res.time) === nrm(nome); out.push(html`<span class="tag ${hit ? 'acerto-tag' : 'lot-tag'}">${nome}</span>`); }
    return out;
  }

  render() {
    const L = R(), l = this.loteria;
    const cab = html`<header class="cabeca">
      <m3e-icon-button aria-label=${t('geral.voltar')} @click=${() => history.length > 1 ? history.back() : ir('/gerar')}><m3e-icon name="arrow_back"></m3e-icon></m3e-icon-button>
      <div class="cabeca-txt"><h1>${sem(t('v7.conf.titulo'))}</h1><p class="meta">${L ? L.loterianome(l) : ''}</p></div></header>`;
    const seletor = L ? html`<m3e-form-field variant="outlined"><label slot="label">${sem(t('organizador.selecione_loteria'))}</label>
      <select .value=${l} @change=${e => ir('/conferir/' + e.target.value)}>${L.LOTERIAS_HOME.map(x => html`<option value=${x} ?selected=${x === l}>${L.loterianome(x)}</option>`)}</select></m3e-form-field>` : '';
    if (this.erro) return html`<div class="tela" style="max-width:720px">${cab}${seletor}<div class="erro" role="alert"><span>${this.erro}</span></div></div>`;
    if (!this.d) return html`<div class="centro"><m3e-loading-indicator aria-label=${t('geral.carregando_pontos')}></m3e-loading-indicator></div>`;
    const { res, lista, total } = this.d, sorteadas = new Set(res.dezenas.map(n => parseInt(n, 10)));
    const moedaLot = v => this.d.isUs ? 'US$ ' + Number(v || 0).toLocaleString(idiomaAtual()) : L._fmtBRL(v);
    const premiados = lista.filter(x => x.valor > 0), outros = lista.filter(x => !x.valor);
    const linha = x => html`<article class="conf-jogo ${x.valor ? 'premiado' : ''}">
      <div class="conf-cab"><m3e-icon name=${x.icone}></m3e-icon><span class="meta">${x.fonte}</span>
        <span class="tag ${x.valor ? 'ok' : 'neutra'}">${sem(t('v7.conf.n_acertos', { n: x.acertos, s: plural(x.acertos) }))}</span>
        <b class="conf-valor">${x.valor ? moedaLot(x.valor) : '—'}</b></div>
      <div class="bolas">${this._bolas(x.nums, (x.pr && x.pr.dezenasAcertadas) || sorteadas, x.j.ehEspelho)}${this._extras(x.j, res)}</div></article>`;
    return html`<div class="tela conferir" style=${'max-width:720px;' + estiloLot(l)}>
      ${cab}${seletor}
      ${!lista.length ? html`<section class="painel"><div class="vazio"><m3e-icon name="info"></m3e-icon><span>${sem(t('v7.conf.nenhum_jogo'))}</span></div>
        <m3e-button variant="filled" @click=${() => ir('/gerar')}><m3e-icon slot="icon" name="casino"></m3e-icon>${sem(t('organizador.gerar_jogos_titulo'))}</m3e-button></section>` : html`
      <section class="painel conf-resumo">
        <div><b class="ok">${moedaLot(total)}</b><small>${sem(t('v7.conf.total_ganho'))}</small></div>
        <div><b>${premiados.length}</b><small>${sem(t('v7.conf.premiados', { s: plural(premiados.length) }))}</small></div>
        <div><b>${lista.length}</b><small>${sem(t('v7.conf.conferidos'))}</small></div>
      </section>
      <section class="painel">
        <h2 class="res-tit"><m3e-icon name="target"></m3e-icon>${sem(t('v7.conf.resultado_oficial'))}<small class="meta">${sem(t('v7.conf.concurso_data', { n: res.concurso, data: res.data || '' }))}</small></h2>
        <div class="bolas">${res.dezenas.map(n => html`<span class="bola lot-cheia">${l === 'supersete' ? n : pad2(parseInt(n, 10))}</span>`)}
          ${res.bolaExtra != null ? html`<span class="meta">+</span><span class="bola extra">${pad2(res.bolaExtra)}</span>` : ''}
          ${res.trevos && res.trevos.length ? html`<span class="meta">${t('jogo.trevo_abrev')}</span>${res.trevos.map(tv => html`<span class="bola trevo">${tv}</span>`)}` : ''}
          ${res.mes ? html`<span class="tag lot-tag">${res.mes}</span>` : ''}${res.time ? html`<span class="tag lot-tag">${res.time}</span>` : ''}</div>
        ${res.dezenas2 && res.dezenas2.length ? html`<p class="rotulo-campo">${sem(t('resultado.segundo_sorteio'))}</p><div class="bolas">${res.dezenas2.map(n => html`<span class="bola lot-cheia">${pad2(parseInt(n, 10))}</span>`)}</div>` : ''}
      </section>
      <section class="painel">
        <h2 class="res-tit"><m3e-icon name="emoji_events"></m3e-icon>${sem(t('v7.conf.premiados_n', { n: premiados.length }))}</h2>
        ${premiados.length ? premiados.map(linha) : html`<div class="vazio"><m3e-icon name="info"></m3e-icon><span>${sem(t('v7.conf.nenhum_premiado'))}</span></div>`}
      </section>
      ${outros.length ? html`<details class="painel"><summary class="resumo-det">${sem(t('v7.conf.demais_jogos', { n: outros.length }))}</summary>${outros.map(linha)}</details>` : ''}
      <section class="painel conf-imprimir"><h2 class="res-tit"><m3e-icon name="print"></m3e-icon>${sem(t('v7.fx.imprimir'))}</h2>
        <div class="gj-ferr">
          <m3e-button variant="outlined" @click=${() => this._imprimir(false)}><m3e-icon slot="icon" name="list_alt"></m3e-icon>${sem(t('v7.fx.todos_os_jogos'))}</m3e-button>
          <m3e-button variant="outlined" @click=${() => this._imprimir(true)}><m3e-icon slot="icon" name="emoji_events"></m3e-icon>${sem(t('v7.fx.so_premiados'))}</m3e-button>
        </div></section>`}
    </div>`;
  }
}
customElements.define('la-conferir', LaConferir);
