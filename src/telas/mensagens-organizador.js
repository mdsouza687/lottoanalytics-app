import { LitElement, html } from 'lit';
import { t, idiomaAtual } from '../lib/i18n.js';
import { sb } from '../lib/supabase.js';
import { ir } from '../lib/rotas.js';
import { puro } from '../lib/texto.js';
import { meusBoloesOrganizador } from './organizador.js';
import { abasBoloes, abaVazia, separar } from '../componentes/abas-boloes.js';
import '../componentes/mensagens-bolao.js';
import { iconeCab } from '../lib/cabecalho.js';
import { colunas } from '../lib/colunas.js';

// Mensagens com os participantes (renderMensagensOrganizador + renderConversaOrganizador do app ativo): uma conversa por
// participante de cada bolão do organizador, com a última mensagem, a hora e as não lidas; primeiro as que têm não
// lidas, depois as mais recentes. Abrir = a mesma conversa do participante, vista do lado do organizador.
// Rotas: #/organizador/mensagens e #/organizador/mensagens/<bolao_participante_id>.
const sem = s => puro(String(s || '').replace(/<[^>]+>/g, '')).trim();
function hora(iso) {
  const d = new Date(iso), loc = idiomaAtual(), h = d.toLocaleTimeString(loc, { hour: '2-digit', minute: '2-digit' });
  return d.toDateString() === new Date().toDateString() ? h : d.toLocaleDateString(loc) + ' ' + h;
}

class LaMensagensOrganizador extends LitElement {
  static properties = { bp: { type: String, attribute: 'bp' }, _v: { state: true } };
  createRenderRoot() { return this; }
  constructor() { super(); this._v = 0; this.conversas = null; this.nome = ''; this.falha = ''; this.aberta = 'ativos'; }
  connectedCallback() { super.connectedCallback(); this._carregar(); }
  updated(m) { if (m.has('bp') && m.get('bp') !== undefined) this._carregar(); }

  async _carregar() {
    this.falha = '';
    if (this.bp) {
      const { data, error } = await sb.from('bolao_participantes').select('id,nome,bolao_id').eq('id', this.bp).maybeSingle();
      if (error || !data) this.falha = sem(t('organizador.nao_carregou_conversa')); else this.nome = data.nome;
      this._v++; return;
    }
    const boloes = await meusBoloesOrganizador().catch(() => []);
    if (!boloes.length) { this.conversas = []; this._v++; return; }
    const nomeBolao = {}, fim = {}; boloes.forEach(b => { nomeBolao[b.id] = b.nome; fim[b.id] = b.encerrado; });
    const { data: parts, error: e1 } = await sb.from('bolao_participantes').select('id,bolao_id,nome').in('bolao_id', boloes.map(b => b.id)).is('deleted_at', null);
    if (e1 || !parts || !parts.length) { this.conversas = []; this._v++; return; }
    const { data: msgs, error: e2 } = await sb.from('bolao_mensagens').select('*').in('bolao_participante_id', parts.map(p => p.id)).order('criado_em', { ascending: false });
    const porBp = {}; (e2 ? [] : msgs || []).forEach(m => { (porBp[m.bolao_participante_id] = porBp[m.bolao_participante_id] || []).push(m); });
    this.conversas = parts.map(p => { const ms = porBp[p.id] || []; return { id: p.id, encerrado: fim[p.bolao_id], bolao: nomeBolao[p.bolao_id] || '', nome: p.nome, ultima: ms[0] || null, naoLidas: ms.filter(m => m.remetente === 'participante' && !m.lida_em).length }; })
      .filter(c => !c.encerrado || c.ultima) // bolão encerrado: só a conversa que já existe
      .sort((a, b) => {
        if ((b.naoLidas > 0) !== (a.naoLidas > 0)) return b.naoLidas > 0 ? 1 : -1;
        return (b.ultima ? new Date(b.ultima.criado_em).getTime() : 0) - (a.ultima ? new Date(a.ultima.criado_em).getTime() : 0);
      });
    if (this.conversas.length && this.conversas[0].naoLidas) this.aberta = this.conversas.some(c => c.naoLidas && !c.encerrado) ? 'ativos' : 'inativos'; // abre onde há mensagem nova
    this._v++;
  }

  _cab(titulo, sub, voltar) {
    return html`<header class="cabeca">
      <m3e-icon-button aria-label=${t('geral.voltar')} @click=${() => ir(voltar)}><m3e-icon name="arrow_back"></m3e-icon></m3e-icon-button>
      ${iconeCab('forum')}<div class="cabeca-txt"><h1>${titulo}</h1>${sub ? html`<p class="meta">${sub}</p>` : ''}</div></header>`;
  }

  render() {
    if (this.bp) return html`<div class="tela">
      ${this._cab(this.nome || sem(t('perfil.mensagens_participantes')), '', '/organizador/mensagens')}
      ${this.falha ? html`<div class="erro" role="alert"><span>${this.falha}</span></div>` : this.nome ? html`<la-mensagens-bolao bp=${this.bp} lado="organizador" titulo=${this.nome}></la-mensagens-bolao>` : ''}
    </div>`;
    if (!this.conversas) return html`<div class="centro"><m3e-loading-indicator aria-label=${t('geral.carregando_pontos')}></m3e-loading-indicator></div>`;
    const { ativos, inativos } = separar(this.conversas), lista = inativos.length && this.aberta === 'inativos' ? inativos : ativos;
    return html`<div class="tela">
      ${this._cab(sem(t('perfil.mensagens_participantes')), sem(t('organizador.converse_com_participantes')), '/organizador')}
      ${inativos.length ? abasBoloes(this.conversas, this.aberta, id => { this.aberta = id; this._v++; }, l => l.reduce((n, c) => n + c.naoLidas, 0)) : ''}
      ${!this.conversas.length ? html`<section class="painel"><div class="vazio"><m3e-icon name="info"></m3e-icon><span>${sem(t('organizador.nenhum_participante_vinculado'))}</span></div></section>` : !lista.length ? html`<section class="painel">${abaVazia('ativos')}</section>` : html`
        <m3e-action-list class="painel em-colunas" style=${colunas(lista.length, 3)}>${lista.map(c => html`
          <m3e-list-action @click=${() => ir('/organizador/mensagens/' + c.id)}>
            <m3e-icon slot="leading" name=${c.naoLidas ? 'mark_chat_unread' : 'chat'}></m3e-icon>
            <span class="nm">${c.nome}${c.naoLidas ? html` <span class="tag perigo-tag">${c.naoLidas}</span>` : ''}</span>
            <span slot="supporting-text">${c.bolao} · ${c.ultima ? (c.ultima.remetente === 'organizador' ? sem(t('organizador.voce_dois_pontos')) + ' ' : '') + c.ultima.mensagem : sem(t('organizador.nenhuma_msg_ainda_curta'))}</span>
            ${c.ultima ? html`<small slot="trailing" class="meta">${hora(c.ultima.criado_em)}</small>` : ''}
          </m3e-list-action>`)}</m3e-action-list>`}
    </div>`;
  }
}
customElements.define('la-mensagens-organizador', LaMensagensOrganizador);
