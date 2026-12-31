import { LitElement, html } from 'lit';
import { t, moeda, idiomaAtual } from '../lib/i18n.js';
import { diaMes } from '../lib/datas.js';
import { sb } from '../lib/supabase.js';
import { ir } from '../lib/rotas.js';
import { aviso, confirmar, pedirTexto } from '../lib/avisos.js';
import { puro } from '../lib/texto.js';
import { iconeBolao, nomeLoteria, ordemVolante } from '../lib/loterias.js';
import { regras, R } from '../lib/jogos.js';
import { meusBoloesOrganizador, contarPalpitesPendentes } from './organizador.js';
import { separar } from '../componentes/abas-boloes.js';
import { iconeCab } from '../lib/cabecalho.js';
import { colunas } from '../lib/colunas.js';

// Palpites recebidos — igual nos dois apps ativos (renderPalpitesRecebidos do celular = _palpRender do Desktop):
// uso do limite por seção, total aguardando + por pessoa, "Vincular todos" (só os completos), cada palpite pendente
// com as dezenas, complemento de time do coração / mês de sorte quando faltar, Vincular / Recusar (com motivo) e o
// histórico (15 últimos). A entrada geral (renderPalpitesRecebidosGeral) lista os bolões do organizador com a contagem.
const sem = s => puro(String(s || '').replace(/<[^>]+>/g, '')).trim();
const pad2 = n => String(n).padStart(2, '0');
const conc = p => '#' + p.concursos[0] + (p.concursos.length > 1 ? ' (+' + (p.concursos.length - 1) + ')' : '');
const valor = p => Number(p.custo_unico || 0) * p.concursos.length;
const COR_STATUS = { pendente: 'warn', vinculado: 'ok', recusado: 'perigo' };

// Falta o time do coração (Timemania) ou o mês de sorte (Dia de Sorte)? Esses não entram no "Vincular todos".
function falta(p) {
  const ex = (((p.itens || [])[0]) || {}).extras || {};
  if (p.loteria === 'timemania' && (ex.time == null || ex.time === '')) return 'time';
  if (p.loteria === 'diasorte' && (ex.mes == null || ex.mes === '')) return 'mes';
  return null;
}

let falhas = {}; // id do palpite -> motivo de não ter sido vinculado no último "Vincular todos"

function bolas(item, l) {
  if (!item) return '';
  const L = R(), ex = item.extras || {};
  const b = n => html`<span class="bola">${pad2(n)}</span>`;
  const nomeTime = v => (L.LA_TIMEMANIA_TIMES && L.LA_TIMEMANIA_TIMES[Number(v)]) || v;
  const nomeMes = v => (L.MESES_PWA && L.MESES_PWA[Number(v) - 1]) || v;
  // trevos, bola extra, time e mês: iguais no jogo e na Aposta espelho dele (cada um tem os seus)
  const comp = x => { const ex = x.extras || {}; return html`
      ${x.trevos && x.trevos.length ? html`<span class="meta">${t('jogo.trevo_abrev')}</span>${x.trevos.map(n => html`<span class="bola trevo">${n}</span>`)}` : ''}
      ${ex.extra != null ? html`<span class="meta">+</span><span class="bola extra">${pad2(ex.extra)}</span>` : ''}
      ${l === 'timemania' && ex.time != null && ex.time !== '' ? html`<span class="tag neutra">${nomeTime(ex.time)}</span>` : ''}
      ${l === 'diasorte' && ex.mes != null && ex.mes !== '' ? html`<span class="tag neutra">${nomeMes(ex.mes)}</span>` : ''}`; };
  return html`
    <div class="bolas">${ex.ssCols
      ? ex.ssCols.map((c, i) => html`<span class="ss-col"><small>${i + 1}</small>${(c || []).map(d => html`<span class="bola">${d}</span>`)}</span>`)
      : ordemVolante(l, item.numeros).map(b)}${comp(item)}
    </div>
    ${item.espelho && item.espelho.numeros ? html`<div class="bolas"><m3e-icon name="flip"></m3e-icon>${ordemVolante(l, item.espelho.numeros).map(b)}${comp(item.espelho)}</div>` : ''}`;
}

class LaPalpitesRecebidos extends LitElement {
  static properties = { bolaoId: { type: String, attribute: 'bolao-id' }, _d: { state: true }, _erro: { state: true }, _ocupado: { state: true } };
  createRenderRoot() { return this; }
  constructor() { super(); this._sel = {}; }

  connectedCallback() { super.connectedCallback(); this._carregar(); }
  updated(m) { if (m.has('bolaoId') && m.get('bolaoId') !== undefined) this._carregar(); }

  async _carregar() {
    try {
      if (!this.bolaoId) {
        const lista = await meusBoloesOrganizador(true);
        const c = await contarPalpitesPendentes(lista.map(b => b.id));
        this._d = { geral: lista.slice().sort((a, b) => (c.porBolao[b.id] || 0) - (c.porBolao[a.id] || 0)), cont: c.porBolao };
        return;
      }
      await regras();
      const [b, r, ru] = await Promise.all([
        sb.from('boloes').select('nome').eq('id', this.bolaoId).maybeSingle(),
        sb.from('palpites').select('id,autor_nome,loteria,concursos,itens,custo_unico,status,motivo_recusa,criado_em').eq('bolao_id', this.bolaoId).order('criado_em', { ascending: false }).limit(80),
        sb.rpc('rpc_palpites_uso', { p_bolao_id: this.bolaoId }).then(x => x, () => null)
      ]);
      if (r.error) throw r.error;
      const lista = r.data || [];
      this._d = { nome: b.data && b.data.nome, pend: lista.filter(p => p.status === 'pendente'), hist: lista.filter(p => p.status !== 'pendente').slice(0, 15), uso: ru && ru.data };
    } catch (e) { this._erro = e.message; }
  }

  _secaoRotulo(s) { const m = String(s.semana || '').match(/^(\d{4})-(\d{2})-(\d{2})$/); return t('palpite.secao_' + s.idx) + (m ? ' · ' + t('palpite.semana_de', { d: diaMes(m[3], m[2]) }) : ''); }

  async _analisar(id, acao) {
    let motivo = null;
    if (acao === 'recusar') { motivo = await pedirTexto(t('palpite.motivo_prompt')); if (motivo === null) return; }
    else if (!(await confirmar(t('palpite.vincular_confirm'), sem(t('palpite.vincular_btn'))))) return;
    this._ocupado = true;
    try {
      const { error } = await sb.rpc('rpc_analisar_palpite', { p_palpite_id: id, p_acao: acao, p_motivo: motivo });
      if (error) throw error;
      delete falhas[id];
      aviso('✓ ' + sem(t(acao === 'vincular' ? 'palpite.vinculado_toast' : 'palpite.recusado_toast')));
      await this._carregar();
    } catch (e) { aviso(sem(t('palpite.erro_analisar', { msg: e.message }))); }
    this._ocupado = false;
  }

  async _vincularTodos(n) {
    if (!(await confirmar(t('palpite.vincular_todos_confirm', { n }), sem(t('palpite.vincular_todos_btn', { n }))))) return;
    this._ocupado = true;
    try {
      const { data, error } = await sb.rpc('rpc_vincular_todos_palpites', { p_bolao_id: this.bolaoId });
      if (error) throw error;
      falhas = {}; ((data && data.falhas) || []).forEach(f => { falhas[f.id] = f.msg; });
      const nf = ((data && data.falhas) || []).length;
      aviso('✓ ' + sem(t('palpite.todos_vinculados_toast', { n: (data && data.vinculados) || 0 })) + (nf ? ' · ' + sem(t('palpite.n_ficaram', { n: nf })) : ''));
      await this._carregar();
    } catch (e) { aviso(sem(t('palpite.erro_analisar', { msg: e.message }))); }
    this._ocupado = false;
  }

  async _completar(id, qual) {
    const v = this._sel[id] || '';
    if (v === '') { aviso(sem(t(qual === 'time' ? 'palpite.escolha_time' : 'palpite.escolha_mes'))); return; }
    this._ocupado = true;
    try {
      const { error } = await sb.rpc('rpc_completar_palpite_extras', { p_palpite_id: id, p_time: qual === 'time' ? parseInt(v, 10) : null, p_mes: qual === 'mes' ? parseInt(v, 10) : null });
      if (error) throw error;
      delete falhas[id]; delete this._sel[id];
      aviso('✓ ' + sem(t('palpite.complemento_salvo')));
      await this._carregar();
    } catch (e) { aviso(sem(t('palpite.erro_analisar', { msg: e.message }))); }
    this._ocupado = false;
  }

  _cabeca(titulo, sub, voltar) {
    return html`<header class="cabeca">
      <m3e-icon-button aria-label=${t('geral.voltar')} @click=${() => ir(voltar)}><m3e-icon name="arrow_back"></m3e-icon></m3e-icon-button>
      ${iconeCab('mail')}<div class="cabeca-txt"><h1>${titulo}</h1>${sub ? html`<p class="meta">${sub}</p>` : ''}</div></header>`;
  }

  _geral() {
    const d = this._d, { ativos, inativos } = separar(d.geral);
    return html`<div class="tela">
      ${this._cabeca(sem(t('palpite.recebidos_titulo')), sem(t('palpite.recebidos_geral_desc')), '/organizador')}
      ${!d.geral.length ? html`<section class="painel"><div class="vazio"><m3e-icon name="info"></m3e-icon><span>${t('organizador.nenhum_bolao_proprio')}</span></div></section>` : html`
        ${[['boloes.ativos_n', ativos], ['boloes.inativos_n', inativos]].filter(([, l]) => l.length).map(([k, l]) => html`${inativos.length ? html`<div class="la-secao-cab"><h2>${t(k, { n: l.length })}</h2></div>` : ''}
        <m3e-action-list class="painel em-colunas" style=${colunas(l.length, 3)}>${l.map(b => { const n = d.cont[b.id] || 0; return html`
          <m3e-list-action @click=${() => ir('/organizador/bolao/' + b.id + '/palpites')}>
            <span slot="leading" class="selo-icone"><m3e-icon name=${iconeBolao(b.icone)}></m3e-icon></span>
            <span class="nm">${b.nome}</span>
            <span slot="supporting-text" class=${n > 0 ? 'warn' : ''}>${sem(n > 0 ? t('palpite.n_aguardando', { n }) : t('palpite.nenhum_pendente'))}</span>
            <m3e-icon slot="trailing" name="chevron_right"></m3e-icon>
          </m3e-list-action>`; })}</m3e-action-list>`)}`}
    </div>`;
  }

  render() {
    if (this._erro) return html`<div class="tela">${this._cabeca(sem(t('palpite.recebidos_titulo')), '', '/organizador')}<div class="erro" role="alert"><span>${this._erro}</span></div></div>`;
    if (!this._d) return html`<div class="centro"><m3e-loading-indicator aria-label=${t('geral.carregando_pontos')}></m3e-loading-indicator></div>`;
    if (!this.bolaoId) return this._geral();
    const L = R(), { pend, hist, uso } = this._d;
    const total = pend.reduce((a, p) => a + valor(p), 0);
    const por = {}; pend.forEach(p => { const k = p.autor_nome || '?'; por[k] = por[k] || { n: 0, v: 0 }; por[k].n++; por[k].v += valor(p); });
    const nomes = Object.keys(por).sort((a, b) => por[b].v - por[a].v);
    const completos = pend.filter(p => !falta(p)).length;
    const secoes = uso && uso.limite != null ? (uso.secoes || []).filter(x => Number(x.usado) > 0) : [];
    const quando = s => new Date(s).toLocaleString(idiomaAtual(), { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
    return html`
      <div class="tela palpites-rec">
        ${this._cabeca(sem(t('palpite.recebidos_titulo')), this._d.nome, '/organizador/bolao/' + this.bolaoId)}
        <p class="meta">${sem(t('palpite.recebidos_desc'))}</p>

        ${secoes.length ? html`<section class="painel pr-lado"><h2>${sem(t('palpite.limite_titulo'))} · ${moeda(uso.limite)}</h2>
          <dl class="linhas">${secoes.map(x => html`<dt>${this._secaoRotulo(x)}</dt>
            <dd class=${Number(x.usado) > Number(uso.limite) ? 'perigo' : ''}>${moeda(x.usado)} / ${moeda(uso.limite)}</dd>`)}</dl></section>` : ''}

        ${pend.length ? html`<section class="painel pr-lado"><h2>${sem(t('palpite.total_aguardando'))}</h2>
          <dl class="linhas"><dt>${sem(t('palpite.n_palpites', { n: pend.length }))}</dt><dd class="destaque">${moeda(total)}</dd></dl>
          <h2>${sem(t('palpite.por_pessoa'))}</h2>
          <dl class="linhas">${nomes.map(nm => html`<dt>${nm} · ${sem(t('palpite.n_palpites', { n: por[nm].n }))}</dt><dd>${moeda(por[nm].v)}</dd>`)}</dl>
          ${completos ? html`<button type="button" class="la-btn ouro" ?disabled=${this._ocupado} @click=${() => this._vincularTodos(completos)}><m3e-icon name="link"></m3e-icon>${sem(t('palpite.vincular_todos_btn', { n: completos }))}</button>` : ''}
          ${pend.length > completos ? html`<p class="meta warn">${sem(t('palpite.n_precisam_complemento', { n: pend.length - completos }))}</p>` : ''}
        </section>` : ''}

        <section class="painel pr-pend"><h2>${sem(t('palpite.pendentes_titulo'))} (${pend.length})</h2>
          ${!pend.length ? html`<div class="vazio"><m3e-icon name="info"></m3e-icon><span>${sem(t('palpite.nenhum_pendente'))}</span></div>` : pend.map(p => {
            const f = falta(p);
            return html`<article class="palpite">
              <div class="palpite-cab"><b>${p.autor_nome || '?'}</b><span class="meta">${quando(p.criado_em)}</span></div>
              <p class="meta">${nomeLoteria(p.loteria)} · ${conc(p)} · ${moeda(valor(p))}</p>
              ${bolas((p.itens || [])[0], p.loteria)}
              ${f ? html`<p class="meta warn"><b>${sem(t(f === 'time' ? 'palpite.falta_time' : 'palpite.falta_mes'))}</b></p>
                <div class="palpite-compl">
                  <m3e-form-field variant="outlined"><label slot="label">${sem(t(f === 'time' ? 'palpite.escolha_time' : 'palpite.escolha_mes'))}</label>
                    <select @change=${e => { this._sel[p.id] = e.target.value; }}><option value=""></option>
                      ${f === 'time' ? (L.LA_TIMEMANIA_TIMES || []).map((nm, i) => html`<option value=${String(i)}>${nm}</option>`)
                        : (L.MESES_PWA || []).map((m, i) => html`<option value=${String(i + 1)}>${m}</option>`)}</select></m3e-form-field>
                  <button type="button" class="la-btn" ?disabled=${this._ocupado} @click=${() => this._completar(p.id, f)}>${sem(t('geral.salvar'))}</button>
                </div>` : ''}
              ${falhas[p.id] && !f ? html`<div class="erro" role="alert"><span>${falhas[p.id]}</span></div>` : ''}
              <div class="palpite-acoes">
                <button type="button" class="la-btn ouro" ?disabled=${this._ocupado} @click=${() => this._analisar(p.id, 'vincular')}><m3e-icon name="link"></m3e-icon>${sem(t('palpite.vincular_btn'))}</button>
                <button type="button" class="la-btn" ?disabled=${this._ocupado} @click=${() => this._analisar(p.id, 'recusar')}><m3e-icon name="close"></m3e-icon>${sem(t('palpite.recusar_btn'))}</button>
              </div>
            </article>`;
          })}
        </section>

        ${hist.length ? html`<section class="painel pr-lado"><h2>${sem(t('palpite.historico_titulo'))}</h2>
          <dl class="linhas">${hist.map(p => html`<dt>${p.autor_nome || '?'} · ${nomeLoteria(p.loteria)} ${conc(p)} · ${moeda(valor(p))}</dt>
            <dd class=${COR_STATUS[p.status] || ''}>${sem(t('palpite.status_' + p.status))}</dd>`)}</dl></section>` : ''}
      </div>`;
  }
}
customElements.define('la-palpites-recebidos', LaPalpitesRecebidos);
