import { LitElement, html } from 'lit';
import { SITE, noIdioma } from './lib/site.js';
import { t, aoMudarIdioma, idiomaAtual } from './lib/i18n.js';
import { PALETA, temaAtual, aoMudarTema } from './lib/tema.js';
import { iniciarSessao, aoMudarSessao, usuarioAtual, sessaoPronta, emRecuperacao, sair } from './lib/sessao.js';
import { rotaAtual, aoMudarRota, ir } from './lib/rotas.js';
import { registrarRota, etapas, irParaEtapa } from './lib/trilha.js';
import { conta, aoMudarConta, carregarConta, limparConta } from './lib/conta.js';
import { AMBIENTE } from './lib/supabase.js';
import { videoComoFazer, abrirVideo, aoMudarComoFazer } from './lib/videos.js';
import './styles/telas.css';
import './styles/shell.css'; // menu lateral, trilho, barras (Figma, 16/12/2026)
import './styles/componentes.css'; // componentes do Figma (spec seção 4)
import './styles/acabamento.css'; // visual aprovado em 26/12/2026; completa os anteriores
import './styles/paginas.css'; // barra azul e largura das páginas no computador (30/12/2026); sempre o último
import './componentes/seletor-idioma.js';
// As demais telas são baixadas quando aparecem (lib/telas-sob-demanda.js — auditoria de 15/12/2026).
import { precarregar } from './lib/telas-sob-demanda.js';
import './telas/entrar.js';
import './telas/inicio.js';
import './telas/desbloqueio.js';
import { precisaDesbloquear, aoMudarBiometria } from './lib/biometria.js';
import { cobrarAssinatura } from './lib/falta-assinar.js';
import './telas/em-breve.js';

// Manual atual (no site do celular) até os manuais novos ficarem prontos.
const MANUAL = SITE + '/manual/';

// Itens do menu lateral (Figma, 16/12/2026): Início · Bolões · Avisos (ponto quando há não lidos) · Relatórios · Histórico ·
// Análises · Organizador (só para quem é) · Manual. No celular a barra de baixo tem Início, Bolões, Análises, Avisos e Mais;
// o resto fica no "Mais".
const NA_BARRA = ['inicio', 'boloes', 'analises', 'avisos'];
// Telas principais (as da barra de baixo e as listas de nível raiz): o celular mostra o logo; as de detalhe mostram a seta de voltar (Figma)
const RAIZ = ['inicio', 'boloes', 'avisos', 'perfil', 'relatorios', 'historico', 'analises', 'organizador', 'admin', 'planos'];
// nome no canto do menu: o primeiro nome e o sobrenome, sem parar na partícula ("Mario de" virava o nome inteiro)
const nomeCurto = n => { const p = (n || '').trim().split(/\s+/); let k = 1; while (k < p.length - 1 && /^(d[aeo]s?|e|y|di|del|dell[aeo]|la|las|los|van|von)$/i.test(p[k])) k++; return p.slice(0, k + 1).join(' '); };
const iniciais = n => (n || '').trim().split(/\s+/).filter(Boolean).map(p => p[0]).slice(0, 2).join('').toUpperCase() || '?';
function destinos(c) {
  return [
    { id: 'inicio', icone: 'home', rotulo: t('v7.nav.inicio') },
    { id: 'boloes', icone: 'groups', rotulo: t('nav.boloes') },
    { id: 'avisos', icone: 'notifications', rotulo: t('nav.avisos'), ponto: c.naoLidas > 0 },
    { id: 'relatorios', icone: 'description', rotulo: t('nav.relatorios') },
    { id: 'historico', icone: 'history', rotulo: t('nav.historico') },
    { id: 'analises', icone: 'insights', rotulo: t('nav.analises') },
    ...(c.organizador ? [{ id: 'organizador', icone: 'campaign', rotulo: t('nav.organizador') }] : []),
    // Planos: no computador fica à vista no topo (ao lado do idioma); no celular, aqui no "Mais"
    { id: 'planos', icone: 'workspace_premium', rotulo: t('v7.planos.titulo'), soCelular: true },
    { id: 'manual', icone: 'menu_book', rotulo: t('nav.manual'), externo: () => window.open(noIdioma(MANUAL + (c.organizador ? 'gestor/manual-gestor.html' : 'participante/manual-participante.html'), idiomaAtual()), '_blank', 'noopener') }
  ];
}

class LaApp extends LitElement {
  static properties = { _rota: { state: true }, _v: { state: true }, _mais: { state: true } };
  createRenderRoot() { return this; } // estilos globais (base.css/telas.css) valem aqui dentro

  constructor() {
    super();
    this._rota = rotaAtual();
    this._v = 0;
    this._mais = false;
    const redesenhar = () => { this._v++; };
    // Troca de idioma instantânea (como nos apps 6.2.1): redesenha também a tela aberta e tudo dentro dela,
    // não só a moldura — os componentes Lit só se redesenham sozinhos quando os dados deles mudam.
    aoMudarIdioma(() => {
      redesenhar();
      this.updateComplete.then(() => document.querySelectorAll('*').forEach(el => { if (el !== this && typeof el.requestUpdate === 'function' && el.tagName.includes('-')) el.requestUpdate(); }));
      window.dispatchEvent(new CustomEvent('la-idioma'));
    });
    aoMudarTema(redesenhar);
    aoMudarConta(redesenhar);
    aoMudarSessao(u => {
      // pré-carrega as telas mais usadas só depois que a Página Inicial terminou de abrir (no celular lento elas disputavam a CPU)
      if (u) { carregarConta().catch(() => {}); setTimeout(() => precarregar(['la-boloes', 'la-bolao', 'la-avisos', 'la-relatorios', 'la-historico', 'la-analises', 'la-perfil', 'la-resultado', 'la-premiados', 'la-organizador']), 5000); }
      else limparConta();
      redesenhar();
    });
    registrarRota(location.hash); // a trilha começa com a tela aberta
    aoMudarRota(r => { registrarRota(location.hash); this._rota = r; this._mais = false; window.scrollTo(0, 0); });
    window.addEventListener('la-trilha', () => this.requestUpdate()); // nome do bolão chegou
    aoMudarComoFazer(() => this.requestUpdate());
    aoMudarBiometria(redesenhar);
    // voltou ao aplicativo depois de 1 minuto fora: para a pessoa, é abrir de novo
    let saiu = 0;
    document.addEventListener('visibilitychange', () => { if (document.hidden) saiu = Date.now(); else if (saiu && Date.now() - saiu > 60000 && this._aberto) cobrarAssinatura(); });
    iniciarSessao().catch(() => { this._v++; });
  }

  _tela() {
    const [secao, sub] = this._rota.partes;
    const breve = titulo => html`<la-em-breve titulo=${titulo}></la-em-breve>`;
    switch (secao || 'inicio') {
      case 'inicio': return html`<la-inicio></la-inicio>`;
      case 'boloes': return html`<la-boloes></la-boloes>`;
      case 'bolao': {
        const p3 = this._rota.partes[2];
        if (sub && !p3) return html`<la-bolao bolao-id=${sub}></la-bolao>`;
        if (sub && p3 === 'palpite') return html`<la-adicionar-jogos bolao-id=${sub} modo="palpite"></la-adicionar-jogos>`;
        if (sub && p3 === 'adicionar-participante') return html`<la-adicionar-participante bolao-id=${sub}></la-adicionar-participante>`;
        if (sub && p3 === 'gerar') return html`<la-gerar-jogos bolao-id=${sub}></la-gerar-jogos>`;
        if (sub && p3 === 'mensagem') return html`<la-enviar-mensagem bolao-id=${sub}></la-enviar-mensagem>`;
        if (sub && p3 === 'avisar') return html`<la-avisar-participantes bolao-id=${sub}></la-avisar-participantes>`;
        if (sub && p3 === 'bilhete') return html`<la-enviar-bilhete bolao-id=${sub}></la-enviar-bilhete>`;
        if (sub && p3 === 'palpites') return html`<la-palpites-recebidos bolao-id=${sub}></la-palpites-recebidos>`;
        if (sub && p3 === 'adicionar-jogos') return html`<la-adicionar-jogos bolao-id=${sub} modo="inserir"></la-adicionar-jogos>`;
        // botões do organizador na aba Financeiro do bolão (antes caíam em "em breve" no celular)
        if (sub && p3 === 'premio-saldo') return html`<la-premio-saldo bolao-id=${sub}></la-premio-saldo>`;
        if (sub && p3 === 'transferir') return html`<la-transferir-saldo bolao-id=${sub}></la-transferir-saldo>`;
        return breve(t('boloes.bolao_label'));
      }
      case 'perfil': return sub === 'dados' ? html`<la-dados-pessoais></la-dados-pessoais>` : html`<la-perfil></la-perfil>`;
      case 'avisos': return html`<la-avisos></la-avisos>`;
      case 'relatorios': return html`<la-relatorios></la-relatorios>`;
      case 'historico': return html`<la-historico></la-historico>`;
      case 'analises': return html`<la-analises ferr=${sub || ''}></la-analises>`;
      case 'organizador':
        if (!sub) return html`<la-organizador></la-organizador>`;
        if (sub === 'boloes') return html`<la-organizador-boloes></la-organizador-boloes>`;
        if (sub === 'criar-bolao') return html`<la-criar-bolao></la-criar-bolao>`;
        if (sub === 'bolao' && this._rota.partes[2] && !this._rota.partes[3]) return html`<la-painel-bolao bolao-id=${this._rota.partes[2]}></la-painel-bolao>`;
        if (sub === 'bolao' && this._rota.partes[2] && this._rota.partes[3] === 'participantes') return html`<la-participantes-bolao bolao-id=${this._rota.partes[2]}></la-participantes-bolao>`;
        if (sub === 'jogos-salvos') return html`<la-jogos-salvos></la-jogos-salvos>`;
        if (sub === 'mensagens') return html`<la-mensagens-organizador bp=${this._rota.partes[2] || ''}></la-mensagens-organizador>`;
        if (sub === 'listas') return html`<la-minhas-listas lista-id=${this._rota.partes[2] || ''}></la-minhas-listas>`;
        if (sub === 'participantes') return html`<la-cadastro-geral></la-cadastro-geral>`;
        if (sub === 'enviar-mensagem') return html`<la-enviar-mensagem></la-enviar-mensagem>`;
        if (sub === 'testar-bilhete') return html`<la-enviar-bilhete></la-enviar-bilhete>`;
        if (sub === 'palpites') return html`<la-palpites-recebidos></la-palpites-recebidos>`;
        if (sub === 'bolao' && this._rota.partes[2] && this._rota.partes[3] === 'transferir') return html`<la-transferir-saldo bolao-id=${this._rota.partes[2]}></la-transferir-saldo>`;
        if (sub === 'bolao' && this._rota.partes[2] && this._rota.partes[3] === 'premio-saldo') return html`<la-premio-saldo bolao-id=${this._rota.partes[2]}></la-premio-saldo>`;
        if (sub === 'bolao' && this._rota.partes[2] && this._rota.partes[3] === 'palpites') return html`<la-palpites-recebidos bolao-id=${this._rota.partes[2]}></la-palpites-recebidos>`;
        if (sub === 'bolao' && this._rota.partes[2] && this._rota.partes[3] === 'editar') return html`<la-criar-bolao bolao-id=${this._rota.partes[2]}></la-criar-bolao>`;
        return breve(t('nav.organizador'));
      case 'resultado': {
        const [, lot, conc, extra] = this._rota.partes;
        if (!lot) { ir('/inicio'); return html``; }
        if (conc && extra === 'locais') return html`<la-locais-premiados loteria=${lot} concurso=${conc}></la-locais-premiados>`;
        return html`<la-resultado loteria=${lot} concurso=${conc || ''}></la-resultado>`;
      }
      case 'ferramentas': return html`<la-ferramentas aba=${sub || 'estatisticas'} loteria=${this._rota.partes[2] || 'megasena'}></la-ferramentas>`;
      case 'planos': return html`<la-planos></la-planos>`;
      case 'admin': return html`<la-admin></la-admin>`;
      case 'qualidade': return html`<la-qualidade loteria=${sub || 'megasena'}></la-qualidade>`;
      case 'conferir': return html`<la-conferir loteria=${sub || 'megasena'}></la-conferir>`;
      case 'gerar': return html`<la-gerar-jogos></la-gerar-jogos>`;
      case 'premiados': return html`<la-premiados></la-premiados>`;
      case 'agenda': return html`<la-agenda></la-agenda>`;
      case 'lotericas': return html`<la-lotericas></la-lotericas>`;
      default: ir('/inicio'); return html``;
    }
  }

  _abrir(d) { this._mais = false; if (d.externo) d.externo(); else ir('/' + d.id); }

  // Item do menu lateral (no tablet vira só o ícone, com o nome na dica)
  _item(d, secao) {
    const ativo = secao === d.id;
    return html`<a class="ml-item ${ativo ? 'ativo' : ''}" href=${d.externo ? '#' : '#/' + d.id} title=${d.rotulo} aria-current=${ativo ? 'page' : 'false'}
      @click=${e => { e.preventDefault(); this._abrir(d); }}>
      <m3e-icon name=${d.icone} ?filled=${ativo} aria-hidden="true"></m3e-icon><span class="ml-rot">${d.rotulo}</span>${d.ponto ? html`<span class="ml-ponto" aria-label=${t('v7.nav.nao_lidas')}></span>` : ''}
    </a>`;
  }

  // Aba da barra de baixo do celular
  _aba(d, ativo, aoClicar) {
    return html`<button type="button" class="bi-aba ${ativo ? 'ativa' : ''}" aria-current=${ativo ? 'page' : 'false'} @click=${aoClicar}>
      <span class="bi-pilula"><m3e-icon name=${d.icone} ?filled=${ativo} aria-hidden="true"></m3e-icon>${d.ponto ? html`<span class="ml-ponto"></span>` : ''}</span>
      <span class="bi-rot">${d.rotulo}</span>
    </button>`;
  }

  _usuario(c, secao) {
    const ativo = secao === 'perfil';
    return html`<a class="ml-usuario ${ativo ? 'ativo' : ''}" href="#/perfil" title=${t('v7.nav.perfil_ajustes')} @click=${e => { e.preventDefault(); this._mais = false; ir('/perfil'); }}>
      <span class="ml-avatar">${c.foto ? html`<img src=${c.foto} alt="">` : iniciais(c.nome)}</span>
      <span class="ml-usuario-txt"><b>${nomeCurto(c.nome)}</b><small>${t('v7.nav.perfil_ajustes')}</small></span>
    </a>`;
  }

  _sino(c) {
    return html`<button type="button" class="topo-sino" aria-label=${t('nav.avisos')} title=${t('nav.avisos')} @click=${() => ir('/avisos')}>
      <m3e-icon name="notifications" aria-hidden="true"></m3e-icon>${c.naoLidas > 0 ? html`<span class="ml-ponto"></span>` : ''}</button>`;
  }

  // Atalho "Planos" no topo (computador e celular; no celular só o ícone): quem entra com o teste gratuito precisa achar a troca de plano sempre à mão
  _planos(secao) {
    return html`<a class="topo-planos ${secao === 'planos' ? 'ativo' : ''}" href="#/planos" title=${t('v7.planos.titulo')} aria-label=${t('v7.planos.titulo')} aria-current=${secao === 'planos' ? 'page' : 'false'} @click=${e => { e.preventDefault(); ir('/planos'); }}>
      <m3e-icon name="workspace_premium" aria-hidden="true"></m3e-icon>${t('v7.planos.titulo')}</a>`;
  }

  _marca() {
    return html`<a class="ml-marca" href="#/inicio" @click=${e => { e.preventDefault(); ir('/inicio'); }} aria-label="LottoAnalytics">
      <img src="./icons/icon-192.png" alt="" width="42" height="42"><span class="ml-marca-txt"><b>LOTTO</b><b>ANALYTICS</b></span></a>`;
  }

  // a etapa atual da trilha sempre à vista (no celular a trilha rola de lado)
  updated() {
    this._rolarTrilhas();
    // Falta assinar algum bolão: pergunta assim que o aplicativo abre, em qualquer tela (a Página Inicial e a do bolão já pedem sozinhas)
    const [secao, , sub] = this._rota.partes, aberto = sessaoPronta() && !!usuarioAtual() && !emRecuperacao() && !precisaDesbloquear();
    if (aberto && !this._aberto && (secao || 'inicio') !== 'inicio' && !(secao === 'bolao' && !sub)) cobrarAssinatura();
    this._aberto = aberto;
  }
  _rolarTrilhas() { this.querySelectorAll('.trilha ol').forEach(ol => { ol.scrollLeft = ol.scrollWidth; }); } // são duas trilhas (barra do computador e celular): a etapa atual fica à vista nas duas

  // Trilha de navegação com as últimas 4 etapas, clicáveis (lib/trilha.js — como o breadcrumb do celular 6.2.1, que tinha 3).
  _trilha(secao) {
    if (secao === 'inicio') return '';
    const et = etapas();
    return html`
      <nav class="trilha" aria-label=${t('crumb.aria')}>
        <ol>${et.map((e, i) => html`<li>${i ? html`<m3e-icon name="chevron_right" aria-hidden="true"></m3e-icon>` : ''}${e.atual
          ? html`<span aria-current="page">${e.rot}</span>`
          : html`<a href=${e.hash} @click=${ev => { ev.preventDefault(); irParaEtapa(e.hash); }}>${e.rot}</a>`}</li>`)}</ol>
        ${this._comoFazer(secao)}
      </nav>`;
  }

  // Celular: o caminho até aqui (sem a tela atual, que é o título logo abaixo), na barra de cima
  _trilhaTopo(et) {
    return html`<nav class="trilha trilha-topo" aria-label=${t('crumb.aria')}><ol>${et.slice(0, -1).map((e, i) => html`<li>${i ? html`<m3e-icon name="chevron_right" aria-hidden="true"></m3e-icon>` : ''}<a href=${e.hash}
      @click=${ev => { ev.preventDefault(); irParaEtapa(e.hash); }}>${e.rot}</a></li>`)}</ol></nav>`;
  }

  _comoFazer(secao) {
    const url = videoComoFazer(secao);
    if (!url) return '';
    const txt = t('cf.botao');
    return html`<button class="como-fazer" type="button" aria-label=${txt} title=${txt} @click=${() => abrirVideo(url)}>
      <m3e-icon name="play_arrow" filled aria-hidden="true"></m3e-icon><span>${txt}</span>
    </button>`;
  }

  render() {
    const secao = this._rota.partes[0] || 'inicio';
    const tema = temaAtual();
    const lista = destinos(conta());
    let conteudo;
    if (!sessaoPronta()) conteudo = html`<div class="centro"><m3e-loading-indicator aria-label=${t('v7.carregando')}></m3e-loading-indicator></div>`;
    else if (!usuarioAtual()) conteudo = html`<la-entrar></la-entrar>`;
    else if (emRecuperacao()) conteudo = html`<la-entrar recuperar></la-entrar>`; // veio do link do e-mail: escolher a senha nova
    else if (precisaDesbloquear()) conteudo = html`<la-desbloqueio></la-desbloqueio>`;
    else {
      const c = conta();
      const et = etapas();
      const atual = et[et.length - 1];
      const anterior = et.length > 1 ? et[et.length - 2] : null;
      const naBarra = NA_BARRA.map(id => lista.find(d => d.id === id)).filter(Boolean);
      const noMais = lista.filter(d => !NA_BARRA.includes(d.id));
      const onde = secao === 'bolao' ? 'boloes' : secao; // dentro de um bolão, a aba acesa é Bolões
      const maisAtivo = !NA_BARRA.includes(onde);
      const raiz = RAIZ.includes(secao) && this._rota.partes.length <= 1;
      conteudo = html`
      <div class="app" ?data-raiz=${raiz} data-secao=${secao}>
        <nav class="menu-lateral" aria-label=${t('v7.nav.principal')}>
          ${this._marca()}
          ${lista.filter(d => !d.soCelular).map(d => this._item(d, onde))}
          <span class="ml-espaco"></span>
          ${this._usuario(c, secao)}
        </nav>
        <header class="topo">
          <div class="topo-cel">
            ${raiz || !anterior
              ? html`<img class="topo-logo" src="./icons/icon-192.png" alt="" width="36" height="36">`
              : html`<button type="button" class="topo-voltar" aria-label=${t('geral.voltar')} @click=${() => irParaEtapa(anterior.hash)}><m3e-icon name="arrow_back" aria-hidden="true"></m3e-icon></button>`}
            ${raiz || !anterior ? '' : this._trilhaTopo(et)}
            <span class="topo-titulo">${secao === 'inicio' ? t('v7.nav.inicio') : secao === 'boloes' && this._rota.partes.length <= 1 ? t('boloes.meus_boloes') : (atual && atual.rot) || ''}</span>
          </div>
          <div class="topo-trilha">${secao === 'inicio' ? html`<span class="topo-inicio">${t('v7.nav.inicio')}</span>` : this._trilha(secao)}</div>
          <div class="topo-acoes">${raiz ? html`<span class="topo-video">${this._comoFazer(secao)}</span>` : ''}${this._sino(c)}${this._planos(secao)}<la-seletor-idioma class="topo-idioma"></la-seletor-idioma></div>
        </header>
        <main class="principal">${secao === 'inicio' ? '' : html`<div class="trilha-cel">${this._comoFazer(secao)}</div>`}${this._tela()}</main>
        <nav class="barra-inferior" aria-label=${t('v7.nav.principal')}>
          ${naBarra.map(d => this._aba(d, onde === d.id, () => this._abrir(d)))}
          ${this._aba({ icone: 'menu', rotulo: t('v7.nav.mais') }, maisAtivo || this._mais, () => { this._mais = !this._mais; })}
        </nav>
        ${this._mais ? html`<div class="mais-fundo" @click=${() => { this._mais = false; }}></div>
          <div class="mais-folha" role="dialog" aria-label=${t('v7.nav.mais')}>
            ${this._usuario(c, secao)}
            ${noMais.map(d => this._item(d, secao))}
            <a class="ml-item ml-sair" href="#" title=${t('geral.sair')} @click=${e => { e.preventDefault(); this._mais = false; sair(); }}>
              <m3e-icon name="logout" aria-hidden="true"></m3e-icon><span class="ml-rot">${t('geral.sair')}</span></a>
          </div>` : ''}
      </div>`;
    }
    return html`
      <m3e-theme color=${PALETA[tema].cor} variant=${PALETA[tema].variante} scheme=${tema} motion="standard">
        ${AMBIENTE !== 'producao' ? html`<div class="faixa-dev" role="note">${t('v7.ambiente_dev')}</div>` : ''}
        ${conteudo}
      </m3e-theme>`;
  }
}
customElements.define('la-app', LaApp);
