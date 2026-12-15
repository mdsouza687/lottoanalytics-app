import { LitElement, html } from 'lit';
import { t, idiomaAtual } from '../lib/i18n.js';
import { rpc } from '../lib/supabase.js';
import { ir } from '../lib/rotas.js';
import { confirmar } from '../lib/avisos.js';
import { carregarConta } from '../lib/conta.js';
import { rico } from '../lib/texto.js';

// Avisos, igual ao app ativo (renderNotificacoes / _tituloNotificacao / _abrirNotificacao):
// lista com ícone por tipo, título montado pelo tipo e pelos dados, data e hora, não lidos em destaque;
// tocar marca como lido e abre o lugar certo; "x" apaga um; "Limpar tudo" apaga todos (com confirmação).
const ICONE = { confirmacao_pagamento: 'verified', resultado_sem_premio: 'description', resultado_com_premio: 'trophy', convite_criado: 'mail',
  novo_bolao: 'celebration', comprovante_enviado: 'receipt_long', bolao_ativado_automatico: 'smart_toy', novo_organizador_teste: 'star',
  credito_avulso: 'login', saldo_transferido: 'login', saldo_a_devolver: 'logout', solicitacao_senha: 'lock_open', loterica_inexistente: 'location_on' };
const n2 = x => Number(x || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function tituloAviso(tipo, p) {
  p = p || {};
  if (tipo === 'loterica_inexistente') return 'Lotérica informada como inexistente: ' + (p.nome || '?') + (p.endereco ? ' — ' + p.endereco : '');
  if (tipo === 'solicitacao_senha') return 'Pedido de nova senha: ' + (p.nome || p.email || '?') + (p.nome && p.email ? ' (' + p.email + ')' : '');
  if (tipo === 'comprovante_enviado') return t('notif.tipo_comprovante_enviado_de', { nome: p.participante_nome || '?', bolao: p.bolao_nome || '' });
  if (tipo === 'bolao_ativado_automatico') return t('notif.tipo_bolao_ativado_automatico', { bolao: p.bolao_nome || '', motivo: p.motivo === 'todos_pagos' ? t('notif.motivo_todos_pagos') : t('notif.motivo_prazo_vencido') });
  if (tipo === 'palpite_recebido') return t('notif.tipo_palpite_recebido', { nome: p.participante_nome || '?', bolao: p.bolao_nome || '', n: p.qtd || 1 });
  if (tipo === 'palpite_analisado') return t(p.resultado === 'vinculado' ? 'notif.tipo_palpite_vinculado' : 'notif.tipo_palpite_recusado', { bolao: p.bolao_nome || '' });
  if (tipo === 'credito_avulso') return t('notif.tipo_credito_avulso', { valor: n2(p.valor), bolao: p.bolao_nome || '' });
  if (tipo === 'saldo_transferido') {
    const sit = ['parcial', 'cobre', 'sobra', 'ajustada', 'ajustada_cobre', 'completa', 'completa_cobre'].includes(p.situacao) ? p.situacao : 'saldo';
    return t('notif.tipo_saldo_transf_' + sit, { valor: n2(p.valor), origem: p.origem_nome || '', bolao: p.bolao_nome || '', n: p.cotas || 0, antes: p.cotas_antes || 0, falta: n2(p.falta), sobra: n2(p.sobra) });
  }
  if (tipo === 'saldo_a_devolver') return t('notif.tipo_saldo_a_devolver', { valor: n2(p.valor), bolao: p.bolao_nome || '' });
  if (tipo === 'ocr_comprovante') return t(p.ok ? 'notif.tipo_ocr_ok' : 'notif.tipo_ocr_falha', { nome: p.participante_nome || '?', bolao: p.bolao_nome || '' });
  if (tipo === 'jogo_excluido' || tipo === 'bilhete_excluido') return t('notif.tipo_' + tipo, { bolao: p.bolao_nome || '', motivo: p.motivo || '—' }); // compliance (15/12/2026)
  if (tipo === 'novo_organizador_teste') return t('notif.tipo_novo_organizador_teste', { nome: p.nome || '?' });
  const fixo = { confirmacao_pagamento: 'notif.tipo_confirmacao_pagamento', resultado_sem_premio: 'notif.tipo_resultado_sem_premio', resultado_com_premio: 'notif.tipo_resultado_com_premio',
    convite_criado: 'notif.tipo_convite_criado', convite_aceito: 'notif.tipo_convite_aceito', novo_bolao: 'notif.tipo_novo_bolao' }[tipo];
  return fixo ? t(fixo) : tipo;
}

class LaAvisos extends LitElement {
  static properties = { _lista: { state: true }, _erro: { state: true } };
  createRenderRoot() { return this; }
  connectedCallback() { super.connectedCallback(); this._carregar(); }

  async _carregar() {
    try { this._lista = (await rpc('rpc_participante_minhas_notificacoes')) || []; this._erro = false; }
    catch (e) { this._erro = true; this._lista = []; }
    carregarConta().catch(() => {}); // atualiza o ponto de não lidos no menu
  }

  async _abrir(n) {
    try { await rpc('rpc_participante_marcar_notificacao_lida', { p_notificacao_id: n.id }); } catch (e) {}
    carregarConta().catch(() => {});
    if (n.tipo === 'novo_bolao') {
      const lista = await rpc('rpc_participante_meus_boloes').catch(() => []);
      ir((lista || []).some(b => String(b.bolao_id) === String(n.bolao_id) && b.convite_status === 'pendente') ? '/inicio' : '/boloes');
      return;
    }
    if (n.tipo === 'solicitacao_senha') return ir('/admin');
    if (n.tipo === 'palpite_recebido' && n.bolao_id) return ir('/bolao/' + n.bolao_id + '/palpites');
    if (n.tipo === 'palpite_analisado' && n.bolao_id) return ir('/bolao/' + n.bolao_id + '/palpite');
    if (n.bolao_id) return ir('/bolao/' + n.bolao_id);
    this._carregar();
  }

  async _apagar(n) { await rpc('rpc_participante_apagar_notificacao', { p_notificacao_id: n.id }).catch(() => {}); this._carregar(); }
  async _limpar() {
    if (!(await confirmar(t('notif.confirm_apagar_todos'), t('notif.limpar_tudo'), true))) return;
    await rpc('rpc_participante_limpar_notificacoes').catch(() => {}); this._carregar();
  }

  _icone(n) { return n.tipo === 'ocr_comprovante' ? (n.payload && n.payload.ok ? 'verified' : 'notifications') : ICONE[n.tipo] || 'notifications'; }
  _data(iso) { if (!iso) return ''; const d = new Date(iso), l = idiomaAtual(); return d.toLocaleDateString(l) + ' ' + d.toLocaleTimeString(l, { hour: '2-digit', minute: '2-digit' }); }

  render() {
    const l = this._lista;
    return html`
      <div class="tela" style="max-width:760px">
        <header class="cabeca-lista"><h1>${t('nav.avisos')}</h1>
          ${l && l.length ? html`<m3e-button variant="text" @click=${() => this._limpar()}><m3e-icon slot="icon" name="delete"></m3e-icon>${t('notif.limpar_tudo')}</m3e-button>` : ''}</header>
        ${!l ? html`<div class="centro" style="min-height:30dvh"><m3e-loading-indicator></m3e-loading-indicator></div>`
          : this._erro ? html`<div class="erro" role="alert">${t('notif.erro_carregar')}</div>`
          : !l.length ? html`<div class="vazio"><m3e-icon name="notifications"></m3e-icon><span>${rico(t('notif.nenhum_aviso'))}</span></div>`
          : html`<m3e-action-list>${l.map(n => html`
              <m3e-list-action class=${n.lido_em ? '' : 'nao-lida'} @click=${() => this._abrir(n)}>
                <span slot="leading" class="selo-icone"><m3e-icon name=${this._icone(n)}></m3e-icon></span>
                <span class="aviso-txt">${rico(tituloAviso(n.tipo, n.payload))}</span>
                <span slot="supporting-text" class="sub">${this._data(n.enviado_em)}</span>
                <m3e-icon-button slot="trailing" aria-label=${t('notif.apagar_este_aviso')} @click=${e => { e.stopPropagation(); this._apagar(n); }}><m3e-icon name="close"></m3e-icon></m3e-icon-button>
              </m3e-list-action>`)}</m3e-action-list>`}
      </div>`;
  }
}
customElements.define('la-avisos', LaAvisos);
