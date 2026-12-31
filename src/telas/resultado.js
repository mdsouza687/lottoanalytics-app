import { LitElement, html } from 'lit';
import { t, idiomaAtual, traduzirFaixa, traduzirValor } from '../lib/i18n.js';
import { dataTela } from '../lib/datas.js';
import { sb } from '../lib/supabase.js';
import { ir } from '../lib/rotas.js';
import { puro } from '../lib/texto.js';
import { regras, R, estiloLot, logoLoteria } from '../lib/jogos.js';
import { ordemVolante } from '../lib/loterias.js';
import { calcPremioJogo, resultadoParaPremio } from '../lib/premio-jogo.js';
import { iconeCab } from '../lib/cabecalho.js';

// Resultado de uma loteria (_abrirResultadoLoteria / _resultadoLoteriaHtml / _resNavegar do app ativo): último concurso
// (ou o pedido na rota), setas para o concurso anterior/seguinte que existam no histórico, dezenas (Dupla Sena com os 2
// sorteios), trevos, bola extra e multiplicador (EUA), mês da sorte / time do coração, "acumulou", realizado em, prêmio
// estimado (só no último), próximo concurso, acumulados (próximo, final 0/5, especial), arrecadação, faixas com
// ganhadores (Dupla Sena por sorteio), resultado provisório, ganhadores da faixa principal por UF/aposta online e o
// botão "Ver locais premiados". Os dados vêm do app ativo (lib/jogos.js → legado); aqui só a tela.
// Rotas: #/resultado/<loteria> e #/resultado/<loteria>/<concurso>.
const sem = s => puro(String(s || '').replace(/<[^>]+>/g, '')).trim();
const pad2 = n => String(n).padStart(2, '0');

// quem ganhou a faixa principal: por UF e aposta online (_locaisGanhadoresHtml)
function ganhadores(locais) {
  const L = R(); if (!Array.isArray(locais) || !locais.length) return null;
  let online = 0, total = 0; const porUf = {}, linhas = [];
  locais.forEach(l => {
    const n = Number(l.ganhadores) || 1, uf = String(l.uf || '').trim(), mun = String(l.municipio || '').trim(); total += n;
    if (/CANAL\s*ELETR/i.test(mun) || uf === '--' || uf === '') { online += n; linhas.push({ online: true, n }); }
    else { porUf[uf] = (porUf[uf] || 0) + n; linhas.push({ n, mun: L._tituloCidade(mun), uf }); }
  });
  return { online, total, lugares: locais.length, ufs: Object.keys(porUf).sort((a, b) => porUf[b] - porUf[a] || (a < b ? -1 : 1)).map(uf => [uf, porUf[uf]]), linhas };
}

class LaResultado extends LitElement {
  static properties = { loteria: { type: String }, concurso: { type: String }, _v: { state: true } };
  createRenderRoot() { return this; }
  constructor() { super(); this._v = 0; this.d = null; this.erro = ''; }
  connectedCallback() { super.connectedCallback(); this._carregar(); }
  updated(m) { if ((m.has('loteria') && m.get('loteria') !== undefined) || (m.has('concurso') && m.get('concurso') !== undefined)) this._carregar(); }

  // concurso anterior/seguinte mais próximos que existam no histórico (há buracos na numeração)
  async _vizinhos(n) {
    const cand = [String(n)]; for (let i = 1; i <= 5; i++) cand.push(String(n - i), String(n + i));
    const r = await sb.from('historico').select('concurso,dados').eq('loteria', this.loteria).in('concurso', cand);
    let prev = null, next = null, atual = null;
    ((r && r.data) || []).forEach(x => { const c = parseInt(x.concurso, 10); if (isNaN(c)) return;
      if (c === n) atual = x.dados; else if (c < n) { if (prev == null || c > prev) prev = c; } else if (next == null || c < next) next = c; });
    return { prev, next, atual };
  }

  async _carregar() {
    const L = await regras(), l = this.loteria, pedido = parseInt(this.concurso, 10), token = (this._tk = (this._tk || 0) + 1);
    // Troca de concurso: o resultado atual fica na tela (apagado) até o próximo chegar, sem piscar o "carregando"
    // (pedido de 10/12). Só limpa ao trocar de loteria.
    if (!this.d || this._lotCarregada !== l) this.d = null;
    this._lotCarregada = l; this.carregando = true; this.erro = ''; this._v++;
    try {
      const [{ data, error }, premio] = await Promise.all([sb.from('resultados').select('dados').eq('loteria', l).maybeSingle(), L._buscarPremioAtual(l).catch(() => null)]);
      if (token !== this._tk) return;
      if (error || !data || !data.dados) { this.erro = sem(t('resultado.nao_disponivel')); this._v++; return; }
      const al = L._aliasResultadoPWA(data.dados), ult = parseInt(al && al.numero, 10);
      if (isNaN(ult)) { this.d = { dados: data.dados, premio, nav: null }; this._v++; return; }
      const n = !isNaN(pedido) ? pedido : ult, ehUltimo = n === ult;
      const v = await this._vizinhos(n);
      if (token !== this._tk) return;
      const dados = ehUltimo ? data.dados : v.atual;
      if (!dados) { this.erro = sem(t('resultado.nao_disponivel')); this._v++; return; }
      const prox = ehUltimo ? null : ((v.next != null && v.next <= ult) ? v.next : (n < ult ? ult : null));
      this.d = { dados, premio: ehUltimo ? premio : null, nav: { prev: v.prev, next: prox, atual: ehUltimo, ult } };
      this._conferirSalvos(L, l, dados, token);
    } catch (e) { this.erro = sem(t('resultado.erro_buscar', { msg: e.message })); }
    finally { if (token === this._tk) { this.carregando = false; this._v++; } } // vale também para as saídas antecipadas
  }

  // verificarPremiacaoCard do Desktop: confere os Jogos Salvos desta loteria contra o resultado na tela (só os que
  // valiam para este concurso ou um anterior) e mostra "Você fez N acertos na <loteria>" com o prêmio, se ganhou algo.
  async _conferirSalvos(L, l, dados, token) {
    this.salvos = null;
    try {
      const res = resultadoParaPremio(L, l, dados); if (!res) return;
      const conc = parseInt(res.concurso, 10);
      const { data } = await sb.from('jogos').select('numeros,trevos,extras,concurso_ref').eq('destino', 'salvo').eq('loteria', l).is('deleted_at', null);
      if (token !== this._tk) return;
      let melhor = 0, valor = 0, qtd = 0;
      (data || []).forEach(j => {
        const c = parseInt(j.concurso_ref, 10); if (c && conc && c > conc) return;
        const p = calcPremioJogo(l, j, res, L.LA_TIMEMANIA_TIMES); if (!p) return;
        if (p.acertos > melhor) melhor = p.acertos;
        if (p.valor > 0) { qtd++; valor += p.valor; }
      });
      if (valor > 0) { this.salvos = { melhor, valor, qtd }; this._v++; }
    } catch (e) { /* aviso opcional */ }
  }

  _bolas(arr) { const l = this.loteria; return html`<div class="la-bolas">${ordemVolante(l, arr).map(n => html`<span class="la-bola">${l === 'supersete' ? n : pad2(n)}</span>`)}</div>`; }

  _linha(k, v) { return html`<dt>${k}</dt><dd>${String(v).replace(/(R\$|US\$)\s/g, '$1 ')}</dd>`; }

  render() {
    const L = R(), l = this.loteria;
    const cab = html`<header class="la-cab">${iconeCab('trophy')}<div><h1>${L ? L.loterianome(l) : ''}</h1><p>${sem(t('geral.ver_resultado_ultimo'))}</p></div></header>`;
    if (this.erro) return html`<div class="res">${cab}<div class="la-cartao la-vazio" role="alert"><m3e-icon name="cloud_off"></m3e-icon><span>${this.erro}</span>
      <button type="button" class="la-btn" @click=${() => this._carregar()}>${t('geral.tentar_de_novo')}</button></div></div>`;
    if (!this.d || !L) return html`<div class="res"><div class="la-esqueleto" style="height:48px;width:60%"></div><div class="la-esqueleto" style="height:200px"></div></div>`;
    const { dados: dd, premio, nav } = this.d, isUs = !!L.LOTERIA_AMERICANA[l], r = isUs ? null : L._normalizarResultadoBr(dd);
    const atual = !nav || nav.atual, nada = '—';
    const concurso = isUs ? dd.concurso : r.concurso, data = dataTela(isUs ? dd.data : r.data), dez = (isUs ? dd.dezenas : r.dezenas) || [];
    const dez2 = !isUs && r.dezenas2 && r.dezenas2.length ? r.dezenas2 : null;
    const moedaLot = v => isUs ? 'US$ ' + Number(v || 0).toLocaleString(idiomaAtual()) : L._fmtBRL(v); // separador do idioma do app, como no exemplo aprovado
    // ── Valores e Ganhadores: padrão único aprovado em 09/12 (mesmas linhas, colunas e letra nas 11 loterias) ──
    const blocos = isUs
      ? (Array.isArray(dd.faixas) && dd.faixas.length ? [{ titulo: '', linhas: dd.faixas.map(f => ({ d: traduzirFaixa(f.descricao), g: Number(f.ganhadores) || 0, v: Number(f.valorPremio) || 0, jackpot: !f.valorPremio })) }] : [])
      : (Array.isArray(r.faixas) && r.faixas.length ? [r.faixas, r.faixas2].filter(x => x && x.length).map((fs, i, todas) => ({
          titulo: todas.length > 1 ? sem(t(i ? 'resultado.segundo_sorteio' : 'resultado.primeiro_sorteio')) : '',
          linhas: fs.map(f => ({ d: traduzirFaixa(f.descricao), g: Number(f.ganhadores) || 0, v: Number(f.valorPremio) || 0 })) })) : []);
    let totalG = 0, totalP = 0;
    blocos.forEach(b => b.linhas.forEach(x => { totalG += x.g; if (!x.jackpot) totalP += x.g * x.v; }));
    const valores = [
      [isUs ? sem(t(l === 'megamillions' ? 'resultado.jackpot_anualizado' : 'resultado.jackpot_estimado')) : sem(t('geral.premio_estimado')).replace(/:$/, ''), atual ? traduzirValor((premio && premio.estimativa) || nada) : nada, true],
      isUs ? ['Cash value', atual && premio && premio.cash ? traduzirValor(premio.cash) : nada] : [sem(t('resultado.valor_acumulado')), r.valorAcumuladoProximoConcurso != null ? L._fmtBRL(r.valorAcumuladoProximoConcurso) : nada],
      [sem(t('v7.res.arrecadacao')), !isUs && r.valorArrecadado != null ? L._fmtBRL(r.valorArrecadado) : nada]
    ];
    const seta = (lado, destino) => html`<button type="button" class="la-btn" ?disabled=${destino == null} @click=${() => ir('/resultado/' + l + '/' + destino)}>
      ${lado === 'E' ? html`<m3e-icon name="chevron_left"></m3e-icon>` : ''}${sem(t(lado === 'E' ? 'resultado.nav_anterior' : 'resultado.nav_proximo'))}${lado === 'D' ? html`<m3e-icon name="chevron_right"></m3e-icon>` : ''}</button>`;
    const logo = logoLoteria(l);
    const titulo = (txt, sub) => html`<div class="la-secao-cab"><h2>${txt}</h2>${sub ? html`<span class="la-linha-sub">${sub}</span>` : ''}</div>`;
    const gan = (locais, faixa) => { const g = ganhadores(locais); if (!g) return ''; return html`<div class="res-ganh"><h3>${sem(t('resultado.ganhadores_titulo', { faixa: faixa || '' }))}</h3>
      <div class="res-chips">${g.online ? html`<span class="la-selo ouro">${sem(t('resultado.aposta_online'))} · ${g.online}</span>` : ''}${g.ufs.map(([uf, n]) => html`<span class="la-selo">${uf} · ${n}</span>`)}</div>
      ${g.linhas.length <= 8 ? html`<dl class="linhas">${g.linhas.map(x => this._linha(x.online ? sem(t('resultado.aposta_online_det')) : x.mun + '/' + x.uf, sem(t('resultado.n_ganhador', { n: x.n }))))}</dl>`
        : html`<p class="meta">${sem(t('resultado.ganhadores_total', { n: g.total, m: g.lugares }))}</p>`}</div>`; };
    const proxTxt = !isUs && r.proximoConcurso != null ? sem(t('resultado.proximo_concurso')) + ' ' + r.proximoConcurso + (r.dataProximoConcurso ? ' · ' + dataTela(r.dataProximoConcurso) : '') : '';
    const acumulou = isUs ? (blocos[0] && blocos[0].linhas[0] && blocos[0].linhas[0].g === 0) : r.acumulado;
    return html`
      <div class="res ${this.carregando ? 'carregando' : ''}" aria-busy=${this.carregando ? 'true' : 'false'} style=${estiloLot(l)}>
        <header class="la-cab res-cab">
          <div class="res-titulo">
            ${logo ? html`<span class="la-chip-lot g"><img src=${logo} alt=${L.loterianome(l)} height="30"></span>` : html`<span class="la-selo">${L.loterianome(l)}</span>`}
            <h1>${sem(t('resultado.concurso_n', { n: concurso }))}</h1>
            ${data ? html`<span class="la-selo ${acumulou ? 'alerta' : 'ok'}">${acumulou ? sem(t('resultado.acumulou')) : data}</span>` : ''}
          </div>
          <div class="la-cab-acoes">${nav ? seta('E', nav.prev) : ''}${nav ? seta('D', nav.next) : ''}</div>
        </header>
        ${nav && !nav.atual ? html`<button type="button" class="la-link res-ultimo" @click=${() => ir('/resultado/' + l + '/' + nav.ult)}>${sem(t('v7.fx.voltar_ultimo'))}</button>` : ''}
        ${this.salvos ? html`<div class="res-salvos-premio" role="status"><m3e-icon name="trophy"></m3e-icon><div><b>${sem(t('v7.fx.voce_fez_label_na_nome', { label: this.salvos.melhor + ' ' + sem(t('termos.tp_col_acertos')).toLowerCase(), nome: L.loterianome(l) }))}</b><small>${sem(t('v7.fx.premio_valor_n_jogos', { v: moedaLot(this.salvos.valor), n: this.salvos.qtd, s: this.salvos.qtd === 1 ? '' : 's' }))}</small></div></div>` : ''}

        <div class="la-duas res-colunas">
          <div class="res-col">
            <section class="la-cartao">
              ${titulo(sem(t('v7.res.dezenas')), (isUs ? L._LOCAL_US[l] : r.local) ? sem(t('resultado.realizado_em')) + ': ' + (isUs ? L._LOCAL_US[l] : String(idiomaAtual()).startsWith('pt') ? r.local : r.local.replace(' em ', ', ')) : '')}
              ${dez2 ? html`<p class="rotulo-campo">${sem(t('resultado.primeiro_sorteio'))}</p>` : ''}${this._bolas(dez)}
              ${dez2 ? html`<p class="rotulo-campo">${sem(t('resultado.segundo_sorteio'))}</p>${this._bolas(dez2)}` : ''}
              ${!isUs && r.trevos && r.trevos.length ? html`<p class="rotulo-campo">${sem(t('resultado.trevo'))}</p><div class="la-bolas">${r.trevos.map(n => html`<span class="la-bola trevo">${n}</span>`)}</div>` : ''}
              ${isUs && dd.bolaExtra != null ? html`<p class="rotulo-campo">${l === 'megamillions' ? 'MEGA BALL' : 'POWERBALL'}</p><div class="la-bolas"><span class="la-bola extra">${pad2(dd.bolaExtra)}</span></div>` : ''}
              ${isUs && dd.multiplier ? html`<p class="la-linha-sub">${sem(t('resultado.mult_label', { x: dd.multiplier }))}</p>` : ''}
              ${!isUs && l === 'diasorte' && r.mes ? html`<p class="res-extra">${sem(t('resultado.mes_sorte'))} <span class="la-selo ouro">${r.mes}</span></p>` : ''}
              ${!isUs && l === 'timemania' && r.time ? html`<p class="res-extra">${sem(t('resultado.time_coracao'))} <span class="la-selo ouro">${r.time}</span></p>` : ''}
              ${acumulou ? html`<p class="res-acumulou"><m3e-icon name="local_fire_department"></m3e-icon>${sem(t(isUs ? 'resultado.acumulou_maiusc' : 'resultado.acumulou_proximo'))}</p>` : ''}
            </section>

            <section class="la-cartao">
              ${titulo(sem(t('v7.res.ganh_faixa')))}
              ${!isUs && dd.provisorio ? html`<p class="aviso-txt">${sem(t('resultado.provisorio'))}</p>` : ''}
              ${blocos.length ? html`
                <div class="res-resumo"><span>${sem(t('v7.res.total'))} <b>${traduzirValor(totalG.toLocaleString('pt-BR'))}</b> ${sem(t('v7.res.ganhadores_min'))}</span><span>${sem(t('v7.res.pago'))} <b>${moedaLot(totalP)}</b></span></div>
                <table class="res-tabela"><colgroup><col class="c1"><col class="c2"><col class="c3"></colgroup>
                  <thead><tr><th>${sem(t('v7.res.col_faixa'))}</th><th>${sem(t('v7.res.col_ganhadores'))}</th><th>${sem(t('v7.res.col_premio'))}</th></tr></thead>
                  <tbody>${blocos.map(b => html`${b.titulo ? html`<tr class="grupo"><td colspan="3">${b.titulo}</td></tr>` : ''}${b.linhas.map(x => html`<tr>
                    <td>${x.d}</td><td class=${x.g ? '' : 'zero'}>${traduzirValor(x.g.toLocaleString('pt-BR'))}</td>
                    <td>${x.jackpot && x.g ? sem(t('resultado.jackpot_maiusc')) : x.jackpot || (!x.g && !x.v) || (!isUs && !x.g) ? html`<span class="res-acum">${sem(t('resultado.acumulou'))}</span>` : moedaLot(x.v)}</td></tr>`)}`)}</tbody>
                </table>` : html`<p class="la-linha-sub">${sem(t('resultado.faixas_indisponiveis'))}</p>`}
              ${isUs ? '' : (r.faixas2 && r.faixas2.length && Array.isArray(r.locais)
                ? html`${gan(r.locais.filter(x => Number(x.posicao) !== 2), traduzirFaixa((r.faixas && r.faixas[0]) ? r.faixas[0].descricao : '') + ' · ' + sem(t('resultado.primeiro_sorteio')))}
                  ${gan(r.locais.filter(x => Number(x.posicao) === 2), traduzirFaixa(r.faixas2[0] ? r.faixas2[0].descricao : '') + ' · ' + sem(t('resultado.segundo_sorteio')))}`
                : gan(r.locais, traduzirFaixa((r.faixas && r.faixas[0]) ? r.faixas[0].descricao : '')))}
            </section>
          </div>

          <div class="res-col">
            <section class="la-cartao">
              ${titulo(proxTxt || sem(t('resultado.proximo_concurso')))}
              <div class="res-valor dest"><small>${valores[0][0]}</small><b class=${valores[0][1] === nada ? 'vazio' : ''}>${String(valores[0][1]).replace(/(R\$|US\$)\s/g, '$1 ')}</b></div>
            </section>
            <section class="la-cartao">
              ${titulo(sem(t('v7.res.valores')))}
              <div class="res-valores">${valores.slice(1).map(([k, v]) => html`<div class="res-valor"><small>${k}</small><b class=${v === nada ? 'vazio' : ''}>${String(v).replace(/(R\$|US\$)\s/g, '$1 ')}</b></div>`)}</div>
              ${!isUs && r.concursoFinal05 && r.valorAcumuladoFinal05 > 0 ? html`<p class="la-linha-sub" style="white-space:normal">${sem(t('resultado.valor_acumulado_final_cinco', { n: r.concursoFinal05 }))}: <b>${L._fmtBRL(r.valorAcumuladoFinal05)}</b></p>` : ''}
              ${!isUs && r.valorAcumuladoEspecial > 0 ? html`<p class="la-linha-sub" style="white-space:normal">${sem(t('resultado.valor_acumulado_especial'))}: <b>${L._fmtBRL(r.valorAcumuladoEspecial)}</b></p>` : ''}
              ${isUs ? html`<p class="la-linha-sub" style="white-space:normal">${sem(t('resultado.dias_sorteio'))}: <b>${L._DIAS_SORTEIO_US[l] || nada}</b></p>` : ''}
            </section>
            <div class="res-acoes">
              ${!isUs && /^\d+$/.test(String(concurso || '')) ? html`<button type="button" class="la-btn" @click=${() => ir('/resultado/' + l + '/' + concurso + '/locais')}><m3e-icon name="location_on"></m3e-icon>${sem(t('resultado.ver_locais'))}</button>` : ''}
              <button type="button" class="la-btn ouro" @click=${() => ir('/conferir/' + l)}><m3e-icon name="fact_check"></m3e-icon>${sem(t('v7.conf.titulo'))}</button>
            </div>
          </div>
        </div>
      </div>`;
  }
}
customElements.define('la-resultado', LaResultado);
