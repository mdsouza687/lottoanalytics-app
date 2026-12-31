import { resumoDinheiro } from '../componentes/resumo-dinheiro.js';
import { LitElement, html } from 'lit';
import { live } from 'lit/directives/live.js';
import { t, idiomaAtual } from '../lib/i18n.js';
import { sb } from '../lib/supabase.js';
import { ir } from '../lib/rotas.js';
import { aviso, confirmar, alertar } from '../lib/avisos.js';
import { puro } from '../lib/texto.js';
import { mascaraCpf, mascaraPix, cpfValido, emailValido } from '../lib/formularios.js';
import { enviarComprovanteOrganizador } from '../lib/pagamento.js';
import { botaoPorqueCpf, explicarCpf } from '../lib/cpf.js';
import { meusBoloesOrganizador } from './organizador.js';
import { parseMoedaBRL, valorCampo as reais } from './criar-bolao.js';
import { carregarListas, convidarParticipante } from './adicionar-participante.js';
import { avisoSemApp } from '../lib/sem-app.js';
import { semAssinar, faixasAssinatura } from '../lib/falta-assinar.js';
import '../componentes/enviar-em-nome.js';
import { regras } from '../lib/jogos.js';
import { fracaoCotas } from '../lib/premio-jogo.js';
import { iconeCab } from '../lib/cabecalho.js';
import { colunas } from '../lib/colunas.js';

// Participantes e Financeiro (renderParticipantesBolaoOrganizador do app ativo, com _pg*, _orgEnviarComprovantePix e os
// botões de listas _plImportar / _plSalvarLista / _plCarregarLista): adicionar participante; importar planilha, salvar como
// lista, carregar lista e Minhas listas; comprovantes de PIX (ver, marcar pago, excluir); e, por participante, cotas, valor
// da cota, pagamento, situação, e-mail, WhatsApp, CPF, endereço, PIX, comprovante em nome dele e remover.
// CPF obrigatório (09/12): o campo não aceita CPF inválido, e a planilha só importa quem tem CPF válido.
const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();

// Leitura de planilha (cópia de _lstAcharCabecalho / _lstParseLinhas / _lstLerArquivo), agora também com a coluna CPF.
function acharCabecalho(linhas) {
  for (let i = 0; i < Math.min(linhas.length, 20); i++) {
    const arr = Array.isArray(linhas[i]) ? linhas[i] : String(linhas[i]).split(/[;,\t]/);
    let iNome = -1, iEmail = -1, iZap = -1, iCotas = -1, iCpf = -1;
    arr.forEach((c, k) => {
      const s = String(c == null ? '' : c).trim().toLowerCase();
      if (iNome < 0 && /^(nome|name|nombre)/.test(s)) iNome = k;
      else if (iEmail < 0 && /^(e-?mail|correo|mail)/.test(s)) iEmail = k;
      else if (iZap < 0 && /(whats|celular|telefone|tel[eé]fono|fone|phone|cell|m[oó]vil)/.test(s)) iZap = k;
      else if (iCotas < 0 && /^(cotas?|shares?|cuotas?|quot[ae])$/.test(s)) iCotas = k;
      else if (iCpf < 0 && /^(cpf|documento|doc)$/.test(s)) iCpf = k;
    });
    if (iNome >= 0 && iEmail >= 0) return { linha: i, nome: iNome, email: iEmail, whatsapp: iZap >= 0 ? iZap : iEmail + 1, cotas: iCotas, cpf: iCpf };
  }
  return null;
}
function lerLinhas(linhas) {
  const cab = acharCabecalho(linhas), out = [];
  const cel = (arr, i) => String(arr[i] == null ? '' : arr[i]).trim();
  linhas.forEach((cells, idx) => {
    if (cab && idx <= cab.linha) return;
    const arr = Array.isArray(cells) ? cells : String(cells).split(/[;,\t]/);
    const nome = cel(arr, cab ? cab.nome : 0);
    if (!nome || /^(nome|name|nombre|participante|participant|partecipante|valor|total|participantes|pgto|pagto|cota|cuota|share|quot|situa)/i.test(nome)) return;
    const it = { nome, email: cel(arr, cab ? cab.email : 1), whatsapp: cel(arr, cab ? cab.whatsapp : 2), cotas: 1, cpf: cab && cab.cpf >= 0 ? cel(arr, cab.cpf).replace(/\D/g, '') : '' };
    if (cab && cab.cotas >= 0) { const q = parseInt(arr[cab.cotas], 10); if (q >= 1) it.cotas = q; }
    out.push(it);
  });
  return out;
}
const carregarScript = src => new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => rej(new Error('script')); document.head.appendChild(s); });
async function lerArquivo(file) {
  const nome = String(file.name || '').toLowerCase();
  if (/\.(csv|txt)$/.test(nome)) return (await file.text()).split(/\r?\n/).filter(l => l.trim());
  if (typeof window.XLSX === 'undefined') await carregarScript('https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js');
  const wb = window.XLSX.read(await file.arrayBuffer(), { type: 'array' });
  return window.XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, defval: '' });
}
const zapOk = w => { const d = String(w || '').replace(/\D/g, ''); return d.length >= 10; };

// Sem documento = sem CPF válido e (para quem não é brasileiro) sem documento do país no cadastro
const semDoc = p => !(cpfValido(p.cpf) || p.tem_doc);
const rotuloSemDoc = p => t(p.pais_doc && p.pais_doc !== 'BR' ? 'v7.org.sem_doc' : 'v7.org.sem_cpf');

class LaParticipantesBolao extends LitElement {
  static properties = { bolaoId: { type: String, attribute: 'bolao-id' }, _v: { state: true }, _pronto: { state: true }, _erro: { state: true }, _modal: { state: true } };
  createRenderRoot() { return this; }
  _att() { this._v = (this._v || 0) + 1; }
  connectedCallback() { super.connectedCallback(); this._carregar(); }

  async _carregar() {
    try {
      const meus = await meusBoloesOrganizador();
      if (!meus.some(b => b.id === this.bolaoId)) { this._erro = t('organizador.bolao_nao_e_seu'); this._pronto = true; return; }
      const [b, p, c] = await Promise.all([
        sb.from('boloes').select('nome,ativado_em,tipo_organizacao,admin_cotas,valor_fixo_organizacao').eq('id', this.bolaoId).maybeSingle(),
        sb.from('bolao_participantes').select('*').eq('bolao_id', this.bolaoId).is('deleted_at', null).order('created_at', { ascending: true }),
        sb.from('bolao_comprovantes_pix').select('id,foto_url,created_at,bolao_participante_id,enviado_pelo_organizador').eq('bolao_id', this.bolaoId).order('created_at', { ascending: false })
      ]);
      if (b.error || p.error) { this._erro = t('boloes.nao_carregou_dados'); this._pronto = true; return; }
      this.nome = (b.data && b.data.nome) || '';
      this.ativado = !!(b.data && b.data.ativado_em);
      this.parts = p.data || [];
      // Documento do país de quem não é brasileiro (16/12/2026): o selo "Sem CPF" vira "Sem documento" e some quando a pessoa já informou o documento dela
      let docs = []; try { docs = (await sb.rpc('rpc_bolao_participantes_documento', { p_bolao_id: this.bolaoId })).data || []; } catch (e) { /* segue sem o dado */ }
      const porId = new Map((docs || []).map(d => [d.bolao_participante_id, d]));
      this.parts.forEach(x => { const d = porId.get(x.id); x.pais_doc = d ? d.pais : 'BR'; x.tem_doc = d ? d.tem_documento === true : cpfValido(x.cpf); });
      this.comps = c.data || [];
      this.bolao = b.data || {};
      await this._financeiro();
      this._erro = ''; this._pronto = true; this._att();
    } catch (e) { this._erro = e.message; this._pronto = true; }
  }

  // Colunas financeiras da tabela do Desktop (renderParticipantesBoloes): contribuição, meu saldo, taxa admin e % por
  // cota. Mesmas fórmulas do servidor (rpc_participante_status_pagamento), para bater com o que cada participante vê:
  // custo = jogos ativos com bilhete; cotas pagas = ativos pagos (+ cotas do administrador no modo cotas);
  // meu saldo = contribuição (se pago) − custo por cota × cotas. Taxa admin = rateio do Desktop entre os ativos.
  async _financeiro() {
    try {
      const L = await regras();
      const { data: js } = await sb.from('jogos').select('loteria,numeros,extras').eq('bolao_id', this.bolaoId).eq('status', 'ativo');
      const custo = (js || []).filter(j => !(j.extras && String(j.extras.aguarda_bilhete) === 'true'))
        .reduce((a, j) => { const fc = fracaoCotas(j); return a + L._calcCustoJogoPWA(j.loteria, L.LOTERIA_CFG_PWA[j.loteria] && L.LOTERIA_CFG_PWA[j.loteria].superSete ? 7 : (j.numeros || []).length) * (fc ? fc.minhas / fc.total : 1); }, 0);
      const b = this.bolao, tipo = b.tipo_organizacao || 'cotas', cotasAdmin = tipo === 'cotas' ? (b.admin_cotas == null ? 1 : Number(b.admin_cotas)) : 0;
      const ativos = this.parts.filter(p => (p.status || 'ativo') !== 'inativo' && !p.is_admin);
      const cotasPagas = this.parts.filter(p => (p.status || 'ativo') === 'ativo' && p.status_pag === 'pago').reduce((a, p) => a + Number(p.cotas || 0), 0) + cotasAdmin;
      const porCota = cotasPagas > 0 ? custo / cotasPagas : 0;
      const rateio = tipo === 'fixo' ? (Number(b.valor_fixo_organizacao || 0) > 0 && ativos.length ? Number(b.valor_fixo_organizacao) / ativos.length : 0)
        : (cotasAdmin > 0 && ativos.length ? cotasAdmin * porCota / ativos.length : 0);
      this.fin = { porCota, cotasPagas, rateio, custo: Math.round(porCota * cotasPagas * 100) / 100 };
    } catch (e) { this.fin = null; }
  }

  _saldoDe(p) {
    const F = this.fin; if (!F) return 0;
    const contrib = p.status_pag === 'pago' ? Number(p.valor_cota || 0) : 0;
    return Math.round((contrib - F.porCota * Number(p.cotas || 0)) * 100) / 100;
  }

  _finLinha(p) {
    const F = this.fin; if (!F) return '';
    const pago = p.status_pag === 'pago', ativoPago = pago && (p.status || 'ativo') !== 'inativo';
    const contrib = pago ? Number(p.valor_cota || 0) : 0;
    const saldo = Math.round((contrib - F.porCota * Number(p.cotas || 0)) * 100) / 100;
    const pct = ativoPago && F.cotasPagas > 0 ? 100 / F.cotasPagas : 0;
    const taxa = ativoPago ? F.rateio : 0;
    const m = v => 'R$ ' + Math.abs(v).toLocaleString(idiomaAtual(), { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const conv = p.convite_status === 'aceito' ? ['phone_iphone', 'ok', t('v7.fx.title_ja_instalou')] : null;
    return html`<dl class="part-fin">
      <div><dt>${t('v7.fx.th_contribuicao')}</dt><dd>${m(contrib)}</dd></div>
      <div title=${t('v7.fx.title_meu_saldo')}><dt>${t('boloes.th_meu_saldo')}</dt><dd class=${saldo < 0 ? 'neg' : 'pos'}>${saldo < 0 ? '−' : ''}${m(saldo)}</dd></div>
      <div><dt>${t('v7.fx.th_taxa_admin')}</dt><dd class=${taxa > 0 ? 'pos' : ''}>${taxa > 0 ? '+ ' : ''}${m(taxa)}</dd></div>
      <div><dt>${t('v7.fx.th_pct_cota')}</dt><dd>${pct.toLocaleString(idiomaAtual(), { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%</dd></div>
      ${conv ? html`<div title=${conv[2]}><dt>App</dt><dd><m3e-icon name=${conv[0]} class=${conv[1]}></m3e-icon></dd></div>` : ''}
    </dl>`;
  }

  // ── edição de cada participante (cópias de _pgAlterarCotas / _pgAlterarValorCota / _pgAlterarCampo / _pgRemoverParticipante) ──
  async _cotas(p, v) {
    const n = parseInt(v, 10);
    if (!n || n < 1) { aviso(t('organizador.cotas_invalidas')); return this._carregar(); }
    const { error } = await sb.rpc('rpc_organizador_definir_cotas', { p_bolao_participante_id: p.id, p_cotas: n });
    aviso(error ? t('organizador.erro_salvar_participante', { msg: error.message }) : t('geral.salvar'));
    this._carregar();
  }
  async _valorCota(p, v) {
    const n = parseMoedaBRL(v);
    if (n == null || isNaN(n) || n < 0) { aviso(t('boloes.informe_valor_valido')); return this._carregar(); }
    const { error } = await sb.from('bolao_participantes').update({ valor_cota: n }).eq('id', p.id);
    if (error) aviso(t('organizador.erro_salvar_participante', { msg: error.message }));
    this._carregar();
  }
  async _campo(p, campo, valor) {
    let v = (valor || '').trim() || null;
    if (campo === 'cpf') {
      if (!cpfValido(v)) { aviso(t('v7.doc.cpf_participante_obrigatorio')); if (!v) explicarCpf(); return this._carregar(); }
      v = mascaraCpf(v);
    }
    if (campo === 'email' && v && !emailValido(v)) { aviso(t('auth.email_formato_invalido')); return this._carregar(); }
    if ((p[campo] || null) === v) return;
    const { error } = await sb.from('bolao_participantes').update({ [campo]: v }).eq('id', p.id);
    if (error) { aviso(t('organizador.erro_salvar_participante', { msg: error.message })); return this._carregar(); }
    p[campo] = v;
    if (campo === 'status_pag' || campo === 'status') this._carregar();
  }
  async _remover(p) {
    if (!(await confirmar(t('organizador.confirma_remover_participante'), t('organizador.remover_participante'), true))) return;
    const { error } = await sb.rpc('rpc_remover_participante_bolao', { p_participante_id: p.id });
    aviso(error ? t('organizador.erro_salvar_participante', { msg: error.message }) : puro(t('organizador.participante_removido')));
    this._carregar();
  }
  async _convidar(p) {
    try { await convidarParticipante(p); await this._carregar(); }
    catch (e) { aviso(t('boloes.erro_gerar_convite')); console.warn('[convite]', e.message); }
  }
  async _enviarComprovante(p, file) {
    if (!file) return;
    try { await enviarComprovanteOrganizador(p.id, p.participante_user_id, this.bolaoId, file, p.nome); }
    catch (e) { aviso(t('boloes.erro_enviar_comprovante', { msg: e.message })); }
    this._carregar();
  }

  // ── comprovantes (cópias de _pgMarcarComprovantePago / _pgExcluirComprovante) ──
  async _marcarPago(bpId) {
    const { error } = await sb.from('bolao_participantes').update({ status_pag: 'pago' }).eq('id', bpId);
    aviso(error ? t('organizador.erro_salvar_participante', { msg: error.message }) : puro(t('boloes.check_pago')));
    this._carregar();
  }
  async _excluirComprovante(c) {
    if (!(await confirmar(t('organizador.confirma_excluir_comprovante'), t('organizador.excluir_comprovante'), true))) return;
    const { error } = await sb.from('bolao_comprovantes_pix').delete().eq('id', c.id);
    aviso(error ? t('organizador.erro_salvar_participante', { msg: error.message }) : puro(t('organizador.comprovante_excluido')));
    this._carregar();
  }

  // ── listas (cópias de _plSalvarLista / _plConfirmaSalvar, _plImportar / _plImportarArquivo / _plConfirmaImportar) ──
  async _salvarLista() {
    const ativos = this.parts.filter(p => p.status !== 'inativo');
    if (!ativos.length) { await alertar(t('listas.salvar_sem_participantes')); return; }
    let d; try { d = await carregarListas(); } catch (e) { await alertar(t('listas.erro', { msg: e.message })); return; }
    this._modal = { tipo: 'salvar', n: ativos.length, listas: d.listas, nome: '', modo: 'substituir', erro: '' };
  }
  async _confirmarSalvar() {
    const m = this._modal, nome = m.nome.trim();
    if (!nome) { m.erro = t('listas.nome_obrigatorio'); this._att(); return; }
    const existe = m.listas.some(l => norm(l.nome) === norm(nome));
    const itens = this.parts.filter(p => p.status !== 'inativo').map(p => ({ nome: p.nome, email: p.email, whatsapp: p.whatsapp, cpf: p.cpf, participante_user_id: p.participante_user_id, cotas: p.cotas || 1 }));
    const r = await sb.rpc('rpc_lista_salvar', { p_lista_id: null, p_nome: nome, p_itens: itens, p_modo: existe ? m.modo : 'substituir', p_origem_bolao_id: this.bolaoId, p_origem_nome: this.nome || null });
    if (r.error) { m.erro = t('listas.erro', { msg: r.error.message }); this._att(); return; }
    this._modal = null; aviso(t('listas.salva_ok'));
  }
  async _importar(file) {
    if (!file) return;
    const m = this._modal; m.msg = t('listas.importar_lendo'); this._att();
    let itens;
    try { itens = lerLinhas(await lerArquivo(file)); } catch (e) { m.msg = ''; m.erro = t('listas.importar_erro_arquivo'); this._att(); return; }
    if (!itens.length) { m.msg = ''; m.erro = t('listas.importar_nada'); this._att(); return; }
    let d; try { d = await carregarListas(); } catch (e) { d = { avulsos: [] }; }
    const porNome = {}; (d.avulsos || []).forEach(a => { porNome[norm(a.nome)] = a; });
    // completa pelo cadastro geral o que faltar na planilha (e-mail, WhatsApp e agora CPF)
    itens.forEach(it => { const a = porNome[norm(it.nome)]; if (!a) return; if (!it.email && a.email) it.email = a.email; if (!it.whatsapp && a.whatsapp) it.whatsapp = a.whatsapp; if (!it.cpf && a.cpf) it.cpf = String(a.cpf).replace(/\D/g, ''); });
    itens.forEach(it => { const w = String(it.whatsapp || '').trim(); if (w && w.charAt(0) !== '+' && w.replace(/\D/g, '').length) it.whatsapp = w.replace(/\D/g, ''); if (it.cpf) it.cpf = mascaraCpf(it.cpf); });
    // CPF pode faltar (a pessoa informa no app para participar); se veio na planilha, precisa ser válido
    const ok = it => emailValido(it.email) && zapOk(it.whatsapp) && (!String(it.cpf || '').replace(/\D/g, '') || cpfValido(it.cpf));
    Object.assign(m, { msg: '', erro: '', validos: itens.filter(ok), rejeitados: itens.filter(it => !ok(it)), lista: '' });
    this._att();
  }
  async _confirmarImportar() {
    const m = this._modal;
    const r = await sb.rpc('rpc_bolao_adicionar_participantes', { p_bolao_id: this.bolaoId, p_itens: m.validos });
    if (r.error) { m.erro = t('listas.erro', { msg: r.error.message }); this._att(); return; }
    if (m.lista.trim()) {
      const rl = await sb.rpc('rpc_lista_salvar', { p_lista_id: null, p_nome: m.lista.trim(), p_itens: m.validos, p_modo: 'adicionar' });
      if (rl.error) aviso(t('listas.erro', { msg: rl.error.message }));
    }
    this._modal = null; aviso(t('listas.carregar_ok', { n: (r.data && r.data.adicionados) || 0 }));
    this._carregar();
  }

  // Carregar lista salva no bolão (cópia de _plCarregarLista / _plEscolheLista / _plConfirmaCarregar); quem não tem CPF
  // válido no cadastro entra com aviso e só participa depois de informar o CPF no app.
  async _abrirListas() {
    let d; try { d = await carregarListas(); } catch (e) { await alertar(t('listas.erro', { msg: e.message })); return; }
    if (!d.listas.length) { if (await confirmar(t('listas.nenhuma_carregar'), t('listas.btn_gerenciar'))) ir('/organizador/listas'); return; }
    this._modal = { tipo: 'carregar', listas: d.listas };
  }
  async _escolherLista(l) {
    this._modal = null;
    const nomes = {}, contas = {};
    this.parts.forEach(p => { nomes[norm(p.nome)] = 1; if (p.participante_user_id) contas[p.participante_user_id] = 1; });
    let novos = l.membros.filter(m => !nomes[norm(m.avulso.nome)] && !(m.avulso.participante_user_id && contas[m.avulso.participante_user_id]));
    if (!novos.length) { await alertar(t('listas.carregar_nada')); return; }
    // Sem CPF no cadastro: entra no bolão, mas só participa depois de informar o CPF no app (pedido do usuário, 10/12).
    const semCpf = novos.filter(m => !cpfValido(m.avulso.cpf));
    if (semCpf.length) await alertar(t('v7.doc.lista_sem_cpf_entram', { nomes: semCpf.map(m => m.avulso.nome).join(', ') }));
    const resumo = l.nome + '\n\n' + t('listas.carregar_resumo', { novos: novos.length, ja: l.membros.length - novos.length }) + '\n\n' + novos.map(m => m.avulso.nome + ' (' + m.cotas + ')').join('\n');
    if (!(await confirmar(resumo, t('listas.carregar_confirma', { n: novos.length })))) return;
    const r = await sb.rpc('rpc_bolao_adicionar_participantes', { p_bolao_id: this.bolaoId, p_itens: novos.map(m => ({ avulso_id: m.avulso.id, cotas: m.cotas })) });
    if (r.error) { await alertar(r.error.message); return; }
    aviso(t('listas.carregar_ok', { n: (r.data && r.data.adicionados) || 0 }));
    this._carregar();
  }

  _f(rotulo, conteudo, cls = '') { return html`<m3e-form-field variant="outlined" class=${cls}><label slot="label">${rotulo}</label>${conteudo}</m3e-form-field>`; }

  _cartao(p) {
    const pixTipos = { cpf: 'CPF', cnpj: 'CNPJ', telefone: t('geral.telefone'), email: t('geral.email'), aleatoria: t('geral.aleatoria') };
    const nCots = Number(p.cotas || 1), trava = !p.termos_aceitos_em && p.status_pag !== 'pago'; // pagamento só depois da assinatura
    return html`<div class="part-cartao pt-corpo">
      <div class="part-grade">
        ${this._f(t('boloes.th_cotas'), html`<input type="number" min="1" .value=${live(String(nCots))} ?disabled=${this.ativado} @change=${e => this._cotas(p, e.target.value)}>`, this.ativado ? 'somente-leitura' : '')}
        ${this._f(t('boloes.th_valor_barra_cota'), html`<input inputmode="decimal" .value=${live(reais(p.valor_cota))} @change=${e => this._valorCota(p, e.target.value)}>`)}
        ${this._f(t('boloes.th_pagamento'), html`<select @change=${e => this._campo(p, 'status_pag', e.target.value)}>
          <option value="pago" ?selected=${p.status_pag === 'pago'} ?disabled=${trava}>${puro(t('boloes.check_pago'))}</option>
          <option value="naopagou" ?selected=${p.status_pag !== 'pago'}>${t('geral.pendente')}</option></select>`)}
        ${this._f(t('organizador.status_participacao'), html`<select @change=${e => this._campo(p, 'status', e.target.value)}>
          ${['ativo', 'inativo'].map(v => html`<option value=${v} ?selected=${(p.status || 'ativo') === v}>${t('organizador.status_' + v)}</option>`)}</select>`)}
      </div>
      ${trava ? html`<p class="meta">${t('v7.as.pago_depois')}</p>` : ''}
      ${this._finLinha(p)}
      <details class="part-dados">
        <summary>${t('v7.org.dados_participante')}${semDoc(p) ? html` <span class="la-selo alerta">${rotuloSemDoc(p)}</span>` : ''}</summary>
        ${this._f('CPF', html`<input inputmode="numeric" required placeholder="000.000.000-00" .value=${live(p.cpf || '')} @input=${e => { e.target.value = mascaraCpf(e.target.value); }} @change=${e => this._campo(p, 'cpf', e.target.value)}>`)}
        ${botaoPorqueCpf()}
        ${this._f(t('geral.email'), html`<input type="email" .value=${live(p.email || '')} @change=${e => this._campo(p, 'email', e.target.value)}>`)}
        ${this._f(t('auth.whatsapp_ddd'), html`<input type="tel" inputmode="tel" .value=${live(p.whatsapp || p.telefone || '')} @change=${e => this._campo(p, 'whatsapp', e.target.value)}>`)}
        ${this._f(t('organizador.endereco'), html`<input .value=${live(p.endereco || '')} @change=${e => this._campo(p, 'endereco', e.target.value)}>`)}
        <div class="linha-pix empilha">
          ${this._f('PIX', html`<select @change=${e => this._campo(p, 'pix_tipo', e.target.value)}>
            ${Object.entries(pixTipos).map(([v, r]) => html`<option value=${v} ?selected=${(p.pix_tipo || 'cpf') === v}>${r}</option>`)}</select>`, 'pix-tipo')}
          ${this._f(t('perfil.chave_pix'), html`<input .value=${live(p.pix || '')} @input=${e => { e.target.value = mascaraPix(e.target.value, p.pix_tipo || 'cpf'); }} @change=${e => this._campo(p, 'pix', e.target.value)}>`)}
        </div>
      </details>
      <div class="botoes-linha">
        ${!p.participante_user_id && (p.status || 'ativo') !== 'inativo' ? html`<button type="button" class="la-btn" @click=${() => this._convidar(p)}><m3e-icon name="mail"></m3e-icon>${t('v7.org.convidar')}</button>` : ''}
        ${p.participante_user_id && p.termos_aceitos_em ? html`<label class="botao-arquivo"><m3e-icon name="attach_file"></m3e-icon>${t('organizador.enviar_comprovante_em_nome')}
          <input type="file" accept="image/*,application/pdf" hidden @change=${e => this._enviarComprovante(p, e.target.files[0])}></label>` : ''}
        <button type="button" class="la-btn texto perigo" @click=${() => this._remover(p)}><m3e-icon name="delete"></m3e-icon>${t('organizador.remover_participante')}</button>
      </div>
    </div>`;
  }

  _modalHtml() {
    const m = this._modal; if (!m) return '';
    const fechar = () => { this._modal = null; };
    if (m.tipo === 'carregar') return html`<m3e-dialog open @closed=${fechar}><span slot="header">${t('listas.carregar_titulo')}</span>
      <m3e-action-list>${m.listas.map(l => html`<m3e-list-action @click=${() => this._escolherLista(l)}>
        <m3e-icon slot="leading" name="folder"></m3e-icon><span class="nm">${l.nome}</span>
        <span slot="supporting-text" class="sub">${t(l.membros.length === 1 ? 'listas.uma_pessoa' : 'listas.n_pessoas', { n: l.membros.length })}</span></m3e-list-action>`)}</m3e-action-list>
      <button type="button" class="la-btn texto" slot="actions" @click=${fechar}>${t('geral.cancelar')}</button></m3e-dialog>`;
    if (m.tipo === 'salvar') {
      const existe = m.nome.trim() && m.listas.some(l => norm(l.nome) === norm(m.nome));
      return html`<m3e-dialog open @closed=${fechar}><span slot="header">${t('listas.salvar_titulo')}</span>
        <div class="modal-corpo"><p>${t('listas.salvar_desc', { n: m.n })}</p>
          ${this._f(t('listas.nome'), html`<input maxlength="80" list="pl-nomes" placeholder=${t('listas.nome_ph')} .value=${live(m.nome)} @input=${e => { m.nome = e.target.value; this._att(); }}>`)}
          <datalist id="pl-nomes">${m.listas.map(l => html`<option value=${l.nome}></option>`)}</datalist>
          ${existe ? html`<p class="meta">${t('listas.salvar_existe')}</p>
            <label class="radio-linha"><input type="radio" name="pl-modo" .checked=${m.modo === 'substituir'} @change=${() => { m.modo = 'substituir'; }}> ${t('listas.salvar_substituir')}</label>
            <label class="radio-linha"><input type="radio" name="pl-modo" .checked=${m.modo === 'adicionar'} @change=${() => { m.modo = 'adicionar'; }}> ${t('listas.salvar_acrescentar')}</label>` : ''}
          ${m.erro ? html`<div class="erro" role="alert"><span>${m.erro}</span></div>` : ''}</div>
        <div slot="actions" class="botoes-linha"><button type="button" class="la-btn texto" @click=${fechar}>${t('geral.cancelar')}</button>
          <button type="button" class="la-btn ouro" @click=${() => this._confirmarSalvar()}>${t('listas.salvar')}</button></div>
      </m3e-dialog>`;
    }
    return html`<m3e-dialog open @closed=${fechar}><span slot="header">${t('listas.importar_titulo')}</span>
      <div class="modal-corpo">
        ${!m.validos ? html`<p>${t('listas.importar_desc')}</p>
          <label class="botao-arquivo"><m3e-icon name="upload_file"></m3e-icon>${t('listas.importar_escolher')}
            <input type="file" accept=".xlsx,.xls,.csv,.txt" hidden @change=${e => this._importar(e.target.files[0])}></label>
          ${m.msg ? html`<p class="meta">${m.msg}</p>` : ''}` : html`
          <p>${t('listas.importar_resumo', { n: m.validos.length, sem: m.rejeitados.length })}</p>
          ${m.rejeitados.length ? html`<p class="meta">${t('listas.importar_rejeitados')} ${m.rejeitados.slice(0, 12).map(r => r.nome).join(', ')}${m.rejeitados.length > 12 ? '…' : ''}</p>` : ''}
          ${m.validos.length ? this._f(t('listas.importar_tambem'), html`<input maxlength="80" placeholder=${t('listas.nome_ph')} .value=${live(m.lista)} @input=${e => { m.lista = e.target.value; }}>`) : ''}`}
        ${m.erro ? html`<div class="erro" role="alert"><span>${m.erro}</span></div>` : ''}</div>
      <div slot="actions" class="botoes-linha"><button type="button" class="la-btn texto" @click=${fechar}>${t('geral.cancelar')}</button>
        ${m.validos && m.validos.length ? html`<button type="button" class="la-btn ouro" @click=${() => this._confirmarImportar()}>${t('listas.importar_confirma', { n: m.validos.length })}</button>` : ''}</div>
    </m3e-dialog>`;
  }

  _linhaPart(p) {
    const iniciais = (p.nome || '?').trim().split(/\s+/).map(x => x[0]).slice(0, 2).join('').toUpperCase();
    const pago = p.status_pag === 'pago', saldo = this._saldoDe(p);
    const m = v => 'R$ ' + Math.abs(v).toLocaleString(idiomaAtual(), { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    return html`<details class="pt-linha">
      <summary class="pt-sum">
        <span class="pt-nome"><span class="pt-av">${iniciais}</span><b>${p.nome}${p.is_admin ? html` <m3e-icon name="star" title=${t('boloes.administrador')}></m3e-icon>` : ''}</b>
          ${semDoc(p) ? html`<span class="la-selo alerta">${rotuloSemDoc(p)}</span>` : ''}${semAssinar(p) ? html`<span class="la-selo alerta">${t('v7.as.falta')}</span>` : ''}${(p.status || 'ativo') === 'inativo' ? html`<span class="la-selo">${t('organizador.status_inativo')}</span>` : ''}</span>
        <span class="pt-col pt-num"><small class="pt-rot">${t('boloes.th_cotas')}</small><b class="pt-val">${Number(p.cotas || 1)}</b></span>
        <span class="pt-col pt-num"><small class="pt-rot">${t('v7.pb.col_valor')}</small><b class="pt-val">${m(Number(p.valor_cota || 0))}</b></span>
        <span class="pt-col pt-pag"><span class="la-selo ${pago ? 'ok' : 'alerta'}">${pago ? puro(t('boloes.check_pago')).replace(/^✓\s*/, '') : t('geral.pendente')}</span></span>
        <span class="pt-col pt-num ${saldo < 0 ? 'neg' : ''}"><small class="pt-rot">${t('boloes.th_meu_saldo')}</small><b class="pt-val">${saldo < 0 ? '−' : ''}${m(saldo)}</b></span>
        <m3e-icon name="expand_more" class="adm-seta"></m3e-icon></summary>
      ${this._cartao(p)}
    </details>`;
  }

  render() {
    if (!this._pronto) return html`<div class="pb"><div class="la-esqueleto" style="height:90px"></div><div class="la-esqueleto" style="height:300px"></div></div>`;
    const cab = html`<header class="la-cab">${iconeCab('groups')}<div><h1>${puro(t('organizador.participantes_financeiro_titulo'))}</h1><p>${this.nome || ''}</p></div></header>`;
    if (this._erro) return html`<div class="pb">${cab}<div class="la-cartao la-vazio" role="alert"><m3e-icon name="cloud_off"></m3e-icon><span>${this._erro}</span></div></div>`;
    const nomes = {}; this.parts.forEach(p => { nomes[p.id] = p.nome; });
    const dh = iso => new Date(iso).toLocaleString(idiomaAtual(), { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
    const F = this.fin, m = v => 'R$ ' + Number(v || 0).toLocaleString(idiomaAtual(), { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const ativos = this.parts.filter(p => (p.status || 'ativo') !== 'inativo');
    const arrec = ativos.filter(p => p.status_pag === 'pago').reduce((a, p) => a + Number(p.valor_cota || 0), 0);
    const custo = F ? F.custo : 0, saldoGeral = Math.round((arrec - custo) * 100) / 100;
    const semCpf = this.parts.filter(semDoc);
    const filtro = this.aba || 'todos';
    const pagos = this.parts.filter(p => p.status_pag === 'pago'), pend = this.parts.filter(p => p.status_pag !== 'pago');
    const lista = filtro === 'pagos' ? pagos : filtro === 'pendentes' ? pend : this.parts;
    const aba = (id, txt, n) => html`<button type="button" role="tab" aria-selected=${filtro === id} class=${filtro === id ? 'on' : ''} @click=${() => { this.aba = id; this._att(); }}>${txt} (${n})</button>`;
    return html`
      <div class="pb form-bolao">
        ${cab}
        ${F ? resumoDinheiro({ arrec, custo, saldo: saldoGeral, fmt: m,
          extra: html`<div><dt><m3e-icon name="info" aria-hidden="true"></m3e-icon>${t(saldoGeral < 0 ? 'boloes.saldo_disponivel_maiusc' : 'geral.deficit')}</dt><dd>${m(0)}</dd></div>` }) : ''}
        ${semCpf.length ? html`<div class="faixa warn"><m3e-icon name="info"></m3e-icon><span>${t('v7.org.sem_cpf_aviso', { n: semCpf.length, nomes: semCpf.slice(0, 3).map(p => p.nome).join(', ') })}</span></div>` : ''}
        ${avisoSemApp(this.parts)}
        ${faixasAssinatura(this.parts, this.ativado, () => this._carregar())}

        <div class="botoes-linha pb-acoes">
          <button type="button" class="la-btn ouro" @click=${() => ir('/bolao/' + this.bolaoId + '/adicionar-participante')}><m3e-icon name="person_add"></m3e-icon>${t('organizador.adicionar_participante_titulo')}</button>
          ${!this.ativado ? html`<button type="button" class="la-btn" @click=${() => { this._modal = { tipo: 'importar' }; }}><m3e-icon name="upload_file"></m3e-icon>${t('listas.btn_importar')}</button>` : ''}
          <button type="button" class="la-btn" @click=${() => this._salvarLista()}><m3e-icon name="save"></m3e-icon>${t('listas.btn_salvar')}</button>
          ${!this.ativado ? html`<button type="button" class="la-btn" @click=${() => this._abrirListas()}><m3e-icon name="folder_open"></m3e-icon>${t('listas.btn_carregar')}</button>` : ''}
          <button type="button" class="la-btn" @click=${() => ir('/organizador/listas')}><m3e-icon name="folder"></m3e-icon>${t('listas.btn_gerenciar')}</button>
        </div>

        ${this.comps.length || this.parts.some(p => p.participante_user_id) ? html`<section class="la-cartao">
          <div class="la-secao-cab"><h2>${t('boloes.comprovantes_pix')}</h2></div>
          <la-enviar-em-nome bolao-id=${this.bolaoId} .pessoas=${this.parts} ?ativado=${this.ativado} @enviado=${() => this._carregar()}></la-enviar-em-nome>
          <ul class="ij-lista comp-lista em-colunas em-linhas" style=${colunas(this.comps.length, 3)}>${this.comps.map(c => html`<li>
            ${/\.pdf(\?|$)/i.test(c.foto_url) ? html`<button type="button" class="comp-mini pdf" @click=${() => window.open(c.foto_url, '_blank', 'noopener')}><m3e-icon name="description"></m3e-icon></button>`
              : html`<img class="comp-mini" src=${c.foto_url} alt="" @click=${() => window.open(c.foto_url, '_blank', 'noopener')}>`}
            <span><b>${nomes[c.bolao_participante_id] || '—'}</b><small class="la-linha-sub">${dh(c.created_at)}${c.enviado_pelo_organizador ? ' · ' + t('organizador.enviado_pelo_organizador') : ''}</small></span>
            <button type="button" class="la-btn" @click=${() => this._marcarPago(c.bolao_participante_id)}><m3e-icon name="check"></m3e-icon>${puro(t('boloes.pago_maiusc'))}</button>
            <m3e-icon-button aria-label=${t('organizador.excluir_comprovante')} @click=${() => this._excluirComprovante(c)}><m3e-icon name="delete"></m3e-icon></m3e-icon-button>
          </li>`)}</ul></section>` : ''}

        ${!this.parts.length ? html`<section class="la-cartao la-vazio"><span>${t('organizador.nenhum_participante_vinculado')}</span></section>` : html`
        <section class="la-cartao">
          <div class="la-secao-cab"><h2>${t('boloes.participantes')} (${this.parts.length})</h2></div>
          <div class="la-abas" role="tablist">${aba('todos', t('v7.ad.tab_todos'), this.parts.length)}${aba('pagos', t('v7.pb.tab_pagos'), pagos.length)}${aba('pendentes', t('v7.pb.tab_pendentes'), pend.length)}</div>
          <div class="pt-cabtab" aria-hidden="true"><span>${t('v7.pb.col_participante')}</span><span>${t('boloes.th_cotas')}</span><span>${t('v7.pb.col_valor')}</span><span>${t('boloes.th_pagamento')}</span><span>${t('boloes.th_meu_saldo')}</span><span></span></div>
          ${lista.map(p => this._linhaPart(p))}
        </section>`}
        ${this._modalHtml()}
      </div>`;
  }
}
customElements.define('la-participantes-bolao', LaParticipantesBolao);
