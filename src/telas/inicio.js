import { LitElement, html } from 'lit';
import { mqLargura } from '../lib/escala.js';
import { avisarSalvosPremiados } from '../lib/salvos-premiados.js';
import { t, idiomaAtual } from '../lib/i18n.js';
import { rpc } from '../lib/supabase.js';
import { sair } from '../lib/sessao.js';
import { ir } from '../lib/rotas.js';
import { aviso, confirmar } from '../lib/avisos.js';
import { conta, aoMudarConta, carregarConta } from '../lib/conta.js';
import { resolverConviteLink, aceitarConviteLink, recusarConviteLink, responderBolao } from '../lib/convites.js';
import { temNovidadePremios } from '../lib/premiados.js';
import '../componentes/marca.js';
import '../componentes/premios-pagos.js';
import '../componentes/seletor-idioma.js';
import '../componentes/seletor-tema.js';
import '../componentes/painel-inicio.js';

// Tela larga (web e Windows): painel com o conteúdo da Página Inicial do Desktop; celular: como o app ativo do celular.
const LARGA = mqLargura(1000); // largura efetiva (desconta o zoom automático do celular)

// Página Inicial, com tudo o que a atual tem:
// topo (idioma, tema, avatar → menu: Perfil, Dados Pessoais, Quero ser PRO, Sair) ·
// convites pendentes (link do organizador e bolões em que a pessoa foi adicionada) com Aceitar/Recusar ·
// ícone e marca · frase · prêmios recebidos · Jogos Premiados · Agenda de sorteios · Lotéricas próximas · aviso.
const iniciais = n => (n || '?').trim().split(/\s+/).slice(0, 2).map(p => p[0]).join('').toUpperCase();

class LaInicio extends LitElement {
  static properties = { _convites: { state: true }, _brilho: { state: true }, _v: { state: true }, _larga: { state: true } };
  createRenderRoot() { return this; }

  connectedCallback() {
    super.connectedCallback();
    setTimeout(() => avisarSalvosPremiados(), 1500); // Jogos Salvos premiados (aviso do Desktop ao abrir)
    this._off = aoMudarConta(() => { this._v = (this._v || 0) + 1; });
    this._larga = LARGA.matches;
    this._mq = e => { this._larga = e.matches; };
    LARGA.addEventListener('change', this._mq);
    this._carregar();
  }
  disconnectedCallback() { super.disconnectedCallback(); this._off && this._off(); LARGA.removeEventListener('change', this._mq); }

  async _carregar() {
    carregarConta().catch(() => {});
    const [link, meus] = await Promise.all([resolverConviteLink().catch(() => null), rpc('rpc_participante_meus_boloes', undefined, 8000).catch(() => [])]);
    const itens = [];
    if (link) itens.push({ link: true, nome: link.bolao_nome });
    (meus || []).filter(b => b.convite_status === 'pendente').forEach(b => itens.push({ pid: b.participante_id, bid: b.bolao_id, nome: b.nome }));
    this._convites = itens;
    // Em segundo plano, sem travar a tela (como no app ativo)
    temNovidadePremios(meus).then(v => { this._brilho = v; }).catch(() => {});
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

  async _pedirPro() {
    try { await rpc('rpc_solicitar_teste_organizador'); aviso(t('perfil.pro_solicitado_toast')); }
    catch (e) { aviso(t('geral.erro_enviar', { msg: e.message })); }
  }

  _convitesHtml() {
    const l = this._convites || [];
    if (!l.length) return '';
    if (l.length === 1) {
      const it = l[0];
      return html`
        <section class="convite" aria-label=${t('boloes.convite_titulo')}>
          <div class="convite-topo"><m3e-icon name="mail"></m3e-icon>
            <div><div class="convite-titulo">${t('boloes.convite_titulo')}</div><div class="convite-nome">${it.nome}</div></div></div>
          <div class="convite-botoes">
            <m3e-button variant="filled" @click=${() => this._aceitar(it)}>${t('boloes.aceitar_convite')}</m3e-button>
            <m3e-button variant="outlined" @click=${() => this._recusar(it)}>${t('boloes.recusar_convite')}</m3e-button>
          </div>
        </section>`;
    }
    return html`
      <section class="convite" aria-label=${t('boloes.convites_titulo_n', { n: l.length })}>
        <div class="convite-titulo">${t('boloes.convites_titulo_n', { n: l.length })}</div>
        ${l.map(it => html`
          <div class="convite-linha"><m3e-icon name="mail"></m3e-icon><span class="nm">${it.nome}</span>
            <div class="convite-botoes">
              <m3e-button variant="filled" size="small" @click=${() => this._aceitar(it)}>${t('boloes.aceitar_curto')}</m3e-button>
              <m3e-button variant="outlined" size="small" @click=${() => this._recusar(it)}>${t('boloes.recusar_curto')}</m3e-button>
            </div>
          </div>`)}
      </section>`;
  }

  _itemMenu(icone, titulo, sub, acao, cls = '') {
    return html`<m3e-menu-item class=${cls} @click=${acao}><m3e-icon slot="icon" name=${icone}></m3e-icon>
      <span class="menu-item-txt"><b>${titulo}</b><small>${sub}</small></span></m3e-menu-item>`;
  }

  render() {
    const c = conta();
    const premiados = t('boloes.trofeu_jogos_premiados').replace(/<[^>]+>/g, '').trim();
    return html`
      <div class="inicio ${this._larga ? 'larga' : ''}">
        <div class="inicio-topo">
          ${this._larga ? html`<div class="marca-topo" aria-label="LottoAnalytics">
            <img src="./icons/icon-512.png" alt="" width="44" height="44">
            <div><div class="marca-nome"><span>LOTTO</span><span class="marca-a">ANALYTICS</span></div>
              <small class="meta">${t('perfil.versao_n', { n: __VERSAO__ })}</small></div></div>` : ''}
          <la-seletor-idioma></la-seletor-idioma>
          <la-seletor-tema></la-seletor-tema>
          <m3e-icon-button class="avatar-botao" aria-label=${t('perfil.ola_nome', { nome: c.nome.split(' ')[0] || '' })}>
            <m3e-menu-trigger for="menu-avatar"><m3e-avatar>${c.foto ? html`<img src=${c.foto} alt="">` : iniciais(c.nome)}</m3e-avatar></m3e-menu-trigger>
          </m3e-icon-button>
          <m3e-menu id="menu-avatar" class="menu-avatar">
            <div class="menu-cabeca"><b>${t('perfil.ola_nome', { nome: c.nome.split(' ')[0] || '' })}</b>
              ${c.admin ? html`<span class="tag neutra">${t(c.gestor ? 'perfil.gestor' : 'perfil.administrador')}</span>` : ''}</div>
            ${this._itemMenu('person', t('geral.perfil'), t('perfil.sub_perfil'), () => ir('/perfil'))}
            ${this._itemMenu('badge', t('perfil.dados_pessoais'), t('perfil.sub_dados_pessoais'), () => ir('/perfil/dados'))}
            ${c.pro ? this._itemMenu('verified', t(c.pro.tipo === 'ativo' ? 'perfil.pro_badge_titulo' : 'perfil.pro_badge_titulo_teste'),
              c.pro.tipo === 'ativo' ? t('perfil.pro_badge_sub_permanente') : t('perfil.pro_badge_sub_teste', { data: new Date(c.pro.ate).toLocaleDateString(idiomaAtual()) }), () => ir('/perfil'), 'item-pro ativo')
              : this._itemMenu('star', t('perfil.pro_quero_ser'), t('perfil.pro_sub_menu'), () => this._pedirPro(), 'item-pro')}
            ${this._itemMenu('logout', t('geral.sair'), t('perfil.sub_sair'), () => sair())}
          </m3e-menu>
        </div>

        ${this._convitesHtml()}

        ${this._larga ? html`
        <la-painel-inicio ?brilho=${this._brilho}></la-painel-inicio>
        <div class="atalhos p-rodape">
          <m3e-button variant="outlined" @click=${() => ir('/agenda')}><m3e-icon slot="icon" name="calendar_month"></m3e-icon>${t('home.atalho_agenda')}</m3e-button>
          <m3e-button variant="outlined" @click=${() => ir('/lotericas')}><m3e-icon slot="icon" name="location_on"></m3e-icon>${t('home.atalho_lotericas')}</m3e-button>
        </div>
        <p class="aviso-garantia">${t('home.aviso_garantia')}</p>` : html`
        <div class="inicio-centro">
          <la-marca></la-marca>
          <la-premios-pagos></la-premios-pagos>
          <button type="button" class="botao-premiados ${this._brilho ? 'tem-novidade' : ''}" @click=${() => ir('/premiados')}>
            <m3e-icon class="bp-ico" name="trophy" aria-hidden="true"></m3e-icon>
            <span class="bp-txt"><b>${premiados}</b><small>${t('perfil.sub_jogos_premiados')}</small></span>
          </button>
          <div class="atalhos">
            <m3e-button variant="outlined" @click=${() => ir('/agenda')}><m3e-icon slot="icon" name="calendar_month"></m3e-icon>${t('home.atalho_agenda')}</m3e-button>
            <m3e-button variant="outlined" @click=${() => ir('/lotericas')}><m3e-icon slot="icon" name="location_on"></m3e-icon>${t('home.atalho_lotericas')}</m3e-button>
          </div>
          <p class="aviso-garantia">${t('home.aviso_garantia')}</p>
        </div>`}
      </div>`;
  }
}
customElements.define('la-inicio', LaInicio);
