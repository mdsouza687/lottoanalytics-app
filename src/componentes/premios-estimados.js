import { LitElement, html, render } from 'lit';
import { t, idiomaAtual, traduzirValor } from '../lib/i18n.js';
import { ir } from '../lib/rotas.js';
import { puro } from '../lib/texto.js';
import { aviso, alertar } from '../lib/avisos.js';
import { sb } from '../lib/supabase.js';
import { moeda } from '../lib/i18n.js';
import { regras, R, estiloLot, logoLoteria } from '../lib/jogos.js';
import { base, esperaResultado } from '../telas/agenda.js';
import { atualizarResultados, textoSemNovidade } from '../lib/resultados.js';
import { SORTEIOS_ESPECIAIS, CONCURSOS_ESPECIAIS_DATA, CONCURSOS_ESPECIAIS_INICIO_VENDAS, CONCURSOS_ESPECIAIS_PREMIO } from '../lib/especiais.js';
import { colunas } from '../lib/colunas.js';

// Prêmios estimados (_secaoPremiosEstimadosHtml do app ativo, embaixo de Meus Bolões): um cartão por loteria com o
// prêmio estimado (Cash nas americanas) que abre o resultado; o botão Atualizar em largura total no topo da grade (as 12 loterias ficam alinhadas, sem sobra) (portal da Caixa
// pelo administrador + função atualizar-resultados) com o Relatório de Atualização e o aviso quando nada mudou; e os
// cartões dos concursos especiais (estrela) do cadastro de especiais, do anúncio até 3 dias depois do sorteio — antes
// do sorteio mostram o prêmio oficial, depois convidam a ver o resultado daquele concurso exato.
const sem = s => puro(String(s || '').replace(/<[^>]+>/g, '')).trim();
const nomeEspecial = l => { const s = SORTEIOS_ESPECIAIS.find(x => x.loteria === l); return s ? sem(t('boloes.sorteio_' + s.valor)) : ''; };

// Concursos especiais (regra de 15/12/2026):
//  • o cartão do especial aparece a partir do INÍCIO DAS VENDAS da edição (CONCURSOS_ESPECIAIS_INICIO_VENDAS), em paralelo
//    ao cartão do concurso normal, apontando para o concurso especial e com o prêmio previsto dele;
//  • quando as apostas dos concursos normais se encerram (o próximo concurso da loteria JÁ É o especial), o cartão normal
//    some e fica só o especial;
//  • depois da apuração (o próximo concurso passou do especial), o especial some e volta o cartão normal.
async function especiaisDaVez(L) {
  const hoje = new Date(); hoje.setHours(0, 0, 0, 0);
  const dt = br => { const [d, m, a] = br.split('/').map(Number); return new Date(a, m - 1, d); };
  const out = [];
  for (const [l, datas] of Object.entries(CONCURSOS_ESPECIAIS_DATA)) for (const [conc, dataBR] of Object.entries(datas)) {
    const n = Number(conc), ini = (CONCURSOS_ESPECIAIS_INICIO_VENDAS[l] || {})[conc];
    if (ini && hoje < dt(ini)) continue; // vendas ainda não começaram
    let prox = null; try { const v = await L._concursoVigenteCachePWA(l); prox = v && v.concursoNum ? Number(v.concursoNum) : null; } catch (e) { /* sem resultado */ }
    if (prox && prox > n) continue; // já apurado
    const sorteio = dt(dataBR); if (!prox && hoje > new Date(sorteio.getFullYear(), sorteio.getMonth(), sorteio.getDate() + 2)) continue; // sem dado e já passou
    out.push({ l, concurso: n, data: dataBR, jaSorteou: false, premio: (CONCURSOS_ESPECIAIS_PREMIO[l] || {})[conc], soEspecial: prox === n });
  }
  return out;
}

class LaPremiosEstimados extends LitElement {
  // modo="inicio": sem título e sem o cartão Atualizar (o botão fica no cabeçalho da Página Inicial, como no Figma)
  static properties = { modo: { type: String }, _itens: { state: true }, _atualizando: { state: true }, _base: { state: true }, _tic: { state: true } };
  createRenderRoot() { return this; }
  connectedCallback() {
    super.connectedCallback(); this._carregar();
    // "Aguardando resultado" nos cartões: a cada 30 s (e ao voltar para o app) reavalia o horário e, enquanto espera, busca o resultado
    this._relogio = setInterval(() => this._passar(), 30000);
    this._aoVoltar = () => this._passar(); document.addEventListener('visibilitychange', this._aoVoltar);
  }
  disconnectedCallback() { super.disconnectedCallback(); clearInterval(this._relogio); document.removeEventListener('visibilitychange', this._aoVoltar); }
  _espera(l) { return esperaResultado(l, this._base && this._base[l]); }
  _passar() {
    if (document.hidden || !this._base) return;
    this._tic = Date.now();
    const antes = Object.keys(this._base).filter(l => this._espera(l).aguardando);
    base(antes.length > 0).then(b => {
      if (b === this._base) return;
      this._base = b;
      if (antes.some(l => !this._espera(l).aguardando)) this._carregar().then(() => this._premiosDaBase()); // saiu resultado: atualiza prêmio, concurso e sinal de jogo vigente
    }).catch(() => {});
  }
  /** Botão Atualizar resultados (também chamado pelo cabeçalho da Página Inicial). */
  atualizar() { return this._atualizar(); }
  // O prêmio do legado fica 5 min em cache; quando sai um resultado, vale o que acabou de chegar na base
  _premiosDaBase() {
    this._itens = (this._itens || []).map(x => { const b = this._base && this._base[x.l]; return b && typeof b.est === 'number' ? { ...x, p: { ...x.p, estimativa: moeda(b.est) } } : x; });
  }
  async _carregar() {
    const L = await regras();
    base().then(b => { this._base = b; }).catch(() => { this._base = {}; });
    // Sinal de jogo vigente (_loteriasComJogoVigente / _concursoEspecialVigente do celular): a bolinha pulsante no cartão
    // da loteria em que a pessoa tem jogo ainda não sorteado; o concurso especial tem a sua própria e não acende o cartão normal.
    const esp = await especiaisDaVez(L); this._esp = esp;
    const excluir = esp.map(e => ({ loteria: e.l, concurso: e.concurso }));
    // uma consulta só: os 11 cartões pediam juntos antes de o cache existir (11× resultados + 11× us_jackpots — auditoria 15/12/2026)
    await Promise.resolve(L._buscarPremiosTodos()).catch(() => {});
    const [itens, vig, vigEsp] = await Promise.all([
      Promise.all(L.LOTERIAS_HOME.map(l => L._buscarPremioAtual(l).then(p => ({ l, p }), () => ({ l, p: null })))),
      sb.rpc('rpc_participante_loterias_com_jogo_vigente', { p_excluir: excluir }).then(r => (r && r.data) || [], () => []),
      Promise.all(esp.map(e => sb.rpc('rpc_participante_concurso_vigente', { p_loteria: e.l, p_concurso: e.concurso }).then(r => !!(r && r.data), () => false)))
    ]);
    const comVig = new Set((vig || []).map(x => x.loteria));
    this._vigEsp = {}; esp.forEach((e, i) => { this._vigEsp[e.l + '|' + e.concurso] = vigEsp[i]; });
    const soEsp = new Set(esp.filter(e => e.soEspecial).map(e => e.l)); // concursos normais encerrados: fica só o especial
    this._itens = itens.filter(x => !soEsp.has(x.l)).map(x => ({ ...x, nome: L.loterianome(x.l), vigente: comVig.has(x.l) }));
  }

  async _atualizar() {
    this._atualizando = true;
    aviso(sem(t('geral.atualizando_resultados')));
    try {
      const r = await atualizarResultados();
      if (!r) return;
      this._relatorio(r);
      if (!r.houveNovidade) alertar(sem(textoSemNovidade(r.semSorteioHoje)));
      this._itens = null; this._carregar();
    } catch (e) { aviso(sem(t('geral.erro_atualizar_resultados', { msg: e.message }))); }
    finally { this._atualizando = false; }
  }

  // Relatório de Atualização (_abrirRelatorioAtualizacaoMobile): atualizadas · com erro · tempo, e uma linha por loteria
  // com o último concurso, a data e "acumulou" ou quantos ganhadores, marcando "novo resultado" e falhas.
  _relatorio({ rel, porLoteria, duracao }) {
    const L = R(); let ok = 0, erros = 0;
    const linhas = L.LOTERIAS_HOME.filter(k => rel && Object.prototype.hasOwnProperty.call(rel, k)).map(k => {
      const st = L._statusRelatorioLinha(rel[k] || ''); if (st.ok) ok++; else if (st.erro) erros++;
      const dados = porLoteria[k]; let sub = '—', dir = '';
      if (dados) {
        if (L.LOTERIA_AMERICANA[k]) {
          sub = sem(t('resultado.concurso_n', { n: dados.concurso })) + (dados.data ? ' · ' + dados.data : '');
          const top = Array.isArray(dados.faixas) ? dados.faixas[0] : null;
          if (top) dir = top.ganhadores === 0 ? ['warn', sem(t('resultado.acumulou'))] : ['ok', sem(t('resultado.ganh_abrev', { n: top.ganhadores }))];
        } else {
          const rn = L._normalizarResultadoBr(dados), top = Array.isArray(rn.faixas) ? rn.faixas[0] : null;
          sub = sem(t('resultado.concurso_n', { n: rn.concurso })) + (rn.data ? ' · ' + rn.data : '');
          if (rn.acumulado) dir = ['warn', sem(t('resultado.acumulou'))]; else if (top) dir = ['ok', sem(t('resultado.ganh_abrev', { n: top.ganhadores }))];
        }
      }
      if (st.erro && !dados) dir = ['perigo', sem(t('geral.falha'))];
      return { k, nome: L.loterianome(k), sub, novo: st.ok, falha: st.erro && !dados, dir };
    });
    const d = document.createElement('m3e-dialog');
    render(html`<span slot="header">${sem(t('geral.relatorio_atualizacao'))}</span>
      <div class="rel-atual">
        <div class="rel-stats">
          <div><m3e-icon name="check_circle" class="ok"></m3e-icon><b>${ok}</b><small>${sem(t('geral.atualizadas'))}</small></div>
          <div><m3e-icon name="warning" class=${erros ? 'warn' : ''}></m3e-icon><b>${erros}</b><small>${sem(t('geral.com_erro'))}</small></div>
          <div><m3e-icon name="schedule"></m3e-icon><b>${duracao}s</b><small>${sem(t('geral.tempo'))}</small></div>
        </div>
        <p class="rotulo-campo">${sem(t('geral.detalhes_por_loteria'))}</p>
        ${linhas.map(x => html`<div class="rel-linha ${x.falha ? 'falha' : ''}" style=${estiloLot(x.k)}><span class="p-ponto"></span>
          <div class="rel-nome"><b>${x.nome}</b><small class="meta">${x.sub}${x.novo ? html` · <span class="ok">${sem(t('geral.novo_resultado'))}</span>` : ''}</small></div>
          ${x.dir ? html`<b class=${x.dir[0]}>${x.dir[1]}</b>` : ''}</div>`)}
      </div>
      <div slot="actions"><m3e-button variant="filled"><m3e-dialog-action return-value="ok">OK</m3e-dialog-action></m3e-button></div>`, d);
    (document.querySelector('m3e-theme') || document.body).appendChild(d);
    d.addEventListener('closed', () => d.remove());
    requestAnimationFrame(() => d.show());
  }

  _topo(l, nome, vigente) {
    const src = logoLoteria(l);
    return html`<span class="pe-topo">${src ? html`<span class="la-chip-lot"><img src=${src} alt=${nome} height="20"></span>` : html`<span class="pe-nome"><span class="p-ponto"></span>${nome}</span>`}
      ${vigente ? html`<span class="jogo-vigente-dot" title=${sem(t('geral.jogo_vigente_titulo'))}></span>` : ''}</span>`;
  }

  // "Concurso 3085 · terça": próximo concurso e dia do sorteio (Agenda)
  _proximo(l) {
    const b = this._base && this._base[l];
    if (!b || !b.ultNum) return '';
    const dia = b.proxData ? b.proxData.toLocaleDateString(idiomaAtual(), { weekday: 'long' }) : '';
    return html`<small class="meta pe-prox"><span>${sem(t('resultado.concurso_n', { n: Number(b.ultNum) + 1 }))}</span>${dia ? html`<span>${dia}</span>` : ''}</small>`;
  }

  // Cartão durante a janela do sorteio, enquanto o resultado de hoje não chega
  _aguardando(l, n) {
    return html`<span class="pe-aguardando" role="status"><span class="ini-aguardando-pontos" aria-hidden="true"><i></i><i></i><i></i></span><b>${t('v7.ini.aguardando')}</b></span>
      ${n ? html`<small class="meta pe-prox">${sem(t('resultado.concurso_n', { n }))}</small>` : ''}`;
  }

  _cartao({ l, p, nome, vigente }) {
    if (this._espera(l).aguardando) { const b = this._base[l];
      return html`<button type="button" class="pe-card" style=${estiloLot(l)} title=${sem(t('geral.ver_resultado_ultimo'))} @click=${() => ir('/resultado/' + l)}>
        ${this._topo(l, nome, vigente)}${this._aguardando(l, b.proxNum || (b.ultNum ? b.ultNum + 1 : 0))}
      </button>`; }
    return html`<button type="button" class="pe-card" style=${estiloLot(l)} title=${sem(t('geral.ver_resultado_ultimo'))} @click=${() => ir('/resultado/' + l)}>
      ${this._topo(l, nome, vigente)}
      <small class=${this.modo === 'inicio' ? 'meta' : 'vh'}>${sem(t('geral.premio_estimado')).replace(/:$/, '')}</small>
      <b class="num">${traduzirValor((p && p.estimativa) || '—')}</b>
      ${p && p.cash ? html`<small class="meta">Cash ${traduzirValor(p.cash)}</small>` : ''}
      ${this._proximo(l)}
    </button>`;
  }

  _especial(e) {
    const valor = e.premio ? 'R$ ' + (e.premio >= 1e9 ? (e.premio / 1e9).toLocaleString(idiomaAtual()) + ' ' + sem(t('v7.pe.bilhao')) : (e.premio / 1e6).toLocaleString(idiomaAtual()) + ' ' + sem(t('v7.pe.milhoes'))) : '—';
    return html`<button type="button" class="pe-card pe-especial" style=${estiloLot(e.l)} @click=${() => ir('/resultado/' + e.l + (e.jaSorteou ? '/' + e.concurso : ''))}>
      ${this._topo(e.l, R().loterianome(e.l), this._vigEsp && this._vigEsp[e.l + '|' + e.concurso])}
      <span class="pe-nome pe-esp-nome"><m3e-icon name="star"></m3e-icon>${nomeEspecial(e.l) || R().loterianome(e.l)}</span>
      ${this._espera(e.l).aguardando && this._base[e.l].proxNum === e.concurso ? this._aguardando(e.l, e.concurso) : e.jaSorteou ? html`<small class="meta">${sem(t('resultado.concurso_n', { n: e.concurso }))}</small><b>${sem(t('geral.ver_resultado_ultimo'))} →</b>`
        : html`<small class="meta">${sem(t('geral.premio_estimado')).replace(/:$/, '')} · ${e.data}</small><b class="num">${valor}</b>`}
    </button>`;
  }

  render() {
    if (!this._itens) return '';
    const [primeiro, ...resto] = this._itens;
    const inicio = this.modo === 'inicio';
    return html`<section class="premios-est ${inicio ? 'pe-inicio' : ''}">
      ${inicio ? '' : html`<h2>${sem(t('v7.pe.titulo'))}</h2>`}
      <div class="pe-grade em-colunas" style=${colunas(this._itens.length + (this._esp || []).length + (inicio ? 0 : 1), 6, 4)}>
        ${inicio ? '' : html`<button type="button" class="pe-card pe-atualizar" ?disabled=${this._atualizando} @click=${() => this._atualizar()}>
          <m3e-icon name="sync" class=${this._atualizando ? 'girando' : ''}></m3e-icon><b>${sem(t('v7.pe.atualizar'))}</b><small class="meta">${sem(t('v7.pe.atualizar_sub'))}</small>
        </button>`}
        ${primeiro ? this._cartao(primeiro) : ''}
        ${(this._esp || []).map(e => this._especial(e))}
        ${resto.map(x => this._cartao(x))}
      </div>
    </section>`;
  }
}
customElements.define('la-premios-estimados', LaPremiosEstimados);
