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

// Página Inicial no desenho do Figma (Início – Computador/Celular, 16/12/2026), com tudo o que a anterior tinha:
// cabeçalho "Olá, <nome>" com Atualizar resultados e Gerar jogos · convites pendentes (link do organizador e bolões em
// que a pessoa foi adicionada) com Aceitar/Recusar · prêmio estimado das próximas loterias (com os concursos especiais e o
// sinal de jogo vigente) · último resultado da loteria escolhida · prêmios de loterias recebidos e Jogos Premiados ·
// meus bolões ativos · avisos recentes · Agenda de sorteios e Lotéricas · aviso de jogo responsável.
// Saíram daqui (continuam no app): o menu do avatar (agora no Perfil, pelo menu lateral), o tema (Perfil) e os
// cartões de Previsão, Desvio e Histórico (estão em Análises).
const CHAVE_LOT = 'la7_painel_loteria';
const pad2 = n => String(n).padStart(2, '0');
const dataBR = iso => { if (!iso) return ''; const [a, m, d] = String(iso).split('-'); return d && m ? `${d}/${m}/${a}` : iso; };

class LaInicio extends LitElement {
  static properties = { _convites: { state: true }, _brilho: { state: true }, _v: { state: true }, _boloes: { state: true },
    _avisos: { state: true }, _lot: { state: true }, _hist: { state: true }, _base: { state: true }, _atualizando: { state: true } };
  createRenderRoot() { return this; }

  constructor() {
    super();
    let l = null; try { l = localStorage.getItem(CHAVE_LOT); } catch (e) { /* sem armazenamento */ }
    this._lot = ORDEM.includes(l) ? l : 'megasena';
  }

  connectedCallback() {
    super.connectedCallback();
    setTimeout(() => avisarSalvosPremiados(), 1500); // Jogos Salvos premiados (aviso do Desktop ao abrir)
    this._off = aoMudarConta(() => { this._v = (this._v || 0) + 1; });
    this._carregar();
    regras().then(() => { base().then(b => { this._base = b; }).catch(() => { this._base = {}; }); this._carregarLoteria(); });
  }
  disconnectedCallback() { super.disconnectedCallback(); this._off && this._off(); }

  async _carregar() {
    carregarConta().catch(() => {});
    const [link, meus] = await Promise.all([resolverConviteLink().catch(() => null), rpc('rpc_participante_meus_boloes', undefined, 8000).catch(() => null)]);
    const itens = [];
    if (link) itens.push({ link: true, nome: link.bolao_nome });
    (meus || []).filter(b => b.convite_status === 'pendente').forEach(b => itens.push({ pid: b.participante_id, bid: b.bolao_id, nome: b.nome }));
    this._convites = itens;
    this._boloes = meus == null ? 'erro' : meus.filter(b => b.convite_status === 'aceito' && !b.encerrado);
    // Em segundo plano, sem travar a tela (como no app ativo)
    temNovidadePremios(meus || []).then(v => { this._brilho = v; }).catch(() => {});
    rpc('rpc_participante_minhas_notificacoes').then(l => { this._avisos = l || []; }).catch(() => { this._avisos = 'erro'; });
    import('./avisos.js').then(m => { this._tituloAviso = m.tituloAviso; this.requestUpdate(); }).catch(() => {});
  }

  _carregarLoteria() {
    const l = this._lot; this._hist = null;
    historico(l).then(h => { if (this._lot === l) this._hist = h; }).catch(() => { if (this._lot === l) this._hist = []; });
  }
  _escolher(l) { this._lot = l; try { localStorage.setItem(CHAVE_LOT, l); } catch (e) { /* ok */ } this._carregarLoteria(); }

  async _atualizar() {
    const pe = this.querySelector('la-premios-estimados');
    if (!pe || this._atualizando) return;
    this._atualizando = true;
    try { await pe.atualizar(); base().then(b => { this._base = b; }).catch(() => {}); this._carregarLoteria(); }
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
      ${h.t && h.t.length ? h.t.map(n => html`<span class="la-bola extra" title=${t('jogo.trevo_abrev')}>${n}</span>`) : ''}
      ${h.x != null ? html`<span class="la-bola extra">${pad2(h.x)}</span>` : ''}
      ${h.mt ? html`<span class="la-selo ouro">${h.mt}</span>` : ''}${cfg.ignorar ? '' : ''}`;
  }

  _ultimo() {
    const l = this._lot, h = this._hist && this._hist[0], b = this._base && this._base[l];
    const premio = b && b.est != null ? (AMERICANA[l] ? traduzirValor(String(b.est)) : moeda(b.est)) : null;
    return html`<section class="la-cartao ini-ultimo" style=${estiloLot(l)}>
      <div class="la-secao-cab"><h2>${t('v7.ini.ultimo')}</h2>
        <button type="button" class="la-link" @click=${() => ir('/resultado/' + l)}>${puro(t('geral.ver_resultado_ultimo'))}</button></div>
      <div class="ini-info">${this._chip(l)}
        <span class="la-linha-sub">${h ? t('dash.concurso_num', { n: h.c }) + (h.d ? ' · ' + dataBR(h.d) : '') : ''}</span>
        <label class="ini-trocar"><span class="vh">${t('organizador.selecione_loteria')}</span>
          <select @change=${e => this._escolher(e.target.value)} aria-label=${t('organizador.selecione_loteria')}>
            ${ORDEM.map(x => html`<option value=${x} ?selected=${x === l}>${nomeLoteria(x)}</option>`)}</select></label>
      </div>
      ${this._hist == null ? html`<div class="la-bolas">${[1, 2, 3, 4, 5, 6].map(() => html`<span class="la-bola la-esqueleto" aria-hidden="true"></span>`)}</div>`
        : !h ? html`<p class="la-vazio">${t('v7.dash.sem_historico')}</p>`
        : html`<div class="la-bolas">${this._bolasSorteio(l, h)}</div>`}
      <div class="ini-selos">
        ${b && b.acumulou ? html`<span class="la-selo alerta"><m3e-icon name="local_fire_department"></m3e-icon>${puro(t('dash.acumulou'))}</span>` : ''}
        ${premio ? html`<span class="la-selo">${t('dash.premio_estimado')}: ${premio}</span>` : ''}
      </div>
    </section>`;
  }

  _premios() {
    const premiados = puro(t('boloes.trofeu_jogos_premiados'));
    return html`<section class="la-cartao ini-premios">
      <la-premios-pagos></la-premios-pagos>
      <button type="button" class="la-btn ini-premiados ${this._brilho ? 'tem-novidade' : ''}" @click=${() => ir('/premiados')}>
        <m3e-icon name="trophy"></m3e-icon><span>${premiados}</span></button>
    </section>`;
  }

  _boloesHtml() {
    const l = this._boloes;
    return html`<section class="la-cartao ini-boloes">
      <div class="la-secao-cab"><h2>${t('v7.ini.boloes_ativos')}</h2><button type="button" class="la-link" @click=${() => ir('/boloes')}>${t('v7.ini.ver_todos')}</button></div>
      ${l == null ? html`<div class="la-esqueleto" style="height:120px"></div>`
        : l === 'erro' ? html`<div class="la-vazio"><m3e-icon name="cloud_off"></m3e-icon>${t('boloes.erro_carregar_boloes', { msg: '' })}
            <button type="button" class="la-btn" @click=${() => this._carregar()}>${t('geral.tentar_de_novo')}</button></div>`
        : !l.length ? html`<div class="la-vazio"><m3e-icon name="groups"></m3e-icon>${t('boloes.nenhum_ativo')}</div>`
        : html`<div>${l.slice(0, 4).map(b => html`<button type="button" class="la-linha" @click=${() => ir('/bolao/' + b.bolao_id)}>
            <span class="la-linha-txt"><span class="la-linha-tit">${b.nome}</span>
              <span class="la-linha-sub">${b.multi_loteria ? t('boloes.multi_loteria') : (b.concurso ? t('boloes.concurso_esc', { n: b.concurso }) : nomeLoteria(b.loteria))}</span></span>
            ${!b.multi_loteria && b.loteria ? this._chip(b.loteria) : ''}
            ${b.ativado_em ? html`<span class="la-selo ok">${t('v7.ini.ativo')}</span>` : html`<span class="la-selo alerta">${t('boloes.aguardando_ativacao')}</span>`}
          </button>`)}</div>`}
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
          </div>
        </header>

        ${this._convitesHtml()}

        <section class="ini-secao">
          <div class="la-secao-cab"><h2>${t('v7.ini.premios_titulo')}</h2><button type="button" class="la-link" @click=${() => ir('/agenda')}>${t('v7.ini.ver_todas')}</button></div>
          <la-premios-estimados modo="inicio"></la-premios-estimados>
        </section>

        <div class="la-duas">${this._ultimo()}${this._premios()}</div>
        <div class="la-duas">${this._boloesHtml()}${this._avisosHtml()}</div>

        <div class="ini-rodape">
          <button type="button" class="la-btn" @click=${() => ir('/agenda')}><m3e-icon name="calendar_month"></m3e-icon>${t('home.atalho_agenda')}</button>
          <button type="button" class="la-btn" @click=${() => ir('/lotericas')}><m3e-icon name="location_on"></m3e-icon>${t('home.atalho_lotericas')}</button>
        </div>
        <p class="aviso-garantia">${rico(t('home.aviso_garantia'))}</p>
      </div>`;
  }
}
customElements.define('la-inicio', LaInicio);
