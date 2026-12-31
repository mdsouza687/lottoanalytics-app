import { LitElement, html } from 'lit';
import { t, idiomaAtual, traduzirValor } from '../lib/i18n.js';
import { rpc } from '../lib/supabase.js';
import { ir } from '../lib/rotas.js';
import { confirmar } from '../lib/avisos.js';
import { carregarConta } from '../lib/conta.js';
import { rico, puro } from '../lib/texto.js';
import { nomeLoteria } from '../lib/loterias.js';
import { iconeCab } from '../lib/cabecalho.js';
import { colunas } from '../lib/colunas.js';

// Avisos, igual ao app ativo (renderNotificacoes / _tituloNotificacao / _abrirNotificacao):
// lista com ícone por tipo, título montado pelo tipo e pelos dados, data e hora, não lidos em destaque;
// tocar marca como lido e abre o lugar certo; "x" apaga um; "Limpar tudo" apaga todos (com confirmação).
const ICONE = { confirmacao_pagamento: 'verified', resultado_sem_premio: 'description', resultado_com_premio: 'trophy', convite_criado: 'mail',
  novo_bolao: 'celebration', comprovante_enviado: 'receipt_long', bolao_ativado_automatico: 'smart_toy', novo_organizador_teste: 'star',
  credito_avulso: 'payments', saldo_transferido: 'sync_alt', saldo_a_devolver: 'logout', solicitacao_senha: 'lock_open', loterica_inexistente: 'location_on',
  palpite_recebido: 'casino', palpite_analisado: 'casino', jogo_excluido: 'delete', bilhete_excluido: 'receipt_long', convite_aceito: 'check_circle', mensagem: 'campaign', assinatura_pendente: 'edit',
  bolao_ativado: 'celebration', removido_pagamento: 'logout', prazo_pagamento: 'schedule', premio_creditado: 'trophy' };
const n2 = x => traduzirValor(Number(x || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }));

// Só o texto do dicionário do app pode trazer marcação (<b>, ícones). Nome de bolão, de pessoa e motivo são digitados por alguém:
// entram neutralizados, senão viravam código da página na tela de quem recebe o aviso (29/12/2026).
const neutro = s => s.replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const seguro = p => Object.fromEntries(Object.entries(p || {}).map(([k, v]) => [k, typeof v === 'string' ? neutro(v) : v]));

export function tituloAviso(tipo, p) {
  p = p || {};
  if (tipo === 'mensagem') return p.titulo || t('boloes.aviso_organizador'); // escrita pelo organizador (29/12/2026): título e texto como ele escreveu
  if (tipo === 'assinatura_pendente') return t('notif.tipo_assinatura_pendente', { bolao: p.bolao_nome || '' });
  // Desde 29/12/2026 estes também ficam guardados (antes só chegavam como notificação)
  if (tipo === 'confirmacao_pagamento' && p.bolao_nome) return t(p.cotas === 1 ? 'notif.tipo_pagamento_ok_1' : 'notif.tipo_pagamento_ok', { bolao: p.bolao_nome, n: p.cotas || 0 });
  if (tipo === 'bolao_ativado') return t(p.saldo_por_cota > 0 ? 'notif.tipo_bolao_ativado_saldo' : 'notif.tipo_bolao_ativado', { bolao: p.bolao_nome || '', valor: n2(p.saldo_por_cota) });
  if (tipo === 'removido_pagamento') return t(p.falta === 'assinatura' ? 'notif.tipo_removido_assinatura' : 'notif.tipo_removido_pagamento', { bolao: p.bolao_nome || '' });
  if (tipo === 'prazo_pagamento') {
    const d = new Date(p.prazo), l = idiomaAtual();
    return t(d > new Date() ? 'notif.tipo_prazo_pagamento' : 'notif.tipo_prazo_encerrado', { bolao: p.bolao_nome || '',
      data: d.toLocaleDateString(l, { day: '2-digit', month: '2-digit', year: 'numeric' }), hora: d.toLocaleTimeString(l, { hour: '2-digit', minute: '2-digit' }) });
  }
  if (tipo === 'premio_creditado') return t('notif.tipo_premio_creditado', { valor: n2(p.total), bolao: p.bolao_nome || '' });
  if (tipo === 'loterica_inexistente') return 'Lotérica informada como inexistente: ' + (p.nome || '?') + (p.endereco ? ' — ' + p.endereco : '');
  if (tipo === 'solicitacao_senha') return 'Pedido de nova senha: ' + (p.nome || p.email || '?') + (p.nome && p.email ? ' (' + p.email + ')' : '');
  if (tipo === 'comprovante_enviado') return t('notif.tipo_comprovante_enviado_de', { nome: p.participante_nome || '?', bolao: p.bolao_nome || '' });
  if (tipo === 'bolao_ativado_automatico') return t('notif.tipo_bolao_ativado_automatico', { bolao: p.bolao_nome || '', motivo: p.motivo === 'todos_pagos' ? t('notif.motivo_todos_pagos') : t('notif.motivo_prazo_vencido') });
  if (tipo === 'palpite_recebido') return t('notif.tipo_palpite_recebido', { nome: p.participante_nome || '?', bolao: p.bolao_nome || '', n: p.qtd || 1 });
  if (tipo === 'palpite_analisado') return t(p.resultado === 'vinculado' ? 'notif.tipo_palpite_vinculado' : 'notif.tipo_palpite_recusado', { bolao: p.bolao_nome || '' });
  if (tipo === 'credito_avulso') return t('notif.tipo_credito_avulso', { valor: n2(p.valor), bolao: p.bolao_nome || '' });
  if (tipo === 'saldo_transferido') {
    const sit = ['assinar', 'parcial', 'cobre', 'sobra', 'ajustada', 'ajustada_cobre', 'completa', 'completa_cobre'].includes(p.situacao) ? p.situacao : 'saldo';
    return t('notif.tipo_saldo_transf_' + sit, { valor: n2(p.valor), origem: p.origem_nome || '', bolao: p.bolao_nome || '', n: p.cotas || 0, antes: p.cotas_antes || 0, falta: n2(p.falta), sobra: n2(p.sobra) });
  }
  if (tipo === 'saldo_a_devolver') return t('notif.tipo_saldo_a_devolver', { valor: n2(p.valor), bolao: p.bolao_nome || '' });
  if (tipo === 'ocr_comprovante') return t(p.ok ? 'notif.tipo_ocr_ok' : 'notif.tipo_ocr_falha', { nome: p.participante_nome || '?', bolao: p.bolao_nome || '' });
  if (tipo === 'jogo_excluido' || tipo === 'bilhete_excluido') return t('notif.tipo_' + tipo, { bolao: p.bolao_nome || '', motivo: p.motivo || '—' }); // compliance (15/12/2026)
  if (tipo === 'novo_organizador_teste') return t('notif.tipo_novo_organizador_teste', { nome: p.nome || '?' });
  if (tipo === 'calendario_sorteio') { // só para o administrador (texto em português, como os outros avisos dele): a Caixa mudou os dias de um sorteio
    const nd = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'], lista = v => (Array.isArray(v) ? v : []).map(d => nd[d]).join(', ');
    return 'Dias de sorteio mudaram: os 3 últimos de ' + nomeLoteria(p.loteria) + ' caíram em ' + lista(p.dias_observados) + ' (a tabela do app diz ' + lista(p.dias_tabela) + '). Atualize a tabela de dias do app.';
  }
  const fixo = { confirmacao_pagamento: 'notif.tipo_confirmacao_pagamento', resultado_sem_premio: 'notif.tipo_resultado_sem_premio', resultado_com_premio: 'notif.tipo_resultado_com_premio',
    convite_criado: 'notif.tipo_convite_criado', convite_aceito: 'notif.tipo_convite_aceito', novo_bolao: 'notif.tipo_novo_bolao' }[tipo];
  return fixo ? t(fixo) : tipo;
}

// Para onde foi o prêmio, com os mesmos textos da notificação
const linhasPremio = p => !(p.reserva > 0) && !(p.pix > 0) ? [t('boloes.notif_premio_corpo_simples', { valor: n2(p.credito) })]
  : [p.credito > 0 && t('boloes.notif_premio_linha_credito', { valor: n2(p.credito) }),
    p.reserva > 0 && t(p.reserva_auto ? 'boloes.notif_premio_linha_reserva_auto' : 'boloes.notif_premio_linha_reserva', { valor: n2(p.reserva) }),
    p.pix > 0 && t('boloes.notif_premio_linha_pix', { valor: n2(p.pix) })].filter(Boolean);
// Texto que vai embaixo do título. Quem tem texto abre inteiro ao tocar; quem não tem leva direto ao lugar certo.
const textoAviso = n => { const p = n.payload || {}; return n.tipo === 'mensagem' || n.tipo === 'prazo_pagamento' ? p.corpo || '' : n.tipo === 'premio_creditado' ? linhasPremio(p).map(puro).join(' ') : ''; };

class LaAvisos extends LitElement {
  static properties = { _lista: { state: true }, _erro: { state: true }, _msg: { state: true } };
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
    if (n.tipo === 'mensagem' || textoAviso(n)) { n.lido_em = n.lido_em || new Date().toISOString(); this._msg = n; return; }
    if (n.tipo === 'removido_pagamento') return this._carregar(); // já não participa: não há bolão para abrir
    if (n.tipo === 'prazo_pagamento') return this._abrirBolao(n);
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

  // Mensagem inteira, com quem mandou, o bolão e a hora. Quem ainda não aceitou o convite vai para a Página Inicial, onde ele está.
  async _abrirBolao(n) {
    this._msg = null;
    const lista = await rpc('rpc_participante_meus_boloes').catch(() => []);
    ir((lista || []).some(b => String(b.bolao_id) === String(n.bolao_id) && b.convite_status === 'pendente') ? '/inicio' : '/bolao/' + n.bolao_id);
  }
  _mensagem() {
    const n = this._msg; if (!n) return '';
    const p = n.payload || {}, fechar = () => { this._msg = null; }, prazo = n.tipo === 'prazo_pagamento'; // no prazo, o título e o texto são os que o organizador escreveu
    return html`<m3e-dialog open @closed=${fechar}><span slot="header">${puro(prazo && p.titulo ? p.titulo : tituloAviso(n.tipo, p))}</span>
      <div class="modal-corpo"><p class="meta">${[p.de, p.bolao_nome, this._data(n.enviado_em)].filter(Boolean).join(' · ')}</p>
        ${prazo && p.titulo ? html`<p class="av-mensagem">${puro(tituloAviso(n.tipo, p))}</p>` : ''}
        ${n.tipo === 'premio_creditado' ? linhasPremio(p).map(l => html`<p class="av-mensagem">${rico(l)}</p>`) : html`<p class="av-mensagem">${p.corpo || ''}</p>`}</div>
      <div slot="actions" class="botoes-linha">
        ${n.bolao_id ? html`<button type="button" class="la-btn" @click=${() => this._abrirBolao(n)}>${t('v7.av.abrir_bolao')}</button>` : ''}
        <button type="button" class="la-btn ouro" @click=${fechar}>${t('geral.fechar')}</button></div>
    </m3e-dialog>`;
  }

  async _apagar(n) { await rpc('rpc_participante_apagar_notificacao', { p_notificacao_id: n.id }).catch(() => {}); this._carregar(); }
  async _limpar() {
    if (!(await confirmar(t('notif.confirm_apagar_todos'), t('notif.limpar_tudo'), true))) return;
    await rpc('rpc_participante_limpar_notificacoes').catch(() => {}); this._carregar();
  }

  _icone(n) { if (n.tipo === 'mensagem' && n.payload && n.payload.origem === 'jogos') return 'casino'; return n.tipo === 'ocr_comprovante' ? (n.payload && n.payload.ok ? 'verified' : 'notifications') : ICONE[n.tipo] || 'notifications'; }
  _data(iso) { if (!iso) return ''; const d = new Date(iso), l = idiomaAtual(); return d.toLocaleDateString(l) + ' ' + d.toLocaleTimeString(l, { hour: '2-digit', minute: '2-digit' }); }

  // "HOJE", "ONTEM" ou a data, para agrupar a lista como no Figma
  _dia(iso) {
    const d = new Date(iso), h = new Date(), ont = new Date(); ont.setDate(h.getDate() - 1);
    const mesmo = (a, b) => a.toDateString() === b.toDateString();
    return mesmo(d, h) ? t('v7.av.hoje') : mesmo(d, ont) ? t('v7.av.ontem') : d.toLocaleDateString(idiomaAtual(), { day: '2-digit', month: 'long' });
  }
  _hora(iso) { return new Date(iso).toLocaleTimeString(idiomaAtual(), { hour: '2-digit', minute: '2-digit' }); }

  _linha(n) {
    const msg = n.tipo === 'mensagem', p = n.payload || {}, texto = textoAviso(n);
    return html`<div class="av-linha ${n.lido_em ? '' : 'nao-lida'}">
      <button type="button" class="av-abrir" @click=${() => this._abrir(n)}>
        <span class="la-icone-q ${n.lido_em ? 'lida' : ''}"><m3e-icon name=${this._icone(n)}></m3e-icon></span>
        <span class="la-linha-txt"><span class="av-txt">${msg ? puro(tituloAviso(n.tipo, p)) : rico(tituloAviso(n.tipo, seguro(p)))}</span>${texto ? html`<span class="av-corpo">${texto}</span>` : ''}<span class="la-linha-sub">${this._hora(n.enviado_em)}</span></span>
        ${n.lido_em ? '' : html`<span class="la-selo ouro">${t('v7.av.novo')}</span>`}
      </button>
      <button type="button" class="av-apagar" aria-label=${t('notif.apagar_este_aviso')} title=${t('notif.apagar_este_aviso')} @click=${() => this._apagar(n)}><m3e-icon name="delete"></m3e-icon></button>
    </div>`;
  }

  render() {
    const l = this._lista;
    let corpo;
    if (!l) corpo = html`<div class="la-esqueleto" style="height:240px"></div>`;
    else if (this._erro) corpo = html`<div class="la-cartao la-vazio" role="alert"><m3e-icon name="cloud_off"></m3e-icon><span>${t('notif.erro_carregar')}</span>
        <button type="button" class="la-btn" @click=${() => this._carregar()}>${t('geral.tentar_de_novo')}</button></div>`;
    else if (!l.length) corpo = html`<div class="la-cartao la-vazio"><m3e-icon name="notifications"></m3e-icon><span>${rico(t('notif.nenhum_aviso'))}</span></div>`;
    else {
      const dias = []; l.forEach(n => { const d = this._dia(n.enviado_em), u = dias[dias.length - 1]; if (u && u.d === d) u.l.push(n); else dias.push({ d, l: [n] }); });
      corpo = html`<div class="la-cartao av-lista">${dias.map(x => html`<div class="av-dia">${x.d}</div><div class="av-grupo em-colunas em-linhas" style=${colunas(x.l.length, 2)}>${x.l.map(n => this._linha(n))}</div>`)}</div>`;
    }
    return html`<div class="av">
      <header class="la-cab">${iconeCab('notifications')}<div><h1>${t('nav.avisos')}</h1><p>${t('v7.av.sub')}</p></div>
        ${l && l.length ? html`<div class="la-cab-acoes"><button type="button" class="la-btn perigo" @click=${() => this._limpar()}><m3e-icon name="delete"></m3e-icon>${t('notif.limpar_tudo')}</button></div>` : ''}</header>
      ${corpo}
      ${this._mensagem()}
    </div>`;
  }
}
customElements.define('la-avisos', LaAvisos);
