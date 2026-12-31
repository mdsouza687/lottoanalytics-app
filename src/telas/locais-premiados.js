import { LitElement, html } from 'lit';
import { t, traduzirFaixa } from '../lib/i18n.js';
import { sb } from '../lib/supabase.js';
import { ir } from '../lib/rotas.js';
import { puro } from '../lib/texto.js';
import { regras, R, estiloLot } from '../lib/jogos.js';
import { iconeCab } from '../lib/cabecalho.js';
import { colunas } from '../lib/colunas.js';

// Locais premiados (_abrirLocaisPremiados + _locaisPremRender do app ativo, mesmo menu no celular e no Desktop): busca
// por lotérica, cidade ou UF; Todos | Físico | Digital; Filtros avançados (cidade ou UF, faixa de premiação, nome da
// lotérica, tipo de aposta simples ou bolão). Agrupado por faixa (do maior acerto para o menor; Dupla Sena por sorteio) e,
// dentro dela, por estado em ordem alfabética, cada local com canal, tipo de aposta, teimosinha, prêmio, nº apostados,
// cotas e prêmios. Dados: tabela locais_premiados; sem o concurso no banco, pergunta direto à Caixa (plano B do ativo).
// Rota: #/resultado/<loteria>/<concurso>/locais.
const sem = s => puro(String(s || '').replace(/<[^>]+>/g, '')).trim();
const cache = {};
const cmp = (a, b) => String(a).localeCompare(String(b), 'pt-BR');

class LaLocaisPremiados extends LitElement {
  static properties = { loteria: { type: String }, concurso: { type: String }, _v: { state: true } };
  createRenderRoot() { return this; }
  constructor() { super(); this._v = 0; this.d = null; this.falha = ''; this.F = { q: '', canal: 'todos', cidade: '', faixa: '', nome: '', aposta: 'todos' }; this.av = null; this.fechados = {}; }
  _att() { this._v++; }
  connectedCallback() { super.connectedCallback(); this._carregar(); }

  async _carregar() {
    const L = await regras(), key = this.loteria + ':' + this.concurso;
    if (cache[key]) { this.d = cache[key]; this._att(); return; }
    try {
      // 1º o banco (rápido); se não tiver este concurso (ou falhar), pergunta direto à Caixa
      let d = await sb.from('locais_premiados').select('total,faixas,rows').eq('loteria', this.loteria).eq('concurso', Number(this.concurso)).maybeSingle()
        .then(r => (r && !r.error && r.data && r.data.rows && r.data.rows.length) ? r.data : null, () => null);
      if (!d) d = await L._locaisBuscarNaCaixa(this.loteria, Number(this.concurso));
      d = d || { rows: [], faixas: [] };
      if (d.rows && d.rows.length) cache[key] = d;
      this.d = d;
    } catch (e) { this.falha = sem(t('resultado.locais_erro')); }
    this._att();
  }

  _nFiltros() { const F = this.F; return (F.cidade ? 1 : 0) + (F.faixa !== '' ? 1 : 0) + (F.nome ? 1 : 0) + (F.aposta !== 'todos' ? 1 : 0); }

  // Mesma ordem do ativo: faixa (maior acerto primeiro; Dupla Sena 1º/2º sorteio) → estado → cidade → lotérica.
  _secoes(vis) {
    const L = R();
    const rows = vis.map(x => { const m = String(x.c || '').match(/^(.*?)\s*\/\s*([A-Za-z]{2})\s*$/); return { ...x, _uf: m ? m[2].toUpperCase() : '', _mun: L._tituloCidade(m ? m[1] : (x.c || '')) }; });
    rows.sort((a, b) => (a.f - b.f) || (a.s - b.s) || cmp(a._uf || 'ZZ', b._uf || 'ZZ') || cmp(a._mun, b._mun) || cmp(a.u, b.u));
    const secoes = [], idxS = {};
    rows.forEach(x => {
      const ks = x.f + '|' + x.s;
      if (!idxS[ks]) { idxS[ks] = { chave: ks, f: x.f, s: x.s, n: 0, ufs: [], idxU: {} }; secoes.push(idxS[ks]); }
      const sec = idxS[ks]; sec.n++;
      const uf = x._uf || '—';
      if (!sec.idxU[uf]) { sec.idxU[uf] = { uf, itens: [] }; sec.ufs.push(sec.idxU[uf]); }
      sec.idxU[uf].itens.push(x);
    });
    return secoes;
  }

  /** Nome da faixa ("5 acertos") no idioma do aplicativo. */
  _faixa(i) { return traduzirFaixa((this.d.faixas && this.d.faixas[i]) || ''); }

  _card(x) {
    const L = R(), fx = this._faixa(x.f);
    const sorteio = x.s ? ' · ' + sem(t(x.s === 2 ? 'resultado.segundo_sorteio' : 'resultado.primeiro_sorteio')) : '';
    const canal = /dig|eletr/i.test(x.k) ? t('resultado.canal_digital') : (/multi/i.test(x.k) ? t('resultado.canal_multi') : t('resultado.canal_fisico'));
    const tipo = /^bol/i.test(x.b) ? sem(t('locais.bolao')) : (/^simples/i.test(x.b) ? sem(t('locais.simples')) : x.b);
    return html`<article class="loc-card">
      <b>${x.u || x.r || '—'}</b>
      <span class="meta">${x._mun}${x._uf ? '/' + x._uf : ''}</span>
      <span class="meta">${sem(canal)}${tipo ? ' · ' + tipo : ''}${x.t ? html` <span class="la-selo ouro">${sem(t('resultado.teimosinha_tag'))}</span>` : ''}</span>
      <span class="loc-premio">${fx}${sorteio} · ${L._fmtBRL(x.v)}</span>
      <small class="meta">${sem(t('resultado.locais_qtd'))}: ${x.n || '—'} · ${sem(t('resultado.locais_cotas'))}: ${x.o || 1}${x.q > 1 ? ' · ' + sem(t('resultado.locais_premios')) + ': ' + x.q : ''}</small>
    </article>`;
  }

  _avancado() {
    const W = this.av, d = this.d;
    return html`<section class="la-cartao loc-avancado">
      <h2>${sem(t('locais.filtros_avancados'))}</h2>
      <m3e-form-field variant="outlined"><label slot="label">${sem(t('locais.cidade_uf'))}</label><input .value=${W.cidade} @input=${e => { W.cidade = e.target.value; }}></m3e-form-field>
      <m3e-form-field variant="outlined"><label slot="label">${sem(t('locais.faixa'))}</label>
        <select .value=${W.faixa} @change=${e => { W.faixa = e.target.value; }}><option value="">${sem(t('locais.faixa_todas'))}</option>
          ${(d.faixas || []).map((_, i) => html`<option value=${String(i)} ?selected=${String(W.faixa) === String(i)}>${this._faixa(i)}</option>`)}</select></m3e-form-field>
      <m3e-form-field variant="outlined"><label slot="label">${sem(t('locais.nome_loterica'))}</label><input .value=${W.nome} @input=${e => { W.nome = e.target.value; }}></m3e-form-field>
      <p class="rotulo-campo">${sem(t('locais.tipo_aposta'))}</p>
      <div class="loc-chips">${[['todos', 'locais.todos_tipos'], ['simples', 'locais.simples'], ['bolao', 'locais.bolao']].map(([v, k]) => html`
        <m3e-filter-chip ?selected=${W.aposta === v} @click=${() => { W.aposta = v; this._att(); }}>${sem(t(k))}</m3e-filter-chip>`)}</div>
      <div class="loc-av-acoes">
        <m3e-button variant="text" @click=${() => { this.av = null; this._att(); }}>${sem(t('locais.cancelar'))}</m3e-button>
        <m3e-button variant="text" @click=${() => { this.av = { cidade: '', faixa: '', nome: '', aposta: 'todos' }; this._att(); }}>${sem(t('locais.limpar'))}</m3e-button>
        <m3e-button variant="filled" @click=${() => { Object.assign(this.F, { cidade: W.cidade.trim(), faixa: W.faixa, nome: W.nome.trim(), aposta: W.aposta }); this.av = null; this._att(); }}>${sem(t('locais.aplicar'))}</m3e-button>
      </div></section>`;
  }

  render() {
    const L = R(), F = this.F;
    const cab = html`<header class="la-cab">${iconeCab('location_on')}<div><h1>${sem(t('resultado.locais_titulo'))}</h1><p>${L ? L.loterianome(this.loteria) : ''} ${this.concurso}</p></div>
      <div class="la-cab-acoes"><button type="button" class="la-btn" @click=${() => ir('/resultado/' + this.loteria + '/' + this.concurso)}><m3e-icon name="arrow_back"></m3e-icon>${sem(t('resultado.concurso_n', { n: this.concurso }))}</button></div></header>`;
    const corpo = () => {
      if (this.falha) return html`<div class="la-cartao la-vazio" role="alert"><m3e-icon name="cloud_off"></m3e-icon><span>${this.falha}</span></div>`;
      if (!this.d) return html`<div class="la-esqueleto" style="height:240px" aria-label=${t('resultado.locais_carregando')}></div>`;
      if (!this.d.rows || !this.d.rows.length) return html`<section class="la-cartao"><div class="la-vazio"><m3e-icon name="info"></m3e-icon><span>${sem(t('resultado.locais_vazio'))}</span></div></section>`;
      // Bolão e Teimosinha (pedido de 12/12/2026) são atalhos ao lado de Todos | Físico | Digital
      const norm = v => String(v || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
      const vis = L._locaisFiltrar(this.d.rows, { ...F, canal: ['bolao', 'teimosinha'].includes(F.canal) ? 'todos' : F.canal })
        .filter(x => F.canal === 'bolao' ? norm(x.b) === 'bolao' : F.canal === 'teimosinha' ? !!x.t : true), nf = this._nFiltros();
      return html`
        <section class="la-cartao loc-barra">
          <m3e-form-field variant="outlined"><m3e-icon slot="prefix" name="search"></m3e-icon><label slot="label">${sem(t('locais.buscar'))}</label>
            <input type="search" .value=${F.q} @input=${e => { F.q = e.target.value; this._att(); }}></m3e-form-field>
          <div class="loc-chips">
            ${[['todos', 'locais.todos'], ['fisico', 'locais.fisico'], ['digital', 'locais.digital'], ['bolao', 'locais.bolao'], ['teimosinha', 'resultado.teimosinha_tag']].map(([v, k]) => html`
              <m3e-filter-chip ?selected=${F.canal === v} @click=${() => { F.canal = v; this._att(); }}>${sem(t(k))}</m3e-filter-chip>`)}
            <m3e-filter-chip ?selected=${nf > 0} @click=${() => { this.av = { cidade: F.cidade, faixa: F.faixa, nome: F.nome, aposta: F.aposta }; this._att(); }}>
              <m3e-icon slot="icon" name="tune"></m3e-icon>${sem(t('locais.filtros'))}${nf ? ' (' + nf + ')' : ''}</m3e-filter-chip>
          </div>
          <p class="la-linha-sub">${sem(t('locais.qtd_locais', { n: vis.length }))}</p>
        </section>
        ${this.av ? this._avancado() : ''}
        ${!vis.length ? html`<section class="la-cartao"><div class="la-vazio"><m3e-icon name="search_off"></m3e-icon><span>${sem(t('locais.nenhum'))}</span></div></section>`
          : this._secoes(vis).map(sec => html`<section class="la-cartao loc-secao">
            <h2>${this._faixa(sec.f)}${sec.s ? ' · ' + sem(t(sec.s === 2 ? 'resultado.segundo_sorteio' : 'resultado.primeiro_sorteio')) : ''} <span class="meta">(${sec.n})</span></h2>
            <div class="solto loc-ufs">${sec.ufs.map(g => { const k = sec.chave + '|' + g.uf, aberto = !this.fechados[k]; return html`
              <details style="--n:${Math.min(4, g.itens.length)};--m:${Math.min(3, g.itens.length)}" ?open=${aberto} @toggle=${e => { if (this.fechados[k] !== !e.target.open) { this.fechados[k] = !e.target.open; this._att(); } }}>
                <summary>${g.uf} <span class="meta">(${g.itens.length})</span></summary>
                ${aberto ? html`<div class="loc-lista em-colunas em-linhas" style=${colunas(g.itens.length, 4, 3)}>${g.itens.map(x => this._card(x))}</div>` : ''}
              </details>`; })}</div>
          </section>`)}
        <p class="meta loc-nota">${sem(t('resultado.locais_nota'))}</p>`;
    };
    return html`<div class="lo loc" style=${estiloLot(this.loteria)}>${cab}${corpo()}</div>`;
  }
}
customElements.define('la-locais-premiados', LaLocaisPremiados);
