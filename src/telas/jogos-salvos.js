import { LitElement, html } from 'lit';
import { t, idiomaAtual } from '../lib/i18n.js';
import { sb } from '../lib/supabase.js';
import { ir } from '../lib/rotas.js';
import { aviso, confirmar, pedirTexto } from '../lib/avisos.js';
import { puro } from '../lib/texto.js';
import { regras, R, concursoVigente, estiloLot, concursoDoBolao } from '../lib/jogos.js';
import { ordemVolante } from '../lib/loterias.js';
import { meusBoloesOrganizador } from './organizador.js';
import { opcoesBoloes } from '../componentes/abas-boloes.js';
import { iconeCab } from '../lib/cabecalho.js';
import { colunas } from '../lib/colunas.js';

// Jogos salvos (renderJogosSalvosPWA do app ativo, igual ao Desktop): jogos guardados sem bolão (destino 'salvo'),
// agrupados por conjunto (lote_id), com nome, loteria, quantidade e data; renomear, excluir e vincular a um bolão
// (bolão + concurso, já sugerido o vigente). Vincular MOVE os jogos existentes (não duplica) e cada um leva o
// marcador aguarda_bilhete: o custo só entra quando o bilhete for vinculado; a rodada é garantida com custo 0.
const sem = s => puro(String(s || '').replace(/<[^>]+>/g, '')).trim();
const pad2 = n => String(n).padStart(2, '0');

class LaJogosSalvos extends LitElement {
  static properties = { _v: { state: true } };
  createRenderRoot() { return this; }
  constructor() { super(); this._v = 0; this.grupos = null; this.falha = ''; this.boloes = []; this.vinc = {}; }
  _att() { this._v++; }
  connectedCallback() { super.connectedCallback(); this._carregar(); }

  async _carregar() {
    await regras();
    const [r, boloes] = await Promise.all([
      sb.from('jogos').select('*').eq('destino', 'salvo').is('deleted_at', null).order('created_at', { ascending: false }),
      meusBoloesOrganizador().catch(() => [])
    ]);
    this.boloes = boloes;
    if (r.error) { this.falha = sem(t('organizador.erro_carregar_jogos_salvos', { msg: r.error.message })); this.grupos = []; this._att(); return; }
    const por = {}, ordem = [];
    (r.data || []).forEach(j => {
      const k = j.lote_id || j.id;
      if (!por[k]) { por[k] = { chave: k, nome: j.nome || R().loterianome(j.loteria), loteria: j.loteria, criado: j.created_at, jogos: [] }; ordem.push(k); }
      por[k].jogos.push(j);
    });
    this.grupos = ordem.map(k => por[k]);
    this._att();
  }

  async _renomear(g) {
    const novo = await pedirTexto(sem(t('organizador.novo_nome_conjunto')), 'text', g.nome);
    if (novo == null || !novo.trim()) return;
    const { error } = await sb.from('jogos').update({ nome: novo.trim() }).in('id', g.jogos.map(j => j.id));
    if (error) { aviso(sem(t('organizador.erro_salvar_jogos', { msg: error.message }))); return; }
    this._carregar();
  }

  async _excluir(g) {
    if (!(await confirmar(sem(t('organizador.confirma_excluir_conjunto', { nome: g.nome })), sem(t('geral.remover')), true))) return;
    const { error } = await sb.from('jogos').update({ deleted_at: new Date().toISOString() }).in('id', g.jogos.map(j => j.id));
    if (error) { aviso(sem(t('organizador.erro_salvar_jogos', { msg: error.message }))); return; }
    this._carregar();
  }

  async _abrirVinculo(g) {
    this.vinc[g.chave] = { bolao: '', concurso: '' }; this._att();
    const v = await concursoVigente(g.loteria);
    if (v && this.vinc[g.chave] && !this.vinc[g.chave].concurso) { this.vinc[g.chave].concurso = String(v); this._att(); }
  }

  async _vincular(g) {
    const st = this.vinc[g.chave], concurso = parseInt(st.concurso, 10);
    if (!st.bolao) { aviso(sem(t('boloes.escolha_bolao'))); return; }
    if (!concurso || concurso <= 0) { aviso(sem(t('organizador.concurso_obrigatorio'))); return; }
    try {
      const { data: { user } } = await sb.auth.getUser();
      for (const j of g.jogos) {
        const { error } = await sb.from('jogos').update({ destino: 'bolao', bolao_id: st.bolao, concurso_ref: concurso, extras: Object.assign({}, j.extras, { aguarda_bilhete: true }) }).eq('id', j.id);
        if (error) throw error;
      }
      await R()._ijUpsertCustoRodada(st.bolao, g.loteria, concurso, 0, user && user.id); // só garante a rodada; o custo entra com o bilhete
      delete this.vinc[g.chave];
      aviso('✓ ' + sem(t('organizador.jogos_vinculados')));
      this._carregar();
    } catch (e) { aviso(sem(t('organizador.erro_adicionar_jogo', { msg: e.message }))); }
  }

  _jogo(j, l) {
    const L = R(), ex = j.extras || {};
    const b = n => html`<span class="bola lot">${pad2(n)}</span>`;
    const time = l === 'timemania' && ex.time != null && ex.time !== '' ? (L.LA_TIMEMANIA_TIMES[Number(ex.time)] || ex.time) : null;
    const mes = l === 'diasorte' && ex.mes ? (L.MESES_PWA[Number(ex.mes) - 1] || ex.mes) : null;
    return html`<div class="bolas">${ex.ssCols && ex.ssCols.length
      ? ex.ssCols.map((c, i) => html`<span class="ss-col"><small>${i + 1}</small>${(c || []).map(d => html`<span class="bola lot">${d}</span>`)}</span>`)
      : ordemVolante(l, j.numeros).map(b)}
      ${j.trevos && j.trevos.length ? html`<span class="meta">${t('jogo.trevo_abrev')}</span>${j.trevos.map(n => html`<span class="bola trevo">${n}</span>`)}` : ''}
      ${time || mes ? html`<span class="tag neutra">${time || mes}</span>` : ''}</div>`;
  }

  render() {
    if (!this.grupos) return html`<div class="centro"><m3e-loading-indicator aria-label=${t('geral.carregando_pontos')}></m3e-loading-indicator></div>`;
    const L = R();
    return html`<div class="tela jogos-salvos">
      <header class="cabeca">
        <m3e-icon-button aria-label=${t('geral.voltar')} @click=${() => ir('/organizador')}><m3e-icon name="arrow_back"></m3e-icon></m3e-icon-button>
        ${iconeCab('bookmark')}<div class="cabeca-txt"><h1>${sem(t('organizador.jogos_salvos_titulo'))}</h1><p class="meta">${sem(t('organizador.jogos_salvos_desc'))}</p></div>
      </header>
      ${this.falha ? html`<div class="erro" role="alert"><span>${this.falha}</span></div>`
        : !this.grupos.length ? html`<section class="painel"><div class="vazio"><m3e-icon name="info"></m3e-icon><span>${sem(t('organizador.nenhum_jogo_salvo'))}</span></div></section>`
        : html`<div class="solto em-colunas" style=${colunas(this.grupos.length, 3)}>${this.grupos.map(g => { const st = this.vinc[g.chave]; return html`<section class="painel js-grupo" style=${estiloLot(g.loteria)}>
          <div class="js-cab"><div><b>${g.nome}</b><p class="meta">${L.loterianome(g.loteria)} · ${sem(t('organizador.n_jogos', { n: g.jogos.length }))} · ${new Date(g.criado).toLocaleDateString(idiomaAtual())}</p></div>
            <span><m3e-icon-button aria-label=${sem(t('v7.cg.editar'))} @click=${() => this._renomear(g)}><m3e-icon name="edit"></m3e-icon></m3e-icon-button>
              <m3e-icon-button aria-label=${sem(t('geral.remover'))} @click=${() => this._excluir(g)}><m3e-icon name="delete"></m3e-icon></m3e-icon-button></span></div>
          ${g.jogos.map(j => this._jogo(j, g.loteria))}
          ${st ? html`<div class="js-vinc">
            <m3e-form-field variant="outlined"><label slot="label">${sem(t('boloes.bolao_label'))}</label>
              <select .value=${st.bolao} @change=${e => { st.bolao = e.target.value; concursoDoBolao(st.bolao, g.loteria).then(v => { if (v.especial || !st.concurso) { st.concurso = String(v.num || ''); this._att(); } }); }}><option value="">${sem(t('boloes.escolha_bolao'))}</option>
                ${opcoesBoloes(this.boloes, st.bolao)}</select></m3e-form-field>
            <m3e-form-field variant="outlined"><label slot="label">${sem(t('organizador.numero_concurso'))}</label>
              <input type="number" min="1" inputmode="numeric" .value=${st.concurso} @input=${e => { st.concurso = e.target.value; }}></m3e-form-field>
            <button type="button" class="la-btn ouro" @click=${() => this._vincular(g)}><m3e-icon name="link"></m3e-icon>${sem(t('organizador.confirmar_vinculo'))}</button>
            <button type="button" class="la-btn texto" @click=${() => { delete this.vinc[g.chave]; this._att(); }}>${sem(t('geral.cancelar'))}</button></div>`
            : html`<button type="button" class="la-btn texto" @click=${() => this._abrirVinculo(g)}><m3e-icon name="link"></m3e-icon>${sem(t('organizador.vincular_a_um_bolao'))}</button>`}
        </section>`; })}</div>`}
    </div>`;
  }
}
customElements.define('la-jogos-salvos', LaJogosSalvos);
