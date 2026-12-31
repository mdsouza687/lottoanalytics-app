import { LitElement, html } from 'lit';
import { t, moeda, decimal, idiomaAtual, traduzirMemoria } from '../lib/i18n.js';
import { dataTela, diaMes } from '../lib/datas.js';
import { rpc } from '../lib/supabase.js';
import { aviso } from '../lib/avisos.js';
import { nomeLoteria } from '../lib/loterias.js';
import { pedirAssinatura } from '../componentes/assinatura.js';
import '../componentes/jogos-bolao.js';
import { tr } from '../lib/texto.js';
import { iconeCab } from '../lib/cabecalho.js';
import { colunas } from '../lib/colunas.js';

// Relatórios, igual ao app ativo (renderRelatorios / _relGrupoHtml / _relPremiadoHtml):
// filtro Ativos (n) | Inativos (n); um cartão por bolão com o total ganho; prêmios (loteria · concurso, valor,
// sua cota, % , valor da cota, taxa de administração, memória de cálculo, jogos, histórico de rodadas e
// "Confirmar recebimento" com assinatura); pagamentos confirmados; resultados sem prêmio recolhidos.
let filtro = 'ativos';
const dataCurta = iso => { const d = new Date(iso), h = new Date(); const dd = diaMes(String(d.getDate()).padStart(2, '0'), String(d.getMonth() + 1).padStart(2, '0')); return d.getFullYear() === h.getFullYear() ? dd : dd + '/' + String(d.getFullYear()).slice(-2); };
const dataHora = iso => { const d = new Date(iso), l = idiomaAtual(); return d.toLocaleDateString(l) + ' ' + d.toLocaleTimeString(l, { hour: '2-digit', minute: '2-digit' }); };

let ipCache = null;
async function meuIp() { if (ipCache) return ipCache; try { ipCache = (await (await fetch('https://api.ipify.org?format=json')).json()).ip || null; } catch (e) {} return ipCache; }

class LaRelatorios extends LitElement {
  static properties = { _grupos: { state: true }, _erro: { state: true } };
  createRenderRoot() { return this; }
  connectedCallback() { super.connectedCallback(); this._carregar(); }

  async _carregar() {
    try {
      const [rels, boloes] = await Promise.all([rpc('rpc_participante_meus_relatorios', undefined, 20000), rpc('rpc_participante_meus_boloes', undefined, 20000)]);
      const mapa = {}; (boloes || []).forEach(b => { mapa[b.bolao_id] = { nome: b.nome, encerrado: !!b.encerrado }; });
      const por = {}, ordem = [];
      (rels || []).forEach(r => { const id = r.bolao_id || '_sem'; if (!por[id]) { por[id] = []; ordem.push(id); } por[id].push(r); });
      this._grupos = ordem.map(id => { const i = mapa[id] || { nome: t('boloes.bolao_padrao'), encerrado: true }; return { id, nome: i.nome, encerrado: i.encerrado, rels: por[id] }; });
      this._erro = '';
    } catch (e) { this._erro = e.message === 'tempo' ? t('boloes.tempo_esgotado') : e.message; this._grupos = []; }
  }

  async _confirmarRecebimento(r) {
    const png = await pedirAssinatura(t('relatorios.confirmar_recebimento_titulo'), t('relatorios.confirmar_recebimento_desc'));
    if (!png) return;
    try { await rpc('rpc_participante_confirmar_recebimento', { p_relatorio_id: r.id, p_assinatura_png: png, p_ip_address: await meuIp(), p_user_agent: navigator.userAgent }); this._carregar(); }
    catch (e) { aviso(t('geral.erro_confirmar', { msg: e.message })); }
  }

  _premiado(r) {
    const c = r.conteudo || {};
    const cota = c.cotaInicio != null && c.cotaFim != null ? (c.cotaInicio === c.cotaFim ? t('boloes.no_n', { n: c.cotaInicio }) : t('boloes.no_a', { ini: c.cotaInicio, fim: c.cotaFim })) : '';
    const info = [cota && t('boloes.sua_cota') + ' ' + cota, c.pct_cota != null && decimal(c.pct_cota) + '%', c.valor_cota != null && t('boloes.th_valor_barra_cota') + ' ' + moeda(c.valor_cota),
      c.taxa_admin_valor > 0 && t('relatorios.taxa_administracao') + ' ' + moeda(c.taxa_admin_valor)].filter(Boolean);
    return html`
      <details class="rel-item premiado"><summary><m3e-icon name="trophy"></m3e-icon><b>${nomeLoteria(c.loteria)} · ${c.concurso || ''}</b>
        <span class="num ok">${moeda(c.valor_liquido_participante)}</span><span class="meta">${dataCurta(r.gerado_em)}</span></summary>
        <div class="rel-corpo">
          ${info.length ? html`<p class="meta">${info.join(' · ')}</p>` : ''}
          ${c.memoria_calculo ? html`<p class="meta">${traduzirMemoria(c.memoria_calculo)}</p>` : ''}
          ${(c.jogos || []).length ? html`<details><summary class="resumo-det"><m3e-icon name="casino"></m3e-icon>${t('historico.jogos')} (${c.jogos.length})</summary>
            <la-jogos-bolao .jogos=${c.jogos} .bilhetes=${[]} .info=${{}}></la-jogos-bolao></details>` : ''}
          ${(c.historicoRodadas || []).length ? html`<details><summary class="resumo-det">${t('relatorios.historico_rodadas')} (${c.historicoRodadas.length})</summary>
            <dl class="linhas num">${c.historicoRodadas.map(h => html`<dt>${t('historico.loteria_conc', { nome: nomeLoteria(h.loteria), n: h.concurso })}</dt><dd>${moeda(h.custo)}${h.dataSorteio ? ' · ' + dataTela(h.dataSorteio) : ''}</dd>`)}</dl></details>` : ''}
          ${r.recebimento_confirmado_em
            ? html`<p class="ok"><m3e-icon name="verified"></m3e-icon> ${t('relatorios.recebimento_confirmado_em', { data: dataHora(r.recebimento_confirmado_em) })}</p>`
            : html`<button type="button" class="la-btn ouro" @click=${() => this._confirmarRecebimento(r)}><m3e-icon name="check_circle"></m3e-icon>${t('relatorios.confirmar_recebimento_titulo')}</button>`}
        </div>
      </details>`;
  }

  _grupo(g) {
    const rels = g.rels.slice().sort((a, b) => String(b.gerado_em).localeCompare(String(a.gerado_em)));
    const prem = rels.filter(r => r.tipo === 'resultado_com_premio'), pagos = rels.filter(r => r.tipo === 'confirmacao_pagamento'), sem = rels.filter(r => r.tipo === 'resultado_sem_premio');
    const ganho = prem.reduce((a, r) => a + Number((r.conteudo || {}).valor_liquido_participante || 0), 0);
    return html`
      <section class="la-cartao"><div class="la-secao-cab"><h2>${g.nome}</h2>${ganho > 0 ? html`<span class="la-selo ok"><m3e-icon name="trophy"></m3e-icon>${moeda(ganho)}</span>` : ''}</div>
        <div class="solto em-colunas em-linhas rel-itens" style=${colunas(prem.length + pagos.length + (sem.length ? 1 : 0), 3)}>${prem.map(r => this._premiado(r))}
        ${pagos.map(r => html`<div class="rel-item"><m3e-icon name="verified" class="ok"></m3e-icon><span>${t('relatorios.pagamento_confirmado')}</span>
          <span class="num">${moeda((r.conteudo || {}).valor_pago)}</span><span class="meta">${dataCurta(r.gerado_em)}</span></div>`)}
        ${sem.length ? html`<details class="rel-item"><summary><m3e-icon name="description"></m3e-icon><span>${t('relatorios.sem_premio_n', { n: sem.length })}</span></summary>
          ${sem.map(r => html`<div class="rel-sub meta"><span>${nomeLoteria((r.conteudo || {}).loteria)} · ${(r.conteudo || {}).concurso || ''}</span><span>${dataCurta(r.gerado_em)}</span></div>`)}</details>` : ''}</div>
      </section>`;
  }

  render() {
    const g = this._grupos;
    let corpo;
    if (!g) corpo = html`<div class="la-esqueleto" style="height:220px"></div>`;
    else if (this._erro) corpo = html`<div class="la-cartao la-vazio" role="alert"><m3e-icon name="cloud_off"></m3e-icon><span>${t('relatorios.erro_carregar')}</span><button type="button" class="la-btn" @click=${() => this._carregar()}>${t('geral.tentar_de_novo')}</button></div>`;
    else if (!g.length) corpo = html`<div class="la-cartao la-vazio"><m3e-icon name="description"></m3e-icon><span>${tr('relatorios.nenhum_ainda')}</span></div>`;
    else {
      const ativos = g.filter(x => !x.encerrado), inativos = g.filter(x => x.encerrado), mostrar = filtro === 'inativos' ? inativos : ativos;
      corpo = html`
        <div class="la-abas" role="tablist">
          <button type="button" role="tab" aria-selected=${filtro === 'ativos'} class=${filtro === 'ativos' ? 'on' : ''} @click=${() => { filtro = 'ativos'; this.requestUpdate(); }}>${t('boloes.ativos_n', { n: ativos.length })}</button>
          <button type="button" role="tab" aria-selected=${filtro === 'inativos'} class=${filtro === 'inativos' ? 'on' : ''} @click=${() => { filtro = 'inativos'; this.requestUpdate(); }}>${t('boloes.inativos_n', { n: inativos.length })}</button>
        </div>
        ${mostrar.length ? mostrar.map(x => this._grupo(x)) : html`<div class="la-cartao la-vazio"><span>${filtro === 'inativos' ? t('relatorios.nenhum_bolao_inativo') : t('relatorios.nenhum_bolao_ativo')}</span></div>`}`;
    }
    return html`<div class="rl"><header class="la-cab">${iconeCab('description')}<div><h1>${t('nav.relatorios')}</h1><p>${t('v7.rl.sub')}</p></div></header>${corpo}</div>`;
  }
}
customElements.define('la-relatorios', LaRelatorios);
