import { LitElement, html } from 'lit';
import { avisarSalvosPremiados } from '../lib/salvos-premiados.js';
import { t, idiomaAtual, traduzirValor, moeda } from '../lib/i18n.js';
import { rpc } from '../lib/supabase.js';
import { ir } from '../lib/rotas.js';
import { aviso, confirmar } from '../lib/avisos.js';
import { conta, aoMudarConta, carregarConta } from '../lib/conta.js';
import { resolverConviteLink, aceitarConviteLink, recusarConviteLink, responderBolao } from '../lib/convites.js';
import { temNovidadePremios } from '../lib/premiados.js';
import { nomeLoteria } from '../lib/loterias.js';
import { puro, rico } from '../lib/texto.js';
import { regras, R, estiloLot, logoLoteria } from '../lib/jogos.js';
import { historico } from '../lib/painel.js';
import { base, ORDEM, AMERICANA } from './agenda.js';
import '../componentes/premios-pagos.js';
import '../componentes/premios-estimados.js';
import '../componentes/resultado-dia.js';

// Página Inicial no desenho do Figma (Início – Computador/Celular, 16/12/2026), com tudo o que a anterior tinha:
// cabeçalho "Olá, <nome>" com Atualizar resultados e Gerar jogos · convites pendentes (link do organizador e bolões em
// que a pessoa foi adicionada) com Aceitar/Recusar · prêmio estimado das próximas loterias (com os concursos especiais e o
// sinal de jogo vigente) · último resultado da loteria escolhida · prêmios de loterias recebidos e Jogos Premiados ·
// meus bolões ativos · avisos recentes · Agenda de sorteios e Lotéricas · aviso de jogo responsável.
// Saíram daqui (continuam no app): o menu do avatar (agora no Perfil, pelo menu lateral), o tema (Perfil) e os
// cartões de Previsão, Desvio e Histórico (estão em Análises).
const pad2 = n => String(n).padStart(2, '0');
const dataBR = iso => { if (!iso) return ''; const [a, m, d] = String(iso).split('-'); return d && m ? `${d}/${m}/${a}` : iso; };

class LaInicio extends LitElement {
  static properties = { _convites: { state: true }, _brilho: { state: true }, _v: { state: true },
    _avisos: { state: true }, _dia: { state: true }, _base: { state: true }, _atualizando: { state: true } };
  createRenderRoot() { return this; }

  connectedCallback() {
    super.connectedCallback();
    setTimeout(() => avisarSalvosPremiados(), 1500); // Jogos Salvos premiados (aviso do Desktop ao abrir)
    this._off = aoMudarConta(() => { this._v = (this._v || 0) + 1; });
    this._carregar();
    regras().then(() => { base().then(b => { this._base = b; this._carregarDia(); }).catch(() => { this._base = {}; this._dia = []; }); });
  }
  disconnectedCallback() { super.disconnectedCallback(); this._off && this._off(); }

  async _carregar() {
    carregarConta().catch(() => {});
    const [link, meus] = await Promise.all([resolverConviteLink().catch(() => null), rpc('rpc_participante_meus_boloes', undefined, 8000).catch(() => null)]);
    const itens = [];
    if (link) itens.push({ link: true, nome: link.bolao_nome });
    (meus || []).filter(b => b.convite_status === 'pendente').forEach(b => itens.push({ pid: b.participante_id, bid: b.bolao_id, nome: b.nome }));
    this._convites = itens;
    // Em segundo plano, sem travar a tela (como no app ativo)
    temNovidadePremios(meus || []).then(v => { this._brilho = v; }).catch(() => {});
    rpc('rpc_participante_minhas_notificacoes').then(l => { this._avisos = l || []; }).catch(() => { this._avisos = 'erro'; });
    import('./avisos.js').then(m => { this._tituloAviso = m.tituloAviso; this.requestUpdate(); }).catch(() => {});
  }

  // "Último resultado": o último resultado de cada uma das 11 loterias, o mais recente primeiro (empate: a ordem do app).
  // Cada cartão mostra o concurso e a data do próprio sorteio.
  async _carregarDia() {
    const seq = this._seqDia = (this._seqDia || 0) + 1;
    try {
      const itens = (await Promise.all(ORDEM.map((l, k) => historico(l, 1).then(h => (h[0] ? { l, h: h[0], nome: nomeLoteria(l), k } : null)).catch(() => null)))).filter(Boolean);
      itens.sort((a, b) => String(b.h.d || '').localeCompare(String(a.h.d || '')) || a.k - b.k);
      if (seq === this._seqDia) this._dia = itens;
    } catch (e) { if (seq === this._seqDia) this._dia = []; }
  }

  async _atualizar() {
    const pe = this.querySelector('la-premios-estimados');
    if (!pe || this._atualizando) return;
    this._atualizando = true;
    try { await pe.atualizar(); base().then(b => { this._base = b; this._carregarDia(); }).catch(() => {}); }
    finally { this._atualizando = false; }
  }

  async _aceitar(it) {
    try {
      if (it.link) await aceitarConviteLink(); else await responderBolao(it.pid, true);
      ir('/boloes'); // aceitou: o bolão passa a aparecer em Meus Bolões
    } catch (e) { aviso(t('boloes.nao_aceitou_convite', { msg: e.message }) + ' ' + t('boloes.peca_link_novo')); this._carregar(); }
  }

  async _recusar(it) {
    if (!(await confirmar(t('boloes.confirmar_recusa', { nome: it.nome }), t('boloes.recusar_convite'), true))) return;
    try {
      if (it.link) await recusarConviteLink(); else await responderBolao(it.pid, false);
      aviso(t('boloes.convite_recusado_toast'));
    } catch (e) { aviso(t('boloes.erro_recusar_convite', { msg: e.message })); }
    this._carregar();
  }

  _convitesHtml() {
    const l = this._convites || [];
    if (!l.length) return '';
    return html`
      <section class="la-cartao ini-convites" aria-label=${l.length === 1 ? t('boloes.convite_titulo') : t('boloes.convites_titulo_n', { n: l.length })}>
        <div class="la-secao-cab"><h2>${l.length === 1 ? t('boloes.convite_titulo') : t('boloes.convites_titulo_n', { n: l.length })}</h2></div>
        ${l.map(it => html`
          <div class="ini-convite"><span class="la-icone-q"><m3e-icon name="mail"></m3e-icon></span><b class="la-linha-tit">${it.nome}</b>
            <div class="ini-convite-botoes">
              <button type="button" class="la-btn ouro" @click=${() => this._aceitar(it)}>${l.length === 1 ? t('boloes.aceitar_convite') : t('boloes.aceitar_curto')}</button>
              <button type="button" class="la-btn" @click=${() => this._recusar(it)}>${l.length === 1 ? t('boloes.recusar_convite') : t('boloes.recusar_curto')}</button>
            </div>
          </div>`)}
      </section>`;
  }

  _chip(l) { const src = logoLoteria(l); return src ? html`<span class="la-chip-lot" style=${estiloLot(l)}><img src=${src} alt=${nomeLoteria(l)} height="20"></span>` : html`<span class="la-selo">${nomeLoteria(l)}</span>`; }

  _bolasSorteio(l, h) {
    const cfg = R().LOTERIA_CFG_PWA[l] || {};
    const nums = l === 'supersete' ? h.n.map(d => String(d)) : h.n.map(pad2);
    return html`${nums.map(n => html`<span class="la-bola">${n}</span>`)}
      ${h.t && h.t.length ? html`<span class="ini-xgrupo"><span class="ini-xsep trevo">${puro(t('resultado.trevo'))}</span>${h.t.map(n => html`<span class="la-bola trevo" title=${t('jogo.trevo_abrev')}>${n}</span>`)}</span>` : ''}
      ${h.x != null ? html`<span class="ini-xgrupo"><span class="ini-xsep extra">${l === 'megamillions' ? 'MEGA BALL' : 'POWERBALL'}</span><span class="la-bola extra">${pad2(h.x)}</span></span>` : ''}
      ${h.mt ? html`<span class="la-selo ouro">${h.mt}</span>` : ''}${cfg.ignorar ? '' : ''}`;
  }

  // Dupla Sena tem dois sorteios por concurso: cada um com o seu rótulo (os mesmos textos da tela de Resultado)
  _duplaSorteios(h) {
    const linha = (rotulo, ns) => html`<div class="ini-dupla"><small class="meta">${puro(t(rotulo))}</small>
      <div class="la-bolas">${ns.map(n => html`<span class="la-bola">${pad2(n)}</span>`)}</div></div>`;
    return html`${linha('resultado.primeiro_sorteio', h.n)}${linha('resultado.segundo_sorteio', h.n2)}`;
  }

  // Um resultado do carrossel "Último resultado" (a troca, as bolinhas e a pausa ficam em <la-resultado-dia>)
  _slideResultado(it) {
    const { l, h } = it, b = this._base && this._base[l];
    const premio = b && b.est != null ? (AMERICANA[l] ? traduzirValor(String(b.est)) : moeda(b.est)) : null;
    return html`<div style=${estiloLot(l)}>
      <div class="la-secao-cab"><h2>${t('v7.ini.ultimo')}</h2>
        <button type="button" class="la-link" @click=${() => ir('/resultado/' + l)}>${puro(t('geral.ver_resultado_ultimo'))}</button></div>
      <div class="ini-info">${this._chip(l)}
        <span class="la-linha-sub">${t('dash.concurso_num', { n: h.c }) + (h.d ? ' · ' + dataBR(h.d) : '')}</span></div>
      ${h.n2 && h.n2.length ? this._duplaSorteios(h) : html`<div class="la-bolas ${(h.t && h.t.length) || h.x != null ? 'com-extra' : ''}">${this._bolasSorteio(l, h)}</div>`}
      <div class="ini-selos">
        ${b && b.acumulou ? html`<span class="la-selo alerta"><m3e-icon name="local_fire_department"></m3e-icon>${puro(t('dash.acumulou'))}</span>` : ''}
        ${premio ? html`<span class="la-selo">${t('dash.premio_estimado')}: ${premio}</span>` : ''}
        ${AMERICANA[l] && h.mu ? html`<span class="la-selo">${t('resultado.mult_label', { x: h.mu })}</span>` : ''}
        ${AMERICANA[l] && b && b.cash ? html`<span class="la-selo">${t('dash.cash_value')}: ${traduzirValor(String(b.cash))}</span>` : ''}
      </div>
    </div>`;
  }

  _ultimo() {
    return html`<la-resultado-dia class="la-cartao ini-ultimo" .itens=${this._dia ?? null} .renderItem=${it => this._slideResultado(it)}></la-resultado-dia>`;
  }

  _premios() {
    return html`<section class="la-cartao ini-premios">
      <la-premios-pagos rico></la-premios-pagos>
    </section>`;
  }

  _avisosHtml() {
    const l = this._avisos;
    const tit = n => this._tituloAviso ? puro(this._tituloAviso(n.tipo, n.payload)) : '';
    const quando = iso => { const d = new Date(iso); return d.toLocaleDateString(idiomaAtual(), { day: '2-digit', month: '2-digit' }) + ' ' + d.toLocaleTimeString(idiomaAtual(), { hour: '2-digit', minute: '2-digit' }); };
    return html`<section class="la-cartao ini-avisos">
      <div class="la-secao-cab"><h2>${t('v7.ini.avisos_recentes')}</h2><button type="button" class="la-link" @click=${() => ir('/avisos')}>${t('v7.ini.ver_todos')}</button></div>
      ${l == null ? html`<div class="la-esqueleto" style="height:120px"></div>`
        : l === 'erro' || !l.length ? html`<div class="la-vazio"><m3e-icon name="notifications"></m3e-icon>${t('v7.ini.sem_avisos')}</div>`
        : html`<div>${l.slice(0, 3).map(n => html`<button type="button" class="la-linha ini-aviso" @click=${() => ir('/avisos')}>
            <span class="la-icone-q"><m3e-icon name="notifications" ?filled=${!n.lido_em}></m3e-icon></span>
            <span class="la-linha-txt"><span class="la-linha-tit ini-aviso-tit">${tit(n)}</span><span class="la-linha-sub">${quando(n.enviado_em)}</span></span>
          </button>`)}</div>`}
    </section>`;
  }

  render() {
    const c = conta();
    const nome = (c.nome || '').split(' ')[0];
    return html`
      <div class="ini">
        <header class="la-cab">
          <div><h1>${nome ? t('perfil.ola_nome', { nome }) : t('v7.nav.inicio')}</h1><p>${t('v7.ini.sub')}</p></div>
          <div class="la-cab-acoes">
            <button type="button" class="la-btn" @click=${() => ir('/gerar')}><m3e-icon name="casino"></m3e-icon>${t('hero.gerar_jogos')}</button>
            <button type="button" class="la-btn" ?disabled=${this._atualizando} @click=${() => this._atualizar()}>
              <m3e-icon name="refresh" class=${this._atualizando ? 'girando' : ''}></m3e-icon>${t('v7.ini.atualizar')}</button>
            <button type="button" class="la-btn ini-premiados ${this._brilho ? 'tem-novidade' : ''}" @click=${() => ir('/premiados')}>
              <m3e-icon name="trophy"></m3e-icon><span>${puro(t('boloes.trofeu_jogos_premiados'))}</span></button>
            <button type="button" class="la-btn" @click=${() => ir('/agenda')}><m3e-icon name="calendar_month"></m3e-icon>${t('home.atalho_agenda')}</button>
            <button type="button" class="la-btn" @click=${() => ir('/lotericas')}><m3e-icon name="location_on"></m3e-icon>${t('home.atalho_lotericas')}</button>
          </div>
        </header>

        ${this._convitesHtml()}

        <!-- Os prêmios estimados não aparecem na Página Inicial (ficam em Bolões e na Agenda). O componente continua montado,
             escondido, só porque é ele que roda a atualização dos resultados do botão "Atualizar resultados" e mostra o relatório. -->
        <la-premios-estimados modo="inicio" style="display:none" aria-hidden="true"></la-premios-estimados>

        <div class="la-duas">${this._ultimo()}${this._premios()}</div>
        ${this._avisosHtml()}

        <p class="aviso-garantia">${rico(t('home.aviso_garantia'))}</p>
      </div>`;
  }
}
customElements.define('la-inicio', LaInicio);
