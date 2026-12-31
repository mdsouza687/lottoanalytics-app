import { LitElement, html } from 'lit';
import { live } from 'lit/directives/live.js';
import { t, idiomaAtual } from '../lib/i18n.js';
import { dataTela, dataAparelho } from '../lib/datas.js';
import { sb } from '../lib/supabase.js';
import { ir } from '../lib/rotas.js';
import { aviso, confirmar } from '../lib/avisos.js';
import { ICONE_BOLAO, iconeBolao } from '../lib/loterias.js';
import { mascaraCpf, mascaraCnpj, mascaraPix, mascaraTelefone, cpfValido, cnpjValido } from '../lib/formularios.js';
import { puro } from '../lib/texto.js';
import { botaoPorqueCpf, explicarCpf } from '../lib/cpf.js';
import { nomesCurtos } from '../lib/sem-app.js';
import { esquecerBoloesOrganizador, meusBoloesOrganizador } from './organizador.js';
import { base } from './agenda.js';
import { nomeLoteria } from '../lib/loterias.js';
import { moeda, decimal } from '../lib/i18n.js';
import { SORTEIOS_ESPECIAIS, LOTERIA_DO_SORTEIO, CONCURSOS_ESPECIAIS_DATA, CONCURSOS_ESPECIAIS_PREMIO, proximoEspecialConhecido } from '../lib/especiais.js';
import { iconeCab } from '../lib/cabecalho.js';

// Criar bolão (renderCriarBolaoOrganizador + _cbTrocarTipoOrg + _cbCriarBolao do app ativo): nome, ícone, modalidade,
// período do bolão — data de início e de fim, como no Desktop —, prazo de pagamento (data e hora, 21:00 por padrão), dados do administrador (nome, WhatsApp, PIX com tipo, CPF
// opcional), valor da cota e cobrança da organização (nenhuma, cotas, % do prêmio ou valor fixo). Grava em `boloes`
// com os mesmos valores padrão do ativo e segue para adicionar participantes.

// Nomes dos ícones como no app ativo (LA_ICONES_BOLAO_NOME).
const NOME_ICONE = { estrela: 'Estrela', trofeu: 'Troféu', trevo: 'Trevo (sorte)', casa: 'Casa', bandeira: 'Bandeira', presente: 'Presente', alvo: 'Alvo',
  coracao: 'Coração', coroa: 'Coroa', diamante: 'Diamante', foguete: 'Foguete', maleta: 'Maleta', grupo: 'Grupo', escudo: 'Escudo', raio: 'Raio', ancora: 'Âncora' };

/** Cópia de _parseMoedaBRL. */
// Período do bolão, como no Desktop (_calcSemanaAtual / _calcSemanaDeData / _sincronizarPeriodoBolao):
// início = segunda-feira da semana atual (domingo depois do meio-dia já conta a semana seguinte);
// fim = início + 6 dias (Único e Semanal) ou o domingo da 4ª semana fixa (Mensal). Datas gravadas em dd/mm/aaaa.
const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const br = d => String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0') + '/' + d.getFullYear();
const deIso = s => { const [a, m, d] = String(s).split('-').map(Number); return new Date(a, m - 1, d); };
export function inicioSemanaAtual() {
  let agora = new Date();
  if (agora.getDay() === 0 && agora.getHours() >= 12) agora = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate() + 1);
  const d = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate());
  return iso(new Date(d.getFullYear(), d.getMonth(), d.getDate() - (d.getDay() + 6) % 7));
}
export function fimPeriodo(inicioIso, modalidade) {
  if (!inicioIso) return null;
  const b = deIso(inicioIso);
  return new Date(b.getFullYear(), b.getMonth(), b.getDate() + (modalidade === 'mensal' ? 27 : 6));
}

// "Título do aviso (deixe em branco pro padrão):" → "Título do aviso" (a explicação já aparece acima dos campos).
const semParenteses = s => String(s).replace(/\s*\(.*$/, '').replace(/:$/, '');

// Valor digitado → número: 100000 · 100000,00 · 100.000,00 · 100.000 · 100,000.00. Separador seguido de 3 algarismos é de milhar
// (antes, "100.000" era gravado como 100 reais); seguido de 1 ou 2, é de centavos.
export function parseMoedaBRL(s) {
  if (!s) return NaN;
  const v = String(s).trim().replace(/[^\d,.-]/g, '').replace(/[.,]+$/, '');
  if (/^-?[1-9]\d{0,2}([.,]\d{3})+$/.test(v)) return parseFloat(v.replace(/[.,]/g, ''));
  const i = Math.max(v.lastIndexOf('.'), v.lastIndexOf(','));
  return parseFloat(i < 0 ? v : v.slice(0, i).replace(/[.,]/g, '') + '.' + v.slice(i + 1));
}
const maiuscula = s => String(s).charAt(0).toUpperCase() + String(s).slice(1);
/** Número → texto do campo de valor, com o separador de milhar do idioma: 100.000,00. */
export const valorCampo = v => new Intl.NumberFormat(idiomaAtual(), { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(v || 0);
/** Ao sair do campo: mostra o valor como será gravado, para a pessoa conferir. O que não é valor fica como foi digitado. */
export const arrumarValor = s => { const n = parseMoedaBRL(s); return n >= 0 ? valorCampo(n) : s; };

class LaCriarBolao extends LitElement {
  static properties = { bolaoId: { type: String, attribute: 'bolao-id' }, _v: { state: true }, _erro: { state: true }, _enviando: { state: true }, _pronto: { state: true }, _erroAcao: { state: true } };
  createRenderRoot() { return this; }
  constructor() {
    super();
    this.f = { nome: '', icone: 'estrela', sorteio: 'normal', esp: null, fimEsp: '', modalidade: 'unico', inicio: inicioSemanaAtual(), data: '', hora: '21:00', admNome: '', admTel: '', pixTipo: 'cpf', pix: '', docTipo: 'cpf', cpf: '',
      preco: '', avisoTitulo: '', avisoCorpo: '', tipoOrg: 'nenhuma', adminCotas: '1', percentual: '10', valorFixo: '',
      palpitesAtivos: true, limitePalpites: '', limitePremio: '500', periodoMudou: false };
    this._pronto = true;
  }
  get editando() { return !!this.bolaoId; }
  _set(k, v) { this.f[k] = v; this._v = (this._v || 0) + 1; }

  // Dados do administrador já usados (cópia de _carregarAdminsParaAutocomplete / _preencherAdminDoUltimoBolao /
  // _admNomeAutocomplete do Desktop): o formulário já vem com os do último bolão, e escolher outro nome da lista completa
  // WhatsApp, documento e PIX que estiverem em branco.
  connectedCallback() {
    super.connectedCallback();
    if (this.editando) { this._pronto = false; this._carregarBolao(); }
    this._carregarAdmins();
  }

  // Editar bolão (renderEditarBolaoOrganizador do celular + campos do formulário do Desktop): o mesmo formulário do Criar,
  // preenchido com o bolão, e mais palpites (liga/desliga e limite por seção), o aviso de prêmio por cota do Desktop e as
  // ações Ativar / Encerrar / Excluir. O valor da cota trava depois da ativação. O período só é regravado se for mexido
  // (para não "reabrir" um bolão encerrado, que tem o fim = dia do encerramento).
  async _carregarBolao() {
    try {
      const meus = await meusBoloesOrganizador();
      if (!meus.some(b => b.id === this.bolaoId)) { this._erroCarga = t('organizador.bolao_nao_e_seu'); this._pronto = true; return; }
      const { data: b, error } = await sb.from('boloes').select('*').eq('id', this.bolaoId).maybeSingle();
      if (error || !b) { this._erroCarga = t('boloes.nao_carregou_dados'); this._pronto = true; return; }
      this.bolao = b;
      const dh = b.data_hora_encerramento ? new Date(b.data_hora_encerramento) : null;
      const p2 = n => String(n).padStart(2, '0');
      const mIni = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(b.semana_inicio || '');
      const especial = b.sorteio && b.sorteio !== 'normal';
      Object.assign(this.f, {
        nome: b.nome || '', icone: b.icone || 'estrela', sorteio: b.sorteio || 'normal', modalidade: b.modalidade || 'unico',
        esp: especial ? { loteria: b.loteria, concurso: b.concurso || '', data: b.data_sorteio || '', premio: b.premio || 0, especial: true } : null,
        inicio: mIni ? mIni[3] + '-' + mIni[2] + '-' + mIni[1] : inicioSemanaAtual(), fimEsp: especial ? (b.semana_fim || '') : '',
        data: dh ? dh.getFullYear() + '-' + p2(dh.getMonth() + 1) + '-' + p2(dh.getDate()) : '', hora: dh ? p2(dh.getHours()) + ':' + p2(dh.getMinutes()) : '21:00',
        admNome: b.admin_nome || '', admTel: b.admin_telefone || '', pixTipo: b.admin_pix_tipo || 'cpf', pix: b.admin_pix || '',
        docTipo: b.admin_cpf_tipo || 'cpf', cpf: b.admin_cpf || '', preco: valorCampo(b.preco_cota),
        avisoTitulo: b.push_encerramento_titulo || '', avisoCorpo: b.push_encerramento_corpo || '', tipoOrg: b.tipo_organizacao || 'nenhuma',
        adminCotas: String(b.admin_cotas || 1), percentual: String(b.admin_percentual_premio == null ? 10 : b.admin_percentual_premio),
        valorFixo: valorCampo(b.valor_fixo_organizacao), palpitesAtivos: b.palpites_ativos !== false,
        limitePalpites: b.limite_palpites_secao != null ? valorCampo(b.limite_palpites_secao) : '',
        limitePremio: String(b.push_limite_premio_cota == null ? 500 : Number(b.push_limite_premio_cota)), periodoMudou: false
      });
      this._pronto = true; this._set('nome', this.f.nome);
    } catch (e) { this._erroCarga = e.message; this._pronto = true; }
  }
  get ativado() { return !!(this.bolao && this.bolao.ativado_em); }
  get encerrado() {
    const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec((this.bolao && this.bolao.semana_fim) || ''); if (!m) return false;
    return new Date(+m[3], +m[2] - 1, +m[1], 13, 0, 0) <= new Date();
  }
  async _carregarAdmins() {
    try {
      const { data: u } = await sb.auth.getUser(); const uid = u && u.user && u.user.id; if (!uid) return;
      const { data } = await sb.from('boloes').select('admin_nome,admin_telefone,admin_pix,admin_pix_tipo,admin_cpf,admin_cpf_tipo')
        .eq('user_id', uid).is('deleted_at', null).not('admin_nome', 'is', null).order('created_at', { ascending: false });
      const porNome = {};
      (data || []).forEach(a => { const k = (a.admin_nome || '').trim().toLowerCase(); if (k && !porNome[k]) porNome[k] = a; });
      this.admins = Object.values(porNome);
      if (this.admins[0] && !this.editando) this._preencherAdmin(this.admins[0], true);
    } catch (e) { console.warn('[admins]', e.message); }
  }
  _preencherAdmin(a, comNome) {
    const f = this.f;
    if (comNome && !f.admNome) f.admNome = a.admin_nome;
    if (!f.admTel && a.admin_telefone) f.admTel = a.admin_telefone;
    if (!f.pix && a.admin_pix) { f.pix = a.admin_pix; f.pixTipo = a.admin_pix_tipo || 'cpf'; }
    if (!f.cpf && a.admin_cpf) { f.cpf = a.admin_cpf; f.docTipo = a.admin_cpf_tipo || 'cpf'; }
    this._set('admNome', f.admNome);
  }
  _nomeAdminMudou(v) {
    this._set('admNome', v);
    const a = (this.admins || []).find(x => x.admin_nome && x.admin_nome.trim().toLowerCase() === v.trim().toLowerCase());
    if (a) { const antes = JSON.stringify(this.f); this._preencherAdmin(a, false); if (JSON.stringify(this.f) !== antes) aviso(puro(t('boloes.avulso_reconhecido', { nome: a.admin_nome }))); }
  }

  // Tipo de sorteio (cópia de _setSorteioBolao / _atualizarConcursoPremio do Desktop): num sorteio especial o bolão passa a
  // ser da loteria dele, com o concurso da próxima edição especial conhecida (ou, sem ela, o próximo concurso comum), a data
  // e o prêmio daquela edição; o período vai de hoje até o dia do sorteio. Mexer no início ou recalcular volta ao período comum.
  async _escolherSorteio(v) {
    const f = this.f; f.periodoMudou = true; this._set('sorteio', v);
    if (v === 'normal') { f.esp = null; f.fimEsp = ''; this._set('inicio', inicioSemanaAtual()); return; } // volta à regra automática da semana
    const l = LOTERIA_DO_SORTEIO[v];
    let b = null; try { b = (await base())[l]; } catch (e) { /* sem resultados: fica sem concurso */ }
    if (this.f.sorteio !== v) return;
    const num = proximoEspecialConhecido(l, b && b.ultNum);
    const conhecida = num ? (CONCURSOS_ESPECIAIS_DATA[l] || {})[num] : null;
    const data = conhecida || (num ? '' : (b && b.proxData ? br(b.proxData) : ''));
    const premio = (num && (CONCURSOS_ESPECIAIS_PREMIO[l] || {})[num]) || (b && b.est) || 0;
    f.esp = { loteria: l, concurso: num ? String(num) : (b && b.proxNum ? String(b.proxNum) : ''), data, premio, especial: !!num };
    if (data) { f.inicio = iso(new Date()); f.fimEsp = data; }
    this._set('esp', f.esp);
  }
  _mudarInicio(v) { this.f.fimEsp = ''; this.f.periodoMudou = true; this._set('inicio', v); }

  async _criar() {
    const f = this.f; this._erro = '';
    const nome = f.nome.trim(), admNome = f.admNome.trim(), admTel = f.admTel.trim(), admPix = f.pix.trim();
    if (!nome || !admNome || !admTel || !admPix) { this._erro = t('organizador.preencha_nome_e_dados_admin'); return; }
    // CPF (ou CNPJ) do administrador obrigatório e válido: exigido para a isenção do ITCMD (pedido do usuário, 09/12).
    if (!(f.docTipo === 'cnpj' ? cnpjValido(f.cpf) : cpfValido(f.cpf))) { this._erro = t(f.docTipo === 'cnpj' ? 'v7.doc.cnpj_admin_obrigatorio' : 'v7.doc.cpf_admin_obrigatorio'); if (!f.cpf.replace(/\D/g, '')) explicarCpf(); return; }
    const linha = {
      nome, modalidade: f.modalidade, data_hora_encerramento: f.data && f.hora ? new Date(f.data + 'T' + f.hora + ':00').toISOString() : null,
      admin_nome: admNome, admin_telefone: admTel, admin_pix: admPix, admin_pix_tipo: f.pixTipo || 'cpf',
      admin_cpf: f.cpf.trim(), admin_cpf_tipo: f.docTipo, tipo_organizacao: f.tipoOrg,
      admin_cotas: 1, valor_fixo_organizacao: 0, admin_percentual_premio: 10, icone: f.icone,
      push_encerramento_titulo: f.avisoTitulo.trim() || null, push_encerramento_corpo: f.avisoCorpo.trim() || null
    };
    if (!(this.editando && this.ativado)) linha.preco_cota = parseMoedaBRL(f.preco) || 0; // trava depois da ativação
    if (this.editando) {
      linha.palpites_ativos = !!f.palpitesAtivos;
      linha.limite_palpites_secao = f.limitePalpites.trim() !== '' ? (parseMoedaBRL(f.limitePalpites) || null) : null;
      linha.push_limite_premio_cota = parseFloat(String(f.limitePremio).replace(',', '.')) || 0;
      linha.updated_at = new Date().toISOString();
    }
    linha.sorteio = f.sorteio;
    if (f.sorteio !== 'normal' && f.esp) {
      linha.loteria = f.esp.loteria; linha.concurso = f.esp.concurso || null; linha.data_sorteio = f.esp.data || null; linha.premio = Number(f.esp.premio) || 0;
    }
    if (f.inicio && (!this.editando || f.periodoMudou)) {
      linha.semana_inicio = br(deIso(f.inicio));
      linha.semana_fim = f.fimEsp || br(fimPeriodo(f.inicio, f.modalidade));
      if (f.modalidade === 'mensal') linha.mes_referencia = f.inicio.slice(0, 7);
    }
    if (f.tipoOrg === 'cotas') linha.admin_cotas = parseInt(f.adminCotas, 10) || 1;
    else if (f.tipoOrg === 'percentual') linha.admin_percentual_premio = parseFloat(f.percentual) || 10;
    else if (f.tipoOrg === 'fixo') { linha.admin_cotas = 0; linha.valor_fixo_organizacao = parseMoedaBRL(f.valorFixo) || 0; }
    else linha.admin_cotas = 0;
    this._enviando = true;
    try {
      const { data: { user } } = await sb.auth.getUser();
      if (!user) { aviso(t('geral.sessao_expirada')); return; }
      if (this.editando) {
        const { error } = await sb.from('boloes').update(linha).eq('id', this.bolaoId);
        if (error) throw error;
        esquecerBoloesOrganizador();
        aviso(puro(t('organizador.bolao_salvo')));
        ir('/organizador/bolao/' + this.bolaoId);
        return;
      }
      linha.user_id = user.id;
      const { data, error } = await sb.from('boloes').insert(linha).select('id').single();
      if (error) throw error;
      esquecerBoloesOrganizador();
      aviso(t('organizador.bolao_criado'));
      ir('/bolao/' + data.id + '/adicionar-participante');
    } catch (e) { this._erro = t(this.editando ? 'organizador.erro_salvar_bolao' : 'organizador.erro_criar_bolao', { msg: e.message }); }
    finally { this._enviando = false; }
  }

  // Ações do Editar (cópias de _ebAtivarBolao / _ebEncerrarBolao / _ebExcluirBolao).
  async _ativar() {
    this._erroAcao = '';
    // Quem não assinou não consegue pagar: sai junto com quem não pagou, e os nomes aparecem antes de confirmar (29/12/2026)
    const { data: fora } = await sb.from('bolao_participantes').select('nome').eq('bolao_id', this.bolaoId).is('deleted_at', null).neq('status_pag', 'pago').order('nome');
    const saem = (fora || []).map(p => p.nome);
    if (!(await confirmar(t('organizador.confirma_ativar_bolao') + (saem.length ? ' ' + t('v7.as.ativar_saem', { nomes: nomesCurtos(saem, 5) }) : ''), t('organizador.ativar_bolao_titulo')))) return;
    try {
      const { error } = await sb.rpc('rpc_ativar_bolao', { p_bolao_id: this.bolaoId });
      if (error) throw error;
      aviso(puro(saem.length ? t('organizador.bolao_ativado_com_remocao', { n: saem.length }) : t('organizador.bolao_ativado_toast')));
      ir('/organizador/bolao/' + this.bolaoId);
    } catch (e) { this._erroAcao = t('organizador.erro_ativar_bolao', { msg: e.message }); }
  }
  async _encerrar() {
    this._erroAcao = '';
    if (!(await confirmar(t('organizador.confirma_encerrar_bolao'), t('organizador.encerrar_bolao_titulo'), true))) return;
    try {
      // semana_fim = hoje (o servidor trata semana_fim <= hoje como encerrado); se o início for depois de hoje, também vira hoje.
      const r = await sb.from('boloes').select('semana_inicio').eq('id', this.bolaoId).maybeSingle();
      if (r.error) throw r.error;
      const h = new Date(), hojeFmt = String(h.getDate()).padStart(2, '0') + '/' + String(h.getMonth() + 1).padStart(2, '0') + '/' + h.getFullYear();
      const patch = { semana_fim: hojeFmt, updated_at: new Date().toISOString() };
      const mi = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec((r.data && r.data.semana_inicio) || '');
      const ini = mi ? new Date(+mi[3], +mi[2] - 1, +mi[1]) : null, hoje0 = new Date(h.getFullYear(), h.getMonth(), h.getDate());
      if (!ini || ini > hoje0) patch.semana_inicio = hojeFmt;
      const u = await sb.from('boloes').update(patch).eq('id', this.bolaoId);
      if (u.error) throw u.error;
      aviso(puro(t('organizador.bolao_encerrado')));
      ir('/organizador/bolao/' + this.bolaoId);
    } catch (e) { this._erroAcao = t('organizador.erro_encerrar_bolao', { msg: e.message }); }
  }
  async _excluir() {
    this._erroAcao = '';
    if (!(await confirmar(t('organizador.confirma_excluir_bolao'), t('organizador.excluir_bolao_titulo'), true))) return;
    try {
      const { error } = await sb.from('boloes').update({ deleted_at: new Date().toISOString() }).eq('id', this.bolaoId);
      if (error) throw error;
      esquecerBoloesOrganizador();
      aviso(puro(t('organizador.bolao_excluido')));
      ir('/organizador/boloes');
    } catch (e) { this._erroAcao = t('organizador.erro_excluir_bolao', { msg: e.message }); }
  }

  // Campos de data e hora levam o rótulo sempre no alto: vazios, o navegador mostra "dd/mm/aaaa" e o rótulo ficaria por cima.
  _campo(rotulo, conteudo, cls = '', aviso = '') { // aviso: texto sempre visível abaixo do campo
    const dataHora = conteudo && conteudo.strings && /type="(date|time)"/.test(conteudo.strings.join(''));
    return html`<label class="cx ${cls} ${dataHora ? 'dh' : ''}"><span class="cx-rot">${rotulo}</span><span class="cx-caixa">${conteudo}</span>${aviso ? html`<small class="cx-dica">${aviso}</small>` : ''}</label>`;
  }

  render() {
    if (!this._pronto) return html`<div class="cb"><div class="la-esqueleto" style="height:300px"></div></div>`;
    if (this._erroCarga) return html`<div class="tela"><div class="erro" role="alert"><span>${this._erroCarga}</span></div></div>`;
    const f = this.f, ins = k => e => this._set(k, e.target.value), arr = k => e => this._set(k, arrumarValor(e.target.value));
    const pixTipos = { cpf: 'CPF', cnpj: 'CNPJ', telefone: t('geral.telefone'), email: t('geral.email'), aleatoria: t('geral.aleatoria') };
    const cobranca = html`<section class="la-cartao cb-cobranca">
          <div class="la-secao-cab"><h2>${t('organizador.cobranca_organizacao')}</h2></div>
          ${this._campo('', html`<select aria-label=${t('organizador.cobranca_organizacao')} @change=${ins('tipoOrg')}>
            ${['nenhuma', 'cotas', 'percentual', 'fixo'].map(v => html`<option value=${v} ?selected=${f.tipoOrg === v}>${t('organizador.tipo_org_' + v)}</option>`)}</select>`)}
          ${f.tipoOrg === 'cotas' ? this._campo(t('organizador.quantas_cotas_admin'), html`<input type="number" min="1" .value=${live(f.adminCotas)} @input=${ins('adminCotas')}>`) : ''}
          ${f.tipoOrg === 'percentual' ? this._campo(t('organizador.percentual_do_premio'), html`<input type="number" min="0" max="100" .value=${live(f.percentual)} @input=${ins('percentual')}>`) : ''}
          ${f.tipoOrg === 'fixo' ? this._campo(t('organizador.valor_fixo_reais'), html`<input inputmode="decimal" placeholder=${decimal(0, 2)} .value=${live(f.valorFixo)} @input=${ins('valorFixo')} @change=${arr('valorFixo')}>`) : ''}
        </section>`;
    return html`
      <div class="cb form-bolao">
        <header class="la-cab">${iconeCab(this.editando ? 'edit' : 'add')}<div><h1>${puro(t(this.editando ? 'organizador.editar_bolao_titulo' : 'organizador.criar_bolao_titulo'))}</h1><p>${this.editando ? f.nome : t('organizador.criar_bolao_desc')}</p></div></header>

        <div class="cb-colunas"><div class="cb-col">
        <section class="la-cartao">
          <div class="la-secao-cab"><h2>${t('v7.cb.dados_bolao')}</h2></div>
          ${this._campo(t('organizador.nome_do_bolao'), html`<textarea class="cresce" rows="1" .value=${live(f.nome)} @input=${ins('nome')} @keydown=${e => { if (e.key === 'Enter') { e.preventDefault(); e.target.blur(); } }} maxlength="80"></textarea>`)}
          <div>
            <p class="rotulo-campo">${t('organizador.icone_do_bolao')}</p>
            <div class="icones-bolao" role="radiogroup" aria-label=${t('organizador.icone_do_bolao')}>
              ${Object.keys(ICONE_BOLAO).map(k => html`<button type="button" role="radio" aria-checked=${f.icone === k ? 'true' : 'false'}
                class="icone-op ${f.icone === k ? 'on' : ''}" title=${NOME_ICONE[k]} aria-label=${NOME_ICONE[k]} @click=${() => this._set('icone', k)}>
                <m3e-icon name=${iconeBolao(k)}></m3e-icon></button>`)}
            </div>
          </div>
          <h3 class="cb-tit">${t('organizador.selecione_loteria')}</h3>
          <div class="ij-linha">
            ${this._campo(t('boloes.tipo_sorteio'), html`<select @change=${e => this._escolherSorteio(e.target.value)}>
              <option value="normal" ?selected=${f.sorteio === 'normal'}>${t('boloes.sorteio_normal')}</option>
              ${SORTEIOS_ESPECIAIS.map(x => html`<option value=${x.valor} ?selected=${f.sorteio === x.valor}>${t('boloes.sorteio_' + x.valor)}</option>`)}</select>`)}
            ${this._campo(t('organizador.modalidade'), html`<select @change=${ins('modalidade')}>
              ${['unico', 'semanal', 'mensal'].map(m => html`<option value=${m} ?selected=${f.modalidade === m}>${t('organizador.modalidade_' + m)}</option>`)}</select>`)}
          </div>
          ${f.sorteio !== 'normal' && f.esp ? html`<div class="faixa ${f.esp.especial ? 'ok' : 'warn'}"><m3e-icon name="${f.esp.especial ? 'stars' : 'info'}"></m3e-icon>
            <span>${nomeLoteria(f.esp.loteria)}${f.esp.concurso ? ' · ' + t('dash.concurso_num', { n: f.esp.concurso }) : ''}${f.esp.data ? ' · ' + dataTela(f.esp.data) : ''}${f.esp.premio ? ' · ' + t('dash.premio_estimado') + ': ' + moeda(f.esp.premio) : ''}
            ${f.esp.especial ? '' : html`<br><small>${t('v7.bolao.especial_nao_cadastrado', { nome: t('boloes.sorteio_' + f.sorteio) })}</small>`}</span></div>` : ''}
          <h3 class="cb-tit">${t('an.periodo')}</h3>
          <div class="linha-periodo">
            ${this._campo(t(f.fimEsp ? 'boloes.data_inicio_periodo' : f.modalidade === 'mensal' ? 'boloes.data_inicio_bolao' : 'boloes.data_inicio_semana'),
              html`<input type="date" .value=${live(f.inicio)} @input=${e => this._mudarInicio(e.target.value || inicioSemanaAtual())}>`)}
            ${this._campo(t(f.fimEsp ? 'boloes.data_fim_periodo' : f.modalidade === 'mensal' ? 'boloes.data_fim_bolao' : 'boloes.data_fim_semana'),
              html`<input readonly tabindex="-1" .value=${live(dataAparelho(f.fimEsp || (f.inicio ? br(fimPeriodo(f.inicio, f.modalidade)) : '')))}>`, 'somente-leitura')}
            <button type="button" class="cb-recalc" title=${t('boloes.title_recalcular')} @click=${() => this._mudarInicio(inicioSemanaAtual())}><m3e-icon name="restart_alt"></m3e-icon><span>${t('boloes.title_recalcular').split(' — ')[0]}</span></button>
          </div>
          <h3 class="cb-tit">${t('boloes.th_pagamento')}</h3>
          <div class="solto cb-pag">
          <div class="ij-linha">
            ${this._campo(t('boloes.data_limite_pagamento'), html`<input type="date" .value=${live(f.data)} @input=${ins('data')}>`)}
            ${this._campo(t('boloes.hora_limite_pagamento'), html`<input type="time" .value=${live(f.hora)} @input=${ins('hora')}>`)}
          </div>
          <details class="aviso-prazo">
            <summary><m3e-icon name="notifications_active"></m3e-icon>${puro(t('boloes.avisos_devedores')).replace(/\(.*\)/, h => h.replace(/ /g, '\u00A0'))}</summary>
            <p class="meta">${t('boloes.title_editar_aviso')}</p>
            ${this._campo(semParenteses(t('boloes.titulo_aviso_prompt')), html`<input maxlength="80" .value=${live(f.avisoTitulo)} @input=${ins('avisoTitulo')}>`)}
            ${this._campo(semParenteses(t('boloes.mensagem_aviso_prompt')), html`<textarea class="cresce" rows="3" maxlength="300" .value=${live(f.avisoCorpo)} @input=${ins('avisoCorpo')}></textarea>`)}
          </details>
          ${this._campo(t('organizador.valor_cota_base'),
            html`<input inputmode="decimal" placeholder=${decimal(0, 2)} ?disabled=${this.editando && this.ativado} .value=${live(f.preco)} @input=${ins('preco')} @change=${arr('preco')}>`, this.editando && this.ativado ? 'somente-leitura' : '', this.editando && this.ativado ? maiuscula(t('organizador.travado_pos_ativacao')) : '')}
          </div>
        </section>

        ${this.editando ? cobranca : ''}
        </div><div class="cb-col">
        ${this.editando ? '' : cobranca}
        <section class="la-cartao">
          <div class="la-secao-cab"><h2>${t('organizador.dados_admin')}</h2></div>
          ${this._campo(t('boloes.nome'), html`<input list="adm-nomes" .value=${live(f.admNome)} @change=${e => this._nomeAdminMudou(e.target.value)} @input=${ins('admNome')} autocomplete="name">`)}
          <datalist id="adm-nomes">${(this.admins || []).map(a => html`<option value=${a.admin_nome}></option>`)}</datalist>
          ${this._campo(t('auth.whatsapp_ddd'), html`<input type="tel" inputmode="tel" placeholder="(00) 00000-0000" .value=${live(f.admTel)}
            @input=${e => { e.target.value = mascaraTelefone(e.target.value); this._set('admTel', e.target.value); }}>`)}
          <div class="linha-pix empilha">
            ${this._campo('PIX', html`<select @change=${e => { this._set('pixTipo', e.target.value); this._set('pix', ''); }}>
              ${Object.entries(pixTipos).map(([v, r]) => html`<option value=${v} ?selected=${f.pixTipo === v}>${r}</option>`)}</select>`, 'pix-tipo')}
            ${this._campo(t('perfil.chave_pix'), html`<input .value=${live(f.pix)} @input=${e => { e.target.value = mascaraPix(e.target.value, f.pixTipo); this._set('pix', e.target.value); }}>`)}
          </div>
          <div class="linha-pix">
            ${this._campo(t('v7.doc.tipo'), html`<select @change=${e => { this.f.docTipo = e.target.value; this._set('cpf', ''); }}>
              <option value="cpf" ?selected=${f.docTipo === 'cpf'}>CPF</option><option value="cnpj" ?selected=${f.docTipo === 'cnpj'}>CNPJ</option></select>`, 'pix-tipo')}
            ${this._campo(f.docTipo === 'cnpj' ? 'CNPJ' : 'CPF', html`<input inputmode="numeric" required placeholder=${f.docTipo === 'cnpj' ? '00.000.000/0000-00' : '000.000.000-00'} .value=${live(f.cpf)}
              @input=${e => { e.target.value = f.docTipo === 'cnpj' ? mascaraCnpj(e.target.value) : mascaraCpf(e.target.value); this._set('cpf', e.target.value); }}>`)}
          </div>
          ${botaoPorqueCpf()}
        </section>


        ${this.editando ? html`<section class="la-cartao">
          <label class="ij-switch eb-switch"><span>${t('organizador.palpites_ativos_label')}</span>
            <m3e-switch ?checked=${f.palpitesAtivos} @change=${e => this._set('palpitesAtivos', e.target.checked)}></m3e-switch></label>
          <p class="meta">${t('organizador.palpites_ativos_dica')}</p>
          ${this._campo(t('organizador.limite_palpites_label'), html`<input inputmode="decimal" placeholder=${t('organizador.limite_palpites_sem')} .value=${live(f.limitePalpites)} @input=${ins('limitePalpites')} @change=${arr('limitePalpites')}>`)}
          <p class="meta">${t('organizador.limite_palpites_dica')}</p>
          ${this._campo(puro(t('boloes.avisar_premio_maior')).replace('&gt;', '>') + ' (R$ ' + t('boloes.por_cota') + ')', html`<input type="number" min="0" step="1" .value=${live(f.limitePremio)} @input=${ins('limitePremio')}>`)}
          <p class="meta">${t('boloes.title_avisar_premio')}</p>
        </section>` : ''}

        <button type="button" class="la-btn ouro cb-salvar" ?disabled=${this._enviando} @click=${() => this._criar()}><m3e-icon name=${this.editando ? 'save' : 'add'}></m3e-icon>${puro(t(this.editando ? 'geral.salvar' : 'organizador.criar_bolao_titulo'))}</button>
        ${this._erro ? html`<div class="erro" role="alert"><span>${this._erro}</span></div>` : ''}
        </div></div>

        ${this.editando ? html`<section class="la-cartao eb-acoes">
          ${this.ativado ? html`<p class="meta">${t('organizador.bolao_ja_ativado')}</p>`
            : html`<button type="button" class="la-btn" @click=${() => this._ativar()}><m3e-icon name="lock"></m3e-icon>${t('organizador.ativar_bolao_titulo')}</button>`}
          ${this.encerrado ? html`<p class="meta">${t('organizador.bolao_ja_encerrado')}</p>`
            : html`<button type="button" class="la-btn texto perigo" @click=${() => this._encerrar()}><m3e-icon name="block"></m3e-icon>${t('organizador.encerrar_bolao_titulo')}</button>`}
          <button type="button" class="la-btn texto perigo" @click=${() => this._excluir()}><m3e-icon name="delete"></m3e-icon>${t('organizador.excluir_bolao_titulo')}</button>
          ${this._erroAcao ? html`<div class="erro" role="alert"><span>${this._erroAcao}</span></div>` : ''}
        </section>` : ''}
      </div>`;
  }
}
customElements.define('la-criar-bolao', LaCriarBolao);
