import { LitElement, html } from 'lit';
import { live } from 'lit/directives/live.js';
import { t, idiomaAtual, moeda } from '../lib/i18n.js';
import { sb } from '../lib/supabase.js';
import { ir } from '../lib/rotas.js';
import { aviso, confirmar, pedirMotivo } from '../lib/avisos.js';
import { puro } from '../lib/texto.js';
import { regras, R, concursoVigente, concursoDoBolao, jogosDoBolaoPorChave } from '../lib/jogos.js';
import { ordemVolante, ordemGravada } from '../lib/loterias.js';
import { fracaoCotas } from '../lib/premio-jogo.js';
import { simbolosJogo, legendaSimbolos } from '../lib/simbolos.js';
import { meusBoloesOrganizador } from './organizador.js';
import { opcoesBoloes } from '../componentes/abas-boloes.js';
import { enviarComProgresso } from '../lib/upload.js';
import { iconeCab } from '../lib/cabecalho.js';

// Enviar bilhete (organizador) e Testar bilhete (sem bolão) — renderEnviarBilheteOrganizador + renderRevisaoBilheteOcrPWA
// do app ativo. Fotos/PDFs (vários de uma vez) ou câmera → cada arquivo sobe para o Storage, é lido pela função
// ler-bilhete-ocr e vira um "bilhete" no carrinho da revisão (vários bilhetes, de loterias diferentes, antes de confirmar).
// A foto só vira registro em bolao_bilhetes quando "Vincular ao bolão" é confirmado; em qualquer outra saída é apagada.
// O custo entra com o bilhete, uma vez por jogo (custo só com bilhete, 08/12), e o bolão ativado não gasta mais do que
// arrecadou (trava de saldo). Regras copiadas do app ativo (lib/jogos.js → legado).
const sem = s => puro(String(s || '').replace(/<[^>]+>/g, '')).trim();

let carrinho = null; // { bolaoId, grupos: [{ loteria, concurso, teimAtiva, teimTipo, teimN, jogos:[{texto,numeros,surpresinha}], mes, time, timeLido, trevos, confianca, textoOriginal, verTexto, caminho, fotoUrl }] }

// Dezenas escritas como no bilhete e na lista de jogos, conforme a loteria: 03 08 11 (Super Sete: um algarismo por coluna).
const textoDezenas = (loteria, numeros) => ordemVolante(loteria, numeros).map(n => loteria === 'supersete' ? n : String(n).padStart(2, '0')).join(' ');
// Dezenas digitadas ou coladas com qualquer separador (03 08 11 · 3,8,11 · 03-08-11 · uma por linha) ou sem nenhum, porque o teclado
// numérico do iPhone não tem espaço: 030811. Antes, o que vinha depois de um traço se perdia sem aviso.
const lerDezenas = (loteria, texto) => (String(texto || '').match(loteria === 'supersete' ? /\d/g : /\d{1,2}/g) || []).map(Number);

class LaEnviarBilhete extends LitElement {
  static properties = { bolaoId: { type: String, attribute: 'bolao-id' }, _pronto: { state: true }, _v: { state: true } };
  createRenderRoot() { return this; }
  constructor() { super(); this._v = 0; this.revisao = false; this.bilhetes = []; this.erro = ''; this.erroLista = ''; this.ocupado = false; this.boloes = []; this.destino = ''; }
  _att() { this._v++; }

  async connectedCallback() {
    super.connectedCallback();
    await regras();
    this.boloes = await meusBoloesOrganizador().catch(() => []);
    this.destino = this.bolaoId || '';
    await this._carregarBilhetes();
    this._pronto = true;
  }

  // Saiu da tela por outro caminho (menu, trilha) sem Vincular nem Salvar: as fotos pendentes somem, como no "Voltar".
  disconnectedCallback() {
    super.disconnectedCallback();
    if (carrinho && carrinho.bolaoId === (this.bolaoId || '')) { this._limparPendentes(); carrinho = null; }
  }

  async _carregarBilhetes() {
    if (!this.bolaoId) return;
    const r = await sb.from('bolao_bilhetes').select('id,foto_url,created_at').eq('bolao_id', this.bolaoId).order('created_at', { ascending: false });
    this.erroLista = r.error ? sem(t('organizador.erro_carregar_bilhetes', { msg: r.error.message })) : '';
    this.bilhetes = (r.data || []).map(b => ({ id: b.id, fotoUrl: b.foto_url, criadoEm: b.created_at }));
    this._att();
  }

  _voltarDestino() { return !this.bolaoId ? '/organizador' : '/organizador/bolao/' + this.bolaoId; }

  // mesma regra de compliance da aba Jogos: motivo (obrigatório com 2+ participantes), aviso a todos e registro
  async _excluirBilhete(id) {
    const n = await sb.rpc('rpc_bolao_participantes_ativos', { p_bolao_id: this.bolaoId }).then(r => Number(r.data) || 0, () => 0);
    const obrig = n >= 2;
    const motivo = await pedirMotivo({ titulo: t('v7.exc.titulo_bilhete'), explicacao: t(obrig ? 'v7.exc.explica_obrig' : 'v7.exc.explica_opc', { n }), obrigatorio: obrig, rotuloConfirmar: sem(t('geral.remover')) });
    if (motivo === null) return;
    const { error } = await sb.rpc('rpc_excluir_bilhete_bolao', { p_bilhete_id: id, p_motivo: motivo });
    if (error) { aviso(/MOTIVO_OBRIGATORIO/.test(error.message) ? t('v7.exc.motivo_obrig') : sem(t('organizador.erro_excluir_bilhete', { msg: error.message }))); return; }
    if (obrig) sb.rpc('rpc_admin_enviar_push', { p_modo: 'bolao', p_bolao_id: this.bolaoId, p_participante_user_id: null, p_titulo: t('v7.exc.push_titulo_bilhete'), p_corpo: t('v7.exc.push_corpo', { motivo }) }).then(() => {}, () => {});
    aviso(sem(t('organizador.bilhete_excluido')));
    this._carregarBilhetes();
  }

  // Cada arquivo: foto reduzida (1600 px) ou PDF → Storage → leitura. Um arquivo com erro não interrompe os outros.
  async _arquivos(input) {
    const files = input.files && input.files.length ? Array.from(input.files) : [];
    input.value = '';
    if (!files.length || this.ocupado) return;
    const L = R();
    const { data: { user } } = await sb.auth.getUser();
    if (!user) { aviso(sem(t('geral.sessao_expirada'))); return; }
    this.ocupado = true; this._att();
    let comJogos = 0, semJogos = 0, semLeitura = 0, erros = 0;
    for (let i = 0; i < files.length; i++) {
      const file = files[i], prefixo = files.length > 1 ? sem(t('organizador.bilhete_n_de_m', { n: i + 1, m: files.length })) : '';
      try {
        const pdf = file.type === 'application/pdf';
        const blob = pdf ? file : await L._redimensionarImagem(file, 1600);
        this.status = prefixo + sem(t('organizador.enviando_bilhete')); this._att();
        const caminho = user.id + '/' + (this.bolaoId || 'testes') + '/' + Date.now() + '-' + Math.random().toString(36).slice(2, 8) + '.' + (pdf ? 'pdf' : 'jpg');
        await enviarComProgresso('bilhetes', caminho, blob, pdf ? 'application/pdf' : 'image/jpeg', 'organizador.enviando_bilhete_pct');
        const url = sb.storage.from('bilhetes').getPublicUrl(caminho).data.publicUrl + '?v=' + Date.now();
        this.status = prefixo + sem(t('organizador.lendo_bilhete')); this._att();
        const ocr = await L._lerBilheteOcrPWA(url, pdf);
        // Sem jogo reconhecido, ou com a leitura fora do ar (null), o bilhete também vai para a conferência, com a foto à vista: o
        // organizador digita as dezenas ali. Antes a foto era descartada e o aviso dizia "bilhete salvo normalmente" (24/12/2026).
        this._adicionarGrupo(ocr || {}, caminho, url);
        if (!ocr) semLeitura++; else if (ocr.jogos && ocr.jogos.length) comJogos++; else semJogos++;
      } catch (e) { erros++; console.warn('[enviar bilhete]', file.name, e.message); }
    }
    this.status = ''; this.ocupado = false;
    if (comJogos || semJogos || semLeitura) {
      if (!comJogos) aviso(sem(t(semJogos ? 'organizador.ocr_bilhete_sem_jogos' : 'organizador.ocr_bilhete_falhou')));
      else if (files.length > 1) aviso(sem(t('organizador.bilhetes_lote_resumo', { lidos: comJogos, total: files.length })));
      this.revisao = true;
      this._preencherConcursos();
    } else aviso(sem(t('organizador.erro_enviar_bilhete', { msg: t('organizador.n_de_m_falharam', { n: erros, m: files.length }) })));
    this._att();
  }

  _adicionarGrupo(ocr, caminho, fotoUrl) {
    const L = R(), lots = this._loterias();
    if (!carrinho || carrinho.bolaoId !== (this.bolaoId || '')) carrinho = { bolaoId: this.bolaoId || '', grupos: [] };
    const ex = ocr.extras || {};
    const timeIdx = L._matchTimeCoracaoIdx(ex.time);
    const teim = ocr.teimosinhaConcursos && ocr.teimosinhaConcursos.length > 1 ? ocr.teimosinhaConcursos.length : 0;
    carrinho.grupos.push({
      loteria: ocr.loteria && L.LOTERIA_CFG_PWA[ocr.loteria] ? ocr.loteria : lots[0],
      concurso: ocr.concurso ? String(ocr.concurso) : '',
      teimAtiva: teim > 1, teimTipo: ocr.teimosinhaTipo || 'online', teimN: teim || 2,
      jogos: (ocr.jogos || []).map(j => ({ texto: textoDezenas(ocr.loteria, j.numeros), numeros: (j.numeros || []).slice(), surpresinha: !!j.surpresinha })),
      mes: ex.mes ? String(ex.mes) : '', time: timeIdx != null ? String(timeIdx) : '', timeLido: ex.time && timeIdx == null ? ex.time : '',
      trevos: (ex.trevos || []).join(', '), confianca: ocr.confianca, textoOriginal: ocr.textoOriginal || '', verTexto: false, caminho, fotoUrl, semJogos: !(ocr.jogos && ocr.jogos.length),
      // Bolão da Caixa ("COTA 25/25"): o bilhete é de 1 cota de um bolão maior, então o prêmio de cada jogo é uma fração do prêmio cheio.
      cotasAtiva: !!ocr.cotas, cotasMinhas: ocr.cotas ? String(ocr.cotas.minhas || 1) : '1', cotasTotal: ocr.cotas && ocr.cotas.total ? String(ocr.cotas.total) : '',
      // o que está impresso, para o organizador comparar: a cota é o que entra no custo do bolão; a tarifa da lotérica, não
      valores: ocr.cotas ? [['v7.cota.valor', ocr.cotas.valorCota], ['v7.cota.tarifa', ocr.cotas.tarifa], ['v7.cota.pago', ocr.valorTotal]].filter(([, v]) => v != null) : []
    });
  }

  _loterias() { const L = R(); return Object.keys(L.LOTERIA_CFG_PWA).filter(l => !L.LOTERIA_CFG_PWA[l].americano); } // bilhete da Caixa não cobre as americanas

  _preencherConcursos() {
    if (!carrinho) return;
    carrinho.grupos.forEach(g => { if (!g.concurso) concursoDoBolao(this.destino, g.loteria).then(v => { if (v.num && !g.concurso) { g.concurso = String(v.num); this._att(); } }); });
  }

  async _limparPendentes() {
    const cam = carrinho ? carrinho.grupos.map(g => g.caminho).filter(Boolean) : [];
    if (cam.length) try { await sb.storage.from('bilhetes').remove(cam); } catch (e) { console.warn('[limpar fotos pendentes]', e.message); }
  }

  async _voltar() {
    if (this.revisao) { await this._limparPendentes(); carrinho = null; this.revisao = false; this.erro = ''; this._carregarBilhetes(); return; }
    ir(this._voltarDestino());
  }

  async _removerGrupo(gi) {
    const g = carrinho.grupos[gi];
    if (g && g.caminho) try { await sb.storage.from('bilhetes').remove([g.caminho]); } catch (e) {}
    carrinho.grupos.splice(gi, 1);
    if (!carrinho.grupos.length) { carrinho = null; this.revisao = false; }
    this._att();
  }

  // Mesma validação e montagem do ativo (_rocrColetarItens), lendo do estado da tela.
  async _coletar() {
    const L = R(), itens = [], rodadas = [], n = carrinho.grupos.length;
    this.erro = '';
    for (let gi = 0; gi < n; gi++) {
      const g = carrinho.grupos[gi], pre = n > 1 ? sem(t('organizador.bilhete_n', { n: gi + 1 })) + ': ' : '';
      const falha = m => { this.erro = pre + sem(m); this._att(); return null; };
      const loteria = g.loteria, cfg = L.LOTERIA_CFG_PWA[loteria];
      let ini = parseInt(g.concurso, 10);
      if (!ini || ini <= 0) return falha(t('organizador.concurso_obrigatorio'));
      if (!g.jogos.length) return falha(t('organizador.nenhum_jogo_reconhecido'));
      const chk = await L._concursoJaRealizadoPWA(loteria, ini);
      if (chk.realizado) {
        // Teimosinha com parte dos concursos já sorteada: entram só os que faltam no bilhete. Empurrar todos para a frente punha no bolão
        // um concurso que o bilhete não tem. Se todos já foram sorteados, a pergunta é outra: repetir o jogo só no concurso vigente.
        const vig = Number(chk.vigente), fim = g.teimAtiva ? ini + (parseInt(g.teimN, 10) || 2) - 1 : ini, falta = vig > ini && vig <= fim, faixa = (a, b) => a === b ? String(a) : a + '–' + b;
        const ok = falta ? await confirmar(t('v7.bil.teim_parte', { loteria: L.loterianome(loteria), concursos: faixa(ini, fim), sorteado: vig - 1, faltam: faixa(vig, fim) }), sem(t('geral.continuar')))
          : await confirmar(sem(t('organizador.concurso_ja_realizado_confirm', { concurso: ini, loteria: L.loterianome(loteria), vigente: chk.vigente })), sem(t('organizador.repetir_para_vigente')));
        if (!ok) return falha(t('organizador.ajuste_concurso_bilhete'));
        ini = vig; g.concurso = String(ini); g.teimN = falta ? fim - vig + 1 : 1;
        if (g.teimN < 2) { g.teimAtiva = false; g.teimN = 2; }
      }
      const base = { mes: null, time: null, extra: null, ssCols: null, teimosinhaConcursos: null };
      if (g.cotasAtiva) {
        const mi = parseInt(g.cotasMinhas, 10), to = parseInt(g.cotasTotal, 10);
        if (!(mi >= 1 && to > 1 && mi <= to)) return falha(t('v7.cota.invalidas'));
        base.cotas = { minhas: mi, total: to }; // vai para jogos.extras: o app e o servidor calculam o prêmio como minhas ÷ total
      }
      if (cfg.temMes) base.mes = g.mes ? parseInt(g.mes, 10) : null;
      if (cfg.temTime) base.time = g.time !== '' ? parseInt(g.time, 10) : null;
      let trevos = null;
      if (cfg.hasTrevo) {
        trevos = (String(g.trevos || '').match(/\d/g) || []).map(Number); // de 1 a 6, com ou sem separador
        const ok = trevos.length >= cfg.trevosMin && trevos.length <= cfg.trevosMax && new Set(trevos).size === trevos.length && trevos.every(v => v >= 1 && v <= cfg.trevosUniverse);
        if (!ok) return falha(t('organizador.trevos_invalidos', { min: cfg.trevosMin, max: cfg.trevosMax }));
      }
      const qtd = g.teimAtiva ? (parseInt(g.teimN, 10) || 2) : 1;
      const concursos = []; for (let i = 0; i < qtd; i++) concursos.push(ini + i);
      const teimStr = qtd > 1 ? concursos.map(String) : null;
      let custo = 0;
      for (let j = 0; j < g.jogos.length; j++) {
        const numeros = ordemGravada(loteria, g.jogos[j].numeros);
        const val = cfg.superSete
          ? (numeros.length === 7 && numeros.every(d => d >= 0 && d <= 9) ? { ok: true } : { ok: false, msg: t('organizador.supersete_coluna_invalida', { n: j + 1 }) })
          : L._validarDezenasPWA(numeros, cfg);
        if (!val.ok) return falha(t('organizador.jogo_invalido_n', { n: j + 1 }) + ' ' + val.msg);
        const extras = Object.assign({}, base, { teimosinhaConcursos: teimStr, teimosinhaTipo: teimStr ? (g.teimTipo || 'online') : null, ssCols: cfg.superSete ? numeros.map(d => [d]) : null });
        if (g.jogos[j].surpresinha) extras.surpresinha = true; // só informativo: não muda o custo nem a conferência
        custo += L._calcCustoJogoPWA(loteria, cfg.superSete ? 7 : numeros.length) * (base.cotas ? base.cotas.minhas / base.cotas.total : 1); // cota de bolão da Caixa: só a minha fração do preço
        concursos.forEach(c => itens.push({ loteria, numeros, trevos, extras, concurso_ref: c, _grupo: gi })); // _grupo: de qual bilhete veio
      }
      custo = Math.round(custo * 100) / 100;
      concursos.forEach(c => rodadas.push({ loteria, concurso: c, custo }));
    }
    return { itens, rodadas };
  }

  // _rocrVincular do ativo: custo uma vez por jogo (novo, ou já vinculado sem bilhete), trava de saldo, upsert das
  // rodadas tocadas, tira o marcador aguarda_bilhete e registra as fotos em bolao_bilhetes.
  async _vincular() {
    if (this.ocupado) return;
    const L = R(), K = it => L._chaveJogoBilhete(it.loteria, it.concurso_ref, it.numeros, it.trevos);
    this.ocupado = true; this._att();
    try {
      const coleta = await this._coletar(); if (!coleta) return;
      const bolaoId = this.destino;
      if (!bolaoId) { this.erro = sem(t('boloes.escolha_bolao')); return; }
      const { data: { user } } = await sb.auth.getUser();
      if (!user) { aviso(sem(t('geral.sessao_expirada'))); return; }
      const existentes = await jogosDoBolaoPorChave(bolaoId, coleta.itens); // inclui a Aposta espelho
      // o servidor compara o jogo pela ordem gravada, e as Lotomanias que entraram por bilhete até 27/12/2026 têm o 00 no fim: vai a ordem do jogo que já está no bolão
      coleta.itens.forEach(it => { const e = existentes[K(it)]; if (e) it.numeros = e.numeros; });
      const comBilhete = new Set(); // jogos deste bolão que já têm bilhete guardado
      { const rb = await sb.from('bolao_bilhetes').select('jogo_ids').eq('bolao_id', bolaoId).not('jogo_ids', 'is', null); if (rb.error) throw rb.error; (rb.data || []).forEach(b => (b.jogo_ids || []).forEach(x => comBilhete.add(x))); }
      // custo por concurso; bilhete de bolão da Caixa (cota) entra só com a minha fração do preço, como na tela e na exclusão
      const porRodada = its => { const m = new Map(); its.forEach(it => { const k = it.loteria + '|' + it.concurso_ref, fc = fracaoCotas(it), r = m.get(k) || { loteria: it.loteria, concurso: it.concurso_ref, custo: 0 }; r.custo += L._rodadasDeItens([it])[0].custo * (fc ? fc.minhas / fc.total : 1); m.set(k, r); }); return [...m.values()].map(r => ({ ...r, custo: Math.round(r.custo * 100) / 100 })); };
      const aCobrar = L._unicosPorChave(coleta.itens).filter(it => { const e = existentes[K(it)]; return !e || (e.extras && e.extras.aguarda_bilhete); });
      const sg = await L._guardaSaldoBolao(bolaoId, porRodada(aCobrar).map(r => ({ loteria: r.loteria, custo: r.custo })));
      if (sg) { this.erro = sem(sg); return; }
      const { data, error } = await sb.rpc('rpc_vincular_jogos_bolao', { p_jogos: coleta.itens.map(({ _grupo, ...it }) => it), p_bolao_id: bolaoId });
      if (error) throw error;
      const entraram = {}; (data || []).forEach(r => { entraram[L._chaveJogoBilhete(r.loteria, r.concurso_ref, r.numeros, r.trevos)] = 1; });
      const cobrados = L._unicosPorChave(coleta.itens).filter(it => { const e = existentes[K(it)]; return e ? !!(e.extras && e.extras.aguarda_bilhete) : !!entraram[K(it)]; });
      const custos = {}, tocadas = {};
      porRodada(cobrados).forEach(r => { custos[r.loteria + '|' + r.concurso] = r.custo; });
      cobrados.forEach(it => { tocadas[it.loteria + '|' + it.concurso_ref] = 1; });
      // UMA gravação por concurso: _ijUpsertCustoRodada SOMA ao custo que já existe, e coleta.rodadas tem uma linha por
      // bilhete × concurso. Com dois bilhetes da mesma loteria para os mesmos concursos, o total do concurso era somado
      // duas vezes (custo dobrado — Private Club, Lotofácil 3850/3851/3852, 09–10/12). custos[k] já é o total do concurso.
      const gravadas = new Set();
      for (const rr of coleta.rodadas) {
        const k = rr.loteria + '|' + rr.concurso;
        if (!tocadas[k] || gravadas.has(k)) continue; // nada entrou nesta rodada (bilhete repetido) ou já gravada
        gravadas.add(k);
        await L._ijUpsertCustoRodada(bolaoId, rr.loteria, rr.concurso, custos[k] || 0, user.id);
      }
      // "Aguardando bilhete" sai de todo jogo atendido: do que já estava no bolão e do que voltou de Jogos Salvos (rodada excluída
      // antes do bilhete), que o servidor reaproveita com a marca antiga. O mês, o time, a cota, a teimosinha e a surpresinha que valem são os do bilhete.
      const linhas = {}; (data || []).forEach(r => { linhas[L._chaveJogoBilhete(r.loteria, r.concurso_ref, r.numeros, r.trevos)] = r; });
      for (const it of cobrados) {
        const ex = linhas[K(it)] || existentes[K(it)];
        if (ex && ex.extras && ex.extras.aguarda_bilhete) {
          const novo = Object.assign({}, ex.extras); delete novo.aguarda_bilhete;
          for (const k of ['mes', 'time', 'cotas', 'teimosinhaConcursos', 'teimosinhaTipo', 'surpresinha']) if (it.extras && it.extras[k] != null) novo[k] = it.extras[k];
          const ru = await sb.from('jogos').update({ extras: novo }).eq('id', ex.id);
          if (ru.error) throw ru.error;
        }
      }
      // cada bilhete guarda os jogos que trouxe: quando o último deles for excluído, o bilhete some junto (compliance, 15/12/2026)
      const idPorChave = {}; (data || []).forEach(r => { idPorChave[L._chaveJogoBilhete(r.loteria, r.concurso_ref, r.numeros, r.trevos)] = r.id; });
      Object.entries(existentes).forEach(([k, e]) => { if (e && e.id && !idPorChave[k]) idPorChave[k] = e.id; });
      // Bilhete repetido (todos os jogos dele já têm bilhete aqui) ou cujos jogos não entraram neste bolão não é guardado: a cópia
      // aumentava a contagem do aviso aos participantes e sobrava no bolão ao excluir a rodada (24/12/2026).
      let entraramBil = 0, repetidos = 0, falha = '';
      const sobras = [];
      for (const [gi, g] of carrinho.grupos.entries()) if (g.fotoUrl) {
        const jogoIds = [...new Set(coleta.itens.filter(it => it._grupo === gi).map(it => idPorChave[K(it)]).filter(Boolean))];
        if (jogoIds.every(id => comBilhete.has(id))) { if (jogoIds.length) repetidos++; if (g.caminho) sobras.push(g.caminho); continue; }
        const { error: eb } = await sb.from('bolao_bilhetes').insert({ bolao_id: bolaoId, user_id: user.id, foto_url: g.fotoUrl, jogo_ids: jogoIds });
        if (eb) { falha = eb.message; if (g.caminho) sobras.push(g.caminho); continue; }
        jogoIds.forEach(id => comBilhete.add(id)); entraramBil++;
      }
      if (sobras.length) try { await sb.storage.from('bilhetes').remove(sobras); } catch (e) { console.warn('[bilhete repetido]', e.message); }
      // A mensagem diz o que aconteceu: "já existia em outro lugar" é só o jogo que não está neste bolão. O que já estava aqui
      // aguardando o bilhete foi atendido agora (dizer "ignorado" fazia o organizador excluir a rodada e enviar tudo de novo).
      const fora = L._unicosPorChave(coleta.itens).filter(it => !idPorChave[K(it)]).length;
      aviso([falha && sem(t('organizador.erro_enviar_bilhete', { msg: falha })), (entraramBil || !(falha || repetidos || fora)) && '✓ ' + sem(t('organizador.jogos_vinculados')),
        repetidos && t('v7.bil.repetidos', { n: repetidos }), fora && sem(t('organizador.jogo_ja_existia_parcial', { n: fora }))].filter(Boolean).join(' '));
      carrinho = null;
      ir('/organizador/bolao/' + bolaoId);
    } catch (e) { this.erro = sem(t('organizador.erro_adicionar_jogo', { msg: e.message })); }
    finally { this.ocupado = false; this._att(); }
  }

  async _salvarConferencia() {
    if (this.ocupado) return;
    this.ocupado = true; this._att();
    try {
      const coleta = await this._coletar(); if (!coleta) return;
      const payload = coleta.itens.map(it => ({ loteria: it.loteria, numeros: it.numeros, trevos: it.trevos, extras: it.extras, concurso_ref: it.concurso_ref }));
      const { error } = await sb.rpc('rpc_salvar_jogos_salvos', { p_jogos: payload });
      if (error) throw error;
      aviso('✓ ' + sem(t('organizador.jogos_salvos_conferencia')));
      await this._limparPendentes(); // sem bolão, a foto não tem onde ficar registrada
      carrinho = null;
      ir('/organizador/jogos-salvos');
    } catch (e) { this.erro = sem(t('organizador.erro_salvar_jogos', { msg: e.message })); }
    finally { this.ocupado = false; this._att(); }
  }

  _cabeca(titulo, sub) {
    return html`<header class="cabeca">
      <m3e-icon-button aria-label=${t('geral.voltar')} @click=${() => this._voltar()}><m3e-icon name="arrow_back"></m3e-icon></m3e-icon-button>
      ${iconeCab('receipt_long')}<div class="cabeca-txt"><h1>${titulo}</h1>${sub ? html`<p class="meta">${sub}</p>` : ''}</div></header>`;
  }

  _envio() {
    const teste = !this.bolaoId, data = s => new Date(s).toLocaleDateString(idiomaAtual(), { day: '2-digit', month: '2-digit', year: '2-digit' });
    return html`
      <div class="tela bilhete">
        ${this._cabeca(sem(t(teste ? 'organizador.testar_bilhete_titulo' : 'organizador.enviar_bilhete_titulo')))}
        <section class="painel">
          <p class="meta">${sem(t(teste ? 'organizador.testar_bilhete_desc' : 'organizador.enviar_bilhete_desc'))}</p>
          ${teste ? '' : html`<p class="meta gj-modo-desc"><m3e-icon name="info"></m3e-icon>${sem(t('v7.fx.ajuda_custo_bilhete'))}</p>`}
          <div class="bilhete-botoes">
            <button type="button" class="la-btn ouro" ?disabled=${this.ocupado} @click=${() => this.querySelector('#bil-arquivos').click()}><m3e-icon name="attach_file"></m3e-icon>${sem(t('boloes.bilhetes'))}</button>
            <button type="button" class="la-btn" ?disabled=${this.ocupado} @click=${() => this.querySelector('#bil-camera').click()}><m3e-icon name="photo_camera"></m3e-icon>${sem(t('organizador.tirar_foto'))}</button>
          </div>
          <input id="bil-arquivos" type="file" accept="image/*,application/pdf" multiple hidden @change=${e => this._arquivos(e.target)}>
          <input id="bil-camera" type="file" accept="image/*" capture="environment" hidden @change=${e => this._arquivos(e.target)}>
          ${this.ocupado ? html`<div class="bilhete-status"><m3e-loading-indicator></m3e-loading-indicator><span>${this.status || ''}</span></div>` : ''}
        </section>
        ${teste ? '' : this.erroLista ? html`<div class="erro" role="alert"><span>${this.erroLista}</span></div>`
          : !this.bilhetes.length ? html`<section class="painel"><div class="vazio"><m3e-icon name="info"></m3e-icon><span>${sem(t('organizador.nenhum_bilhete_enviado'))}</span></div></section>`
          : html`<details class="painel" open><summary class="resumo-det"><m3e-icon name="attach_file"></m3e-icon>${sem(t('boloes.bilhetes_n', { n: this.bilhetes.length }))}</summary>
            <div class="grade-comprovantes">${this.bilhetes.map(b => html`<div class="bil-item">
              ${/\.pdf(\?|$)/i.test(b.fotoUrl)
                ? html`<button type="button" class="comp-pdf" title=${sem(t('boloes.abrir_pdf'))} @click=${() => window.open(b.fotoUrl, '_blank', 'noopener')}><m3e-icon name="description"></m3e-icon><span>PDF</span></button>`
                : html`<img src=${b.fotoUrl} alt="" title=${sem(t('boloes.ver_tamanho_real'))} @click=${() => window.open(b.fotoUrl, '_blank', 'noopener')}>`}
              <m3e-icon-button class="bil-excluir" aria-label=${t('geral.remover')} @click=${() => this._excluirBilhete(b.id)}><m3e-icon name="close"></m3e-icon></m3e-icon-button>
              ${b.criadoEm ? html`<small class="meta">${data(b.criadoEm)}</small>` : ''}</div>`)}</div></details>`}
      </div>`;
  }

  _grupo(g, gi) {
    const L = R(), cfg = L.LOTERIA_CFG_PWA[g.loteria], n = carrinho.grupos.length;
    const campo = (rotulo, conteudo) => html`<m3e-form-field variant="outlined"><label slot="label">${rotulo}</label>${conteudo}</m3e-form-field>`;
    const comExtras = j => ({ extras: { surpresinha: j.surpresinha, teimosinhaConcursos: g.teimAtiva ? [1, 2] : null } }); // o que o bilhete diz de cada jogo
    let ops = L._teimosinhaOpcoes(g.loteria, g.teimTipo || 'online').slice(); const atual = Number(g.teimN) || 0;
    if (atual > 1 && ops.indexOf(atual) < 0) { ops.push(atual); ops.sort((a, b) => a - b); } // mantém o nº lido do bilhete
    if (!ops.length) ops = [2];
    return html`<section class="painel bil-grupo">
      <div class="bil-grupo-cab"><h2>${sem(t('organizador.bilhete_n', { n: gi + 1 }))}</h2>
        ${n > 1 ? html`<button type="button" class="la-btn texto" @click=${() => this._removerGrupo(gi)}><m3e-icon name="close"></m3e-icon>${sem(t('geral.remover'))}</button>` : ''}</div>
      ${g.confianca === 'baixa' ? html`<div class="erro" role="alert"><span>${sem(t('organizador.ocr_confianca_baixa'))}
        <a href="#" @click=${e => { e.preventDefault(); g.verTexto = !g.verTexto; this._att(); }}>${sem(t('organizador.ver_texto_lido'))}</a></span></div>
        ${g.verTexto ? html`<pre class="bil-texto">${g.textoOriginal}</pre>` : ''}` : ''}
      <div class="ij-linha">
        ${campo(sem(t('organizador.selecione_loteria')), html`<select .value=${live(g.loteria)} @change=${e => { g.loteria = e.target.value; g.jogos.forEach(j => { j.texto = textoDezenas(g.loteria, j.numeros); }); this._att(); this._preencherConcursos(); }}>
          ${this._loterias().map(l => html`<option value=${l} ?selected=${l === g.loteria}>${L.loterianome(l)}</option>`)}</select>`)}
        ${campo(sem(t('organizador.numero_concurso')), html`<input type="number" inputmode="numeric" .value=${live(g.concurso)} @input=${e => { g.concurso = e.target.value; }}>`)}
      </div>
      <label class="ij-check"><m3e-checkbox ?checked=${g.teimAtiva} @change=${e => { g.teimAtiva = e.target.checked; this._att(); }}></m3e-checkbox>${sem(t('organizador.teimosinha_label'))}</label>
      ${g.teimAtiva ? html`<div class="ij-linha">
        ${campo(sem(t('ij.teimosinha_tipo')), html`<select .value=${live(g.teimTipo || 'online')} @change=${e => { g.teimTipo = e.target.value; this._att(); }}>
          <option value="impressao" ?selected=${g.teimTipo === 'impressao'}>${sem(t('ij.tipo_impressao'))}</option><option value="online" ?selected=${(g.teimTipo || 'online') === 'online'}>${sem(t('ij.tipo_online'))}</option></select>`)}
        ${campo(sem(t('organizador.teimosinha_n_concursos')), html`<select .value=${live(String(atual))} @change=${e => { g.teimN = e.target.value; }}>
          ${ops.map(x => html`<option value=${String(x)} ?selected=${x === atual}>${x} ${sem(t('organizador.concursos_plural'))}</option>`)}</select>`)}</div>` : ''}
      ${cfg.temMes ? campo(sem(t('organizador.mes_da_sorte')), html`<select .value=${live(g.mes)} @change=${e => { g.mes = e.target.value; }}><option value="">${sem(t('geral.aleatoria'))}</option>
        ${L.MESES_PWA.map((m, i) => html`<option value=${String(i + 1)} ?selected=${g.mes === String(i + 1)}>${m}</option>`)}</select>`) : ''}
      ${cfg.temTime ? html`${campo(sem(t('organizador.time_do_coracao')), html`<select .value=${live(g.time)} @change=${e => { g.time = e.target.value; }}><option value="">${sem(t('geral.aleatoria'))}</option>
        ${L.LA_TIMEMANIA_TIMES.map((nm, i) => html`<option value=${String(i)} ?selected=${g.time === String(i)}>${nm}</option>`)}</select>`)}
        ${g.timeLido ? html`<p class="meta warn">${sem(t('organizador.time_lido_nao_encontrado', { nome: g.timeLido }))}</p>` : ''}` : ''}
      <label class="ij-check"><m3e-checkbox ?checked=${g.cotasAtiva} @change=${e => { g.cotasAtiva = e.target.checked; this._att(); }}></m3e-checkbox>${t('v7.cota.titulo')}</label>
      ${g.cotasAtiva ? html`<div class="ij-linha">
        ${campo(t('v7.cota.minhas'), html`<input type="number" inputmode="numeric" min="1" .value=${live(g.cotasMinhas)} @input=${e => { g.cotasMinhas = e.target.value; this._att(); }}>`)}
        ${campo(t('v7.cota.total'), html`<input type="number" inputmode="numeric" min="2" .value=${live(g.cotasTotal)} @input=${e => { g.cotasTotal = e.target.value; this._att(); }}>`)}</div>
        <p class="meta">${(parseInt(g.cotasMinhas, 10) >= 1 && parseInt(g.cotasTotal, 10) > 1) ? t('v7.cota.explica', { minhas: parseInt(g.cotasMinhas, 10), total: parseInt(g.cotasTotal, 10) }) : t('v7.cota.invalidas')}</p>
        ${g.valores.length ? html`<dl class="linhas num">${g.valores.map(([rotulo, v]) => html`<dt>${t(rotulo)}</dt><dd>${moeda(v)}</dd>`)}</dl>` : ''}
        ${g.valores.some(([rotulo, v]) => rotulo === 'v7.cota.tarifa' && v > 0) ? html`<p class="meta">${t('v7.cota.sem_tarifa')}</p>` : ''}` : ''}
      ${!g.semJogos ? '' : /\.pdf(\?|$)/i.test(g.fotoUrl)
        ? html`<button type="button" class="la-btn" @click=${() => window.open(g.fotoUrl, '_blank', 'noopener')}><m3e-icon name="description"></m3e-icon>${sem(t('boloes.abrir_pdf'))}</button>`
        : html`<img class="bil-foto" src=${g.fotoUrl} alt="" title=${sem(t('boloes.ver_tamanho_real'))} @click=${() => window.open(g.fotoUrl, '_blank', 'noopener')}>`}
      <h2>${sem(t('organizador.jogos_reconhecidos_n', { n: g.jogos.length }))}</h2>
      ${g.teimAtiva || g.jogos.some(j => j.surpresinha) ? html`<div class="legenda-jogos">${legendaSimbolos(g.jogos.map(comExtras))}</div>` : ''}
      ${!g.jogos.length ? html`<div class="vazio"><m3e-icon name="info"></m3e-icon><span>${sem(t('organizador.nenhum_jogo_reconhecido'))}</span></div>` : g.jogos.map((j, i) => html`<div class="bil-jogo">
        <m3e-form-field variant="outlined"><label slot="label">${i + 1}.</label><textarea class="cresce" rows="1" inputmode="numeric" .value=${live(j.texto)} @keydown=${e => { if (e.key === 'Enter') { e.preventDefault(); e.target.blur(); } }} @input=${e => { j.texto = e.target.value; j.numeros = lerDezenas(g.loteria, j.texto); }} @change=${() => { j.texto = textoDezenas(g.loteria, j.numeros); this._att(); /* ao sair, mostra o jogo como será gravado */ }}></textarea></m3e-form-field>
        <div class="jogo-lado"><m3e-icon-button aria-label=${t('geral.remover')} @click=${() => { g.jogos.splice(i, 1); this._att(); }}><m3e-icon name="close"></m3e-icon></m3e-icon-button>
          ${simbolosJogo(comExtras(j))}</div></div>`)}
      <button type="button" class="la-btn texto" @click=${() => { g.jogos.push({ texto: '', numeros: [] }); this._att(); }}><m3e-icon name="add"></m3e-icon>${sem(t('organizador.adicionar_jogo_manual'))}</button>
      ${cfg.hasTrevo ? campo(sem(t('organizador.trevos_placeholder', { min: cfg.trevosMin, max: cfg.trevosMax })), html`<input type="text" inputmode="numeric" .value=${live(g.trevos)} @input=${e => { g.trevos = e.target.value; }}>`) : ''}
    </section>`;
  }

  _revisao() {
    return html`
      <div class="tela bilhete">
        ${this._cabeca(sem(t('organizador.revisao_bilhete_titulo')), sem(t('organizador.revisao_bilhete_desc')))}
        ${carrinho.grupos.map((g, gi) => this._grupo(g, gi))}
        <button type="button" class="la-btn texto" ?disabled=${this.ocupado} @click=${() => { this.revisao = false; this._carregarBilhetes(); }}><m3e-icon name="attach_file"></m3e-icon>${sem(t('organizador.enviar_outro_bilhete'))}</button>
        <section class="painel">
          ${this.erro ? html`<div class="erro" role="alert"><span>${this.erro}</span></div>` : ''}
          <m3e-form-field variant="outlined"><label slot="label">${sem(t('organizador.vincular_bolao_label'))}</label>
            <select .value=${live(this.destino)} @change=${e => { this.destino = e.target.value; }}><option value="">${sem(t('boloes.escolha_bolao'))}</option>
              ${opcoesBoloes(this.boloes, this.destino)}</select></m3e-form-field>
          <button type="button" class="la-btn ouro" ?disabled=${this.ocupado} @click=${() => this._vincular()}><m3e-icon name="check_circle"></m3e-icon>${sem(t('organizador.vincular_ao_bolao_btn'))}</button>
          <button type="button" class="la-btn" ?disabled=${this.ocupado} @click=${() => this._salvarConferencia()}><m3e-icon name="bookmark"></m3e-icon>${sem(t('organizador.salvar_conferencia_btn'))}</button>
        </section>
      </div>`;
  }

  render() {
    if (!this._pronto) return html`<div class="centro"><m3e-loading-indicator aria-label=${t('geral.carregando_pontos')}></m3e-loading-indicator></div>`;
    return this.revisao && carrinho ? this._revisao() : this._envio();
  }
}
customElements.define('la-enviar-bilhete', LaEnviarBilhete);
