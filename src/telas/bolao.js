import { resumoDinheiro } from '../componentes/resumo-dinheiro.js';
import { LitElement, html } from 'lit';
import { SITE, noIdioma } from '../lib/site.js';
import { unsafeHTML } from 'lit/directives/unsafe-html.js';
import { t, moeda, decimal, idiomaAtual } from '../lib/i18n.js';
import { dataTela, bolaoEncerrou } from '../lib/datas.js';
import { sb, rpc } from '../lib/supabase.js';
import { ir } from '../lib/rotas.js';
import { aviso, confirmar } from '../lib/avisos.js';
import { nomeLoteria, iconeBolao } from '../lib/loterias.js';
import { estiloLot, logoLoteria } from '../lib/jogos.js';
import { dadosAoVivo } from '../lib/premiados.js';
import '../componentes/jogos-bolao.js';
import { premiosDaSemana, gastosDiarios } from '../componentes/semana-bolao.js';
import { listarComprovantes, enviarComprovante, cotasMinimas, salvarCotas } from '../lib/pagamento.js';
import { assinarTermos, assinarMinhaParte } from '../lib/falta-assinar.js';
import { mascaraCpf, cpfValido } from '../lib/formularios.js';
import { PAISES, documentoValido, ultimosDoDocumento } from '../lib/paises.js';
import '../componentes/mensagens-bolao.js';
import { abrirDocumento } from '../lib/documentos.js';
import { videoDoc, abrirVideo } from '../lib/videos.js';
import { nomeNaTrilha } from '../lib/trilha.js';
import { conta } from '../lib/conta.js';
import '../componentes/enviar-em-nome.js';

// Detalhe do bolão (participante e organizador), com o conteúdo do app ativo (renderDetalheBolao /
// _renderizarDetalheBolao) no padrão novo: cabeçalho com voltar, nome, loteria e situação; avisos; abas
// Informações | Financeiro | Jogos.
// Parte A: avisos, abas, Financeiro (informações gerais, sua cota, valores, pagamento, PIX do organizador,
// em débito, saldo a devolver, atalhos Prêmio → Saldo e Transferir saldo) e Informações (confirmados,
// ações do organizador e do palpite, documentos). Partes B e C: comprovante, cotas, assinatura, mensagens e Jogos.
const URL_REGRAS = SITE + '/regras-funcionamento.html';
const URL_ITCMD = SITE + '/itcmd-rateio-de-premios.html';
const semHtml = s => String(s || '').replace(/<[^>]+>/g, '').trim();
const opcional = p => p.then(d => d, () => null); // RPC que pode não existir no banco (ex.: teste atrasado)

/** Quantos blocos por linha, no máximo `max`, para as linhas saírem parelhas (7 = 4 + 3, e não 5 + 2). */
const porLinha = (n, max) => Math.ceil(n / Math.ceil(n / max));

class LaBolao extends LitElement {
  static properties = { bolaoId: { attribute: 'bolao-id' }, _ctx: { state: true }, _erro: { state: true }, _aba: { state: true }, _docTipoGate: { state: true } };
  createRenderRoot() { return this; }
  constructor() { super(); this._aba = 'info'; }

  updated(mudou) { if (mudou.has('bolaoId') && this.bolaoId) { this._fecharQuadro(); this._carregar(); } }
  // Saiu da tela (ou trocou de bolão) com o quadro de assinatura aberto: ele fecha junto
  disconnectedCallback() { super.disconnectedCallback(); this._fecharQuadro(); }
  _fecharQuadro() { const d = this._assinando && document.querySelector('.dialogo-assinatura'); if (d) d.hide(); }

  async _carregar() {
    this._erro = ''; this._ctx = null; this._aba = 'info';
    // Trocou de bolão no meio do caminho: a resposta atrasada do anterior não entra na tela nova (misturava os jogos dos dois).
    const id = this.bolaoId, vez = this._vez = (this._vez || 0) + 1, vale = () => vez === this._vez;
    try {
      const uid = (await sb.auth.getUser()).data.user.id;
      const [status, proprios, confirmados, emDebito, palpAtivo] = await Promise.all([
        rpc('rpc_participante_status_pagamento', { p_bolao_id: id }, 20000),
        sb.from('boloes').select('id').eq('user_id', uid).is('deleted_at', null).then(r => r.data || []),
        opcional(rpc('rpc_participante_listar_confirmados', { p_bolao_id: id })),
        opcional(rpc('rpc_organizador_listar_em_debito', { p_bolao_id: id })),
        sb.rpc('rpc_palpites_uso', { p_bolao_id: id }).then(r => !(r && !r.error && r.data && r.data.ativo === false), () => true)
      ]);
      const info = status && status[0];
      if (!vale()) return;
      if (!info) { this._erro = t('boloes.nao_carregou_dados'); return; }
      const souOrg = proprios.some(b => b.id === id);
      const [faixas, aDevolver, palpitesPend, comprovantes, pessoas, convite, premioComum] = await Promise.all([
        opcional(rpc('rpc_bolao_faixas_ativas', { p_bolao_id: id })),
        souOrg ? opcional(rpc('rpc_organizador_listar_a_devolver', { p_bolao_id: id })) : null,
        souOrg ? sb.from('palpites').select('id', { count: 'exact', head: true }).eq('bolao_id', id).eq('status', 'pendente').then(r => r.count || 0, () => 0) : 0,
        listarComprovantes(info.bolao_participante_id).catch(() => []),
        souOrg ? sb.from('bolao_participantes').select('id,nome,participante_user_id,status,termos_aceitos_em').eq('bolao_id', id).is('deleted_at', null).order('nome').then(r => r.data || [], () => []) : [],
        info.termos_aceitos_em || souOrg ? 'aceito' : opcional(rpc('rpc_participante_meus_boloes')).then(l => ((l || []).find(b => b.bolao_id === id) || {}).convite_status),
        // Só o administrador do sistema recebe resposta aqui: no bolão em que é o único participante, ou se há prêmio dele guardado; nos outros casos vem vazio
        souOrg && (!conta().carregado || conta().superAdmin) ? opcional(rpc('rpc_premio_area_comum_estado', { p_bolao_id: id })) : null
      ]);
      // CPF pendente (10/12): a lista entra sem CPF, mas a pessoa só participa depois de informar o CPF
      const precisaCpf = !souOrg && info.bolao_participante_id ? await rpc('rpc_participante_precisa_cpf', { p_bolao_participante_id: info.bolao_participante_id }).catch(() => false) : false;
      // País do cadastro (para pedir o documento certo a quem não é brasileiro)
      const perfilPais = precisaCpf === true ? await rpc('rpc_participante_obter_perfil_pais').then(r => (Array.isArray(r) ? r[0] : r) || {}).catch(() => ({})) : {};
      if (!vale()) return;
      info.faixas_ativas = faixas !== false;
      this._ctx = { info, souOrg, comprovantes, pessoas, confirmados: confirmados || [], emDebito: emDebito || [], aDevolver: aDevolver || [],
        palpAtivo, nPalpitesPend: palpitesPend, premioComum, precisaCpf: precisaCpf === true, paisDoc: perfilPais.pais || 'BR', ativado: !!info.ativado_em, jogos: null, carregandoJogos: true };
      // Falta assinar: o quadro já abre. Quem ainda não respondeu ao convite vê só o cartão (assinar vale como aceitar).
      if (!info.termos_aceitos_em && precisaCpf !== true && convite !== 'pendente') this._pedirAssinatura();
      // Jogos "ao vivo" (conferidos com os resultados) chegam depois, sem travar a tela
      if (!info.ativado_em) {
        // A função de jogos ao vivo recusa bolão não ativado. Quem ORGANIZA precisa ver os jogos já vinculados antes de ativar
        // (12/12/2026): lê direto do banco (o organizador enxerga os jogos do próprio bolão) e mostra como vigentes, sem conferência.
        if (souOrg) this._jogosSemAtivacao(id).then(jogos => { if (vale()) this._ctx = { ...this._ctx, jogos, bilhetes: [], carregandoJogos: false }; });
        else this._ctx = { ...this._ctx, carregandoJogos: false };
        return;
      }
      dadosAoVivo(id).then(d => { if (vale()) this._ctx = { ...this._ctx, jogos: d && d.jogos, bilhetes: (d && d.bilhetes) || [], rodadas: d && d.rodadas, carregandoJogos: false }; }, () => { if (vale()) this._ctx = { ...this._ctx, carregandoJogos: false }; });
    } catch (e) {
      if (!vale()) return;
      this._erro = t('boloes.erro_carregar_boloes', { msg: e.message === 'tempo' ? t('boloes.tempo_esgotado') : e.message });
    }
  }

  // Depois de apagar um jogo (lixeira do organizador): recarrega só os jogos, sem sair da aba Jogos.
  // Jogos de bolão ainda não ativado (só o organizador): direto do banco, como vigentes e sem conferência.
  // Na ordem do vínculo (a do bilhete), como no bolão ativado: jogos do mesmo bilhete têm a mesma hora, e quem desempata é o registro de vínculos.
  async _jogosSemAtivacao(id) {
    const [r, v] = await Promise.all([
      sb.from('jogos').select('id,loteria,concurso_ref,numeros,trevos,extras,is_espelho,created_at').eq('bolao_id', id).eq('status', 'ativo').is('deleted_at', null)
        .order('created_at', { ascending: true }).order('id', { ascending: true }).then(x => x, () => null),
      sb.from('auditoria').select('id,jogo_id').eq('bolao_id', id).eq('operacao', 'link').order('id', { ascending: false }).limit(1000).then(x => x, () => null)
    ]);
    const pos = new Map(); ((v && v.data) || []).forEach(l => { if (!pos.has(l.jogo_id)) pos.set(l.jogo_id, Number(l.id)); });
    const emOrdem = ((r && r.data) || []).slice().sort((a, b) => (a.created_at < b.created_at ? -1 : a.created_at > b.created_at ? 1 : (pos.get(a.id) || 0) - (pos.get(b.id) || 0)));
    return emOrdem.map(j => ({ id: j.id, loteria: j.loteria, concurso: String(j.concurso_ref), numeros: j.numeros, trevos: j.trevos || null, extras: j.extras || null,
      premiado: false, acertos: null, valor: 0, status: 'vigente', dataSorteio: null, dezenasSorteadas: null, vinculadoEm: j.created_at, isEspelho: !!j.is_espelho }));
  }
  async _recarregarJogos() {
    const id = this.bolaoId, vez = this._vez, vale = () => vez === this._vez && this._ctx;
    if (this._ctx && this._ctx.souOrg && !this._ctx.ativado) { const jogos = await this._jogosSemAtivacao(id); if (vale()) this._ctx = { ...this._ctx, jogos, bilhetes: [] }; return; }
    try { const d = await dadosAoVivo(id); if (vale()) this._ctx = { ...this._ctx, jogos: d && d.jogos, bilhetes: (d && d.bilhetes) || [], rodadas: d && d.rodadas }; } catch (e) { /* mantém */ }
  }

  // valor em dinheiro fica inteiro na mesma linha (o rótulo é que quebra)
  _linha(k, v, cls = '') { return html`<dt>${k}</dt><dd class="${cls} ${typeof v === 'string' && /^[−\-\s]*(\p{Sc}|[A-Z]{1,3}\p{Sc})|\p{Sc}$/u.test(v) ? 'valor' : ''}">${v}</dd>`; }

  // Aba Informações em tela larga (30/12/2026): informações gerais, sua cota e o comprovante à esquerda; pagamento e mensagens à direita.
  // No celular é uma coluna só, na ordem do pagamento: cota, pagamento, comprovante, mensagens (a ordem está em .bl-info, no CSS).
  _geral() {
    const { info } = this._ctx, saldo = Number(info.saldo_disponivel || 0);
    return html`
      ${resumoDinheiro({ arrec: Number(info.arrecadacao_total || 0), custo: Number(info.custo_apostas || 0), saldo, fmt: moeda, titulo: t('boloes.info_gerais_bolao') })}`;
  }

  _suaCota() {
    const { info } = this._ctx;
    const numCota = info.cota_inicio != null && info.cota_fim != null
      ? (info.cota_inicio === info.cota_fim ? t('boloes.no_n', { n: info.cota_inicio }) : t('boloes.no_a', { ini: info.cota_inicio, fim: info.cota_fim })) : '';
    return html`
      <section class="la-cartao"><h2>${t('boloes.sua_cota')}${numCota ? html` <span class="la-selo">${numCota}</span>` : ''}</h2>
        <dl class="linhas num lado">
          <div>${this._linha(t('boloes.th_cotas'), info.cotas)}</div>
          <div>${this._linha(t('boloes.th_valor_barra_cota'), moeda(info.valor_cota))}</div>
          ${info.valor_ganho > 0 ? html`<div>${this._linha(t('boloes.valor_ganho'), moeda(info.valor_ganho), 'ok')}</div>` : ''}
          ${info.pct_cota != null ? html`<div><dt title=${t('boloes.title_pct_bolao')}>${t('boloes.pct_bolao')}</dt><dd title=${t('boloes.title_pct_bolao')}><b>${decimal(info.pct_cota)}%</b></dd></div>` : ''}
        </dl>
      </section>`;
  }

  _pagamento() {
    const { info } = this._ctx, pago = info.status_pag === 'pago';
    return html`
      <section class="la-cartao bl-pagamento"><h2>${t('v7.bl.pagamento')}</h2>
        <dl class="linhas num">
          ${this._linha(t('boloes.th_pagamento'), html`<span class="la-selo ${pago ? 'ok' : 'alerta'}">${pago ? semHtml(t('boloes.check_pago')).replace(/^✓\s*/, '') : t('geral.pendente')}</span>`)}
          ${info.admin_nome ? this._linha(t('boloes.organizador'), info.admin_nome) : ''}
          ${info.admin_pix ? this._linha('PIX (' + (info.admin_pix_tipo || t('boloes.chave')) + ')', html`<span class="copiavel">${info.admin_pix}</span>`) : ''}
        </dl>
      </section>`;
  }

  // Aba Financeiro: meu saldo e, ao lado, o que o organizador precisa acompanhar; embaixo, na largura toda, os botões e as semanas (30/12/2026).
  // No celular a ordem continua: saldo, semanas, pendências, botões (.bl-fin, no CSS).
  _saldoPessoal() {
    const { info } = this._ctx;
    return html`
      <section class="la-cartao"><h2>${t('boloes.th_meu_saldo')}</h2>
        ${info.meu_saldo != null ? html`<b class="bl-saldo num ${Number(info.meu_saldo) >= 0 ? 'ok' : 'perigo'}">${(Number(info.meu_saldo) < 0 ? '−' : '') + moeda(Math.abs(Number(info.meu_saldo)))}</b>` : ''}
        <dl class="linhas num">
          ${this._linha(t('organizador.th_reserva_proximo'), moeda(info.valor_reservado_proximo_bolao || 0))}
          ${this._linha(t('organizador.th_pix_dif_premio'), moeda(info.valor_pix_premio || 0))}
          ${Number(info.valor_transferido_recebido || 0) > 0 ? this._linha(t('boloes.ja_transferido'), moeda(info.valor_transferido_recebido), 'ok') : ''}
        </dl>
      </section>`;
  }

  _financeiro() {
    const { info, souOrg } = this._ctx;
    const direita = [
      souOrg && this._ctx.emDebito.length ? html`
        <section class="la-cartao"><h2 class="aviso-titulo la-h2"><m3e-icon name="warning"></m3e-icon>${t('boloes.em_debito_titulo')}</h2>
          <dl class="linhas num">${this._ctx.emDebito.map(p => this._linha(p.nome, moeda(p.valor_pendente), 'warn'))}</dl>
        </section>` : '',
      souOrg && this._ctx.aDevolver.length ? html`
        <section class="la-cartao"><h2 class="aviso-titulo la-h2"><m3e-icon name="logout"></m3e-icon>${t('boloes.dev_titulo')}</h2>
          <p class="meta">${t('boloes.dev_dica')}</p>
          ${this._ctx.aDevolver.map(p => html`
            <div class="devolver"><div><b>${p.nome}</b>${p.pix ? html`<span class="sub">PIX (${p.pix_tipo || t('boloes.chave')}): ${p.pix}</span>` : ''}</div>
              <div class="devolver-acao"><span class="warn num">${moeda(p.valor)}</span>
                <button type="button" class="la-btn" @click=${() => this._devolvido(p)}>${t('boloes.dev_marcar')}</button></div></div>`)}
        </section>` : ''
    ].filter(x => x !== '');
    const semanas = [premiosDaSemana(this._ctx.rodadas, this._ctx.jogos, info.modalidade, info.semana_inicio, info.semana_fim),
      gastosDiarios(this._ctx.rodadas, info.modalidade, info.semana_inicio)].filter(x => x !== '');
    return html`
      <div class="bl-fin">
        <div class="${direita.length ? 'la-duas' : ''} bl-duas">
          <div class="bl-col">${this._saldoPessoal()}</div>
          ${direita.length ? html`<div class="bl-col bl-pendencias">${direita}</div>` : ''}
        </div>
        ${souOrg ? html`
        <div class="botoes-acao">
          <button type="button" class="la-btn" @click=${() => ir('/bolao/' + this.bolaoId + '/premio-saldo')}><m3e-icon name="trophy"></m3e-icon>${t('boloes.premio_saldo_titulo')}</button>
          <button type="button" class="la-btn" @click=${() => ir('/bolao/' + this.bolaoId + '/transferir')}><m3e-icon name="sync_alt"></m3e-icon>${t('boloes.ts_botao')}</button>
        </div>` : ''}
        ${semanas.length ? html`<div class="bl-col bl-semanas">${semanas}</div>` : ''}
      </div>`;
  }

  // Comprovante do pagamento (_secaoComprovantePixHtml): miniaturas, botão de enviar ou o motivo do bloqueio.
  _comprovantes() {
    const { info, comprovantes, ativado, souOrg, pessoas } = this._ctx;
    const prazoOk = !info.data_hora_encerramento || new Date(info.data_hora_encerramento) >= new Date();
    const pode = !ativado && prazoOk, emNome = souOrg && pessoas.some(p => p.participante_user_id);
    const motivo = emNome ? '' : ativado ? t('boloes.bolao_ja_ativado_sem_comprovante') : !prazoOk ? t('boloes.prazo_pagamento_encerrado') : '';
    if (!comprovantes.length && !pode && !motivo && !emNome) return '';
    return html`
      <section class="la-cartao bl-comprovante"><h2><m3e-icon name="receipt_long"></m3e-icon>${t('boloes.comprovante_pagamento')}</h2>
        ${emNome ? html`<la-enviar-em-nome bolao-id=${this.bolaoId} .pessoas=${pessoas} eu=${info.bolao_participante_id || ''} ?ativado=${ativado} @enviado=${() => this._carregar()}></la-enviar-em-nome>`
          : pode ? html`
          <label class="la-btn pf-arquivo"><m3e-icon name="attach_file"></m3e-icon>${semHtml(t('boloes.enviar_comprovante_pix'))}
            <input type="file" accept="image/*,application/pdf" hidden @change=${async e => {
              const f = e.target.files && e.target.files[0]; if (!f) return;
              await enviarComprovante(info.bolao_participante_id, this.bolaoId, f); this._carregar();
            }}></label>`
          : motivo ? html`<div class="faixa warn"><m3e-icon name="schedule"></m3e-icon><span>${motivo}</span></div>`
          : !comprovantes.length ? html`<p class="meta">${t('boloes.nenhum_comprovante_enviado')}</p>` : ''}
        ${comprovantes.length ? html`<div class="grade-comprovantes">${comprovantes.map(c => /\.pdf(\?|$)/i.test(c.foto_url)
          ? html`<button type="button" class="comp-pdf" title=${t('boloes.abrir_pdf')} @click=${() => window.open(c.foto_url, '_blank', 'noopener')}><m3e-icon name="description"></m3e-icon><span>PDF</span></button>`
          : html`<img src=${c.foto_url} alt=${t('boloes.comprovante_pagamento')} title=${t('boloes.ver_tamanho_real')} @click=${() => window.open(c.foto_url, '_blank', 'noopener')}>`)}</div>` : ''}
      </section>`;
  }

  // Escolher cotas (antes da ativação). Quem já pagou só pode subir as cotas com o saldo que sobrou.
  _cotas() {
    const { info, ativado } = this._ctx;
    if (ativado) return '';
    const pago = info.status_pag === 'pago';
    const preco = Number(info.preco_cota || 0);
    const transf = Number(info.valor_transferido_recebido || 0);
    const antes = Number(info.valor_pago_antes || 0);
    const atual = Number(info.cotas || 1);
    const precoTxt = preco > 0 ? moeda(preco) : t('boloes.a_definir_organizador');
    if (pago) {
      const max = preco > 0 ? Math.floor((Number(info.valor_cota || 0) + 0.005) / preco) : 0;
      const podeSubir = max > atual;
      return html`
        <section class="la-cartao bl-cotas"><h2><m3e-icon name="casino"></m3e-icon>${t('boloes.th_cotas')}</h2>
          <dl class="linhas num">${this._linha(t('boloes.th_valor_barra_cota'), precoTxt)}
            ${this._linha(t('boloes.th_cotas'), podeSubir ? html`<input class="entrada-cotas" type="number" min=${atual} max=${max} .value=${String(atual)} id="cotas-edit">` : atual)}</dl>
          <div class="faixa ok"><span>${unsafeHTML(podeSubir ? t('boloes.cotas_ja_pagas_saldo', { n: atual, max }) : transf > 0 ? t('boloes.cotas_ja_pagas_org', { n: atual }) : t('boloes.cotas_ja_pagas', { n: atual }))}</span></div>
          ${podeSubir ? html`<button type="button" class="la-btn ouro" @click=${() => this._salvarCotas({ pago: true, atual, preco, credito: 0 })}>${t('boloes.salvar_cotas')}</button>` : ''}
        </section>`;
    }
    const credito = transf + antes;
    const minimo = cotasMinimas(preco, credito);
    const total = n => Math.max(0, Math.max(n, minimo) * preco - credito);
    const n = this._cotasDigitadas || atual;
    return html`
      <section class="la-cartao bl-cotas"><h2><m3e-icon name="casino"></m3e-icon>${t('boloes.escolher_cotas')}</h2>
        <div class="faixa warn"><m3e-icon name="warning"></m3e-icon><span>${t('boloes.aviso_cotas_travam_na_ativacao')}</span></div>
        <dl class="linhas num">
          ${this._linha(t('boloes.th_valor_barra_cota'), precoTxt)}
          ${this._linha(t('boloes.quantas_cotas_quer'), html`<input class="entrada-cotas" type="number" min=${minimo} .value=${String(n)} id="cotas-edit"
            @input=${e => { this._cotasDigitadas = parseInt(e.target.value) || 0; this.requestUpdate(); }}
            @change=${e => { if ((parseInt(e.target.value) || 0) < minimo) { e.target.value = minimo; this._cotasDigitadas = minimo; aviso(t('boloes.cotas_min_saldo', { transferido: moeda(credito).replace(/^R\$\s?/, ''), n: minimo })); } }}>`)}
          ${transf > 0 ? this._linha(t('boloes.ja_transferido'), moeda(transf), 'ok') : ''}
          ${antes > 0 ? this._linha(t('boloes.ja_pago_antes'), moeda(antes), 'ok') : ''}
          <span class="regua"></span>
          ${this._linha(t('boloes.total_a_pagar'), moeda(total(n)), 'destaque')}
        </dl>
        <button type="button" class="la-btn ouro" @click=${() => this._salvarCotas({ pago: false, atual, preco, credito })}>${t('boloes.salvar_cotas')}</button>
      </section>`;
  }

  async _salvarCotas(opc) {
    const el = this.querySelector('#cotas-edit');
    const cotas = parseInt(el && el.value) || 0;
    if (await salvarCotas(this._ctx.info.bolao_participante_id, cotas, opc)) { this._cotasDigitadas = 0; this._carregar(); }
  }

  // CPF pendente: antes de informar o CPF, a pessoa não assina, não escolhe cotas e não paga (pedido do usuário, 10/12).
  _cpfPendente() {
    const pais = this._ctx.paisDoc || 'BR';
    if (pais !== 'BR') return this._documentoPendente(pais);
    const salvar = async () => {
      const v = this._cpfDigitado || '';
      if (!cpfValido(v)) { aviso(t('v7.doc.cpf_invalido_ou_vazio')); return; }
      try { await rpc('rpc_participante_informar_cpf', { p_cpf: v }); aviso(t('v7.doc.cpf_salvo_participar')); this._cpfDigitado = ''; this._carregar(); }
      catch (e) { aviso(t('geral.erro_enviar', { msg: e.message })); }
    };
    return html`
      <section class="la-cartao cpf-pendente"><h2><m3e-icon name="badge"></m3e-icon>${t('v7.doc.cpf_para_participar_titulo')}</h2>
        <p class="meta">${t('v7.doc.cpf_para_participar_desc')}</p>
        <div class="linha-cpf">
          <m3e-form-field variant="outlined"><label slot="label">CPF</label>
            <input inputmode="numeric" maxlength="14" placeholder="000.000.000-00" .value=${this._cpfDigitado || ''}
              @input=${e => { e.target.value = mascaraCpf(e.target.value); this._cpfDigitado = e.target.value; }}
              @keydown=${e => { if (e.key === 'Enter') salvar(); }}></m3e-form-field>
          <button type="button" class="la-btn ouro" @click=${salvar}><m3e-icon name="check"></m3e-icon>${t('geral.salvar')}</button>
        </div>
      </section>`;
  }

  // Mesmo bloqueio para quem não é brasileiro: documento do país (lista) ou CPF.
  _documentoPendente(pais) {
    const docs = [...PAISES[pais].docs.map(d => ({ id: d.id, nome: t(d.k) })), { id: 'cpf', nome: t('v7.pais.doc_cpf') }];
    const tipo = this._docTipoGate && docs.some(d => d.id === this._docTipoGate) ? this._docTipoGate : docs[0].id, ehCpf = tipo === 'cpf';
    const salvar = async () => {
      const v = this._cpfDigitado || '';
      if (!documentoValido(pais, tipo, v)) { aviso(t('v7.pais.erro_doc')); return; }
      try {
        if (ehCpf) await rpc('rpc_participante_informar_cpf', { p_cpf: v });
        else await rpc('rpc_participante_salvar_perfil_pais', { p_pais: pais, p_doc_tipo: tipo, p_doc_ultimos: ultimosDoDocumento(v), p_doc_estado_emissor: '', p_estado_residencia: '', p_data_nascimento: null, p_pag_tipo: '', p_pag_valor: '' });
        aviso(t('v7.pais.salvo')); this._cpfDigitado = ''; this._carregar();
      } catch (e) { aviso(t('geral.erro_enviar', { msg: e.message })); }
    };
    return html`
      <section class="la-cartao cpf-pendente"><h2><m3e-icon name="badge"></m3e-icon>${t('v7.pais.gate_titulo')}</h2>
        <p class="meta">${t('v7.pais.gate_desc')}</p>
        <div class="linha-cpf">
          <m3e-form-field variant="outlined"><label slot="label">${t('v7.pais.doc_tipo')}</label>
            <select @change=${e => { this._docTipoGate = e.target.value; this._cpfDigitado = ''; }}>
              ${docs.map(d => html`<option value=${d.id} ?selected=${d.id === tipo}>${d.nome}</option>`)}</select></m3e-form-field>
          <m3e-form-field variant="outlined"><label slot="label">${t('v7.pais.doc_num')}</label>
            <input .value=${this._cpfDigitado || ''} maxlength=${ehCpf ? 14 : 24} inputmode=${ehCpf ? 'numeric' : 'text'}
              @input=${e => { e.target.value = ehCpf ? mascaraCpf(e.target.value) : e.target.value.toUpperCase(); this._cpfDigitado = e.target.value; }}
              @keydown=${e => { if (e.key === 'Enter') salvar(); }}></m3e-form-field>
          <button type="button" class="la-btn ouro" @click=${salvar}><m3e-icon name="check"></m3e-icon>${t('geral.salvar')}</button>
        </div>
        <p class="meta">${t('v7.pais.aviso_ultimos')}</p>
      </section>`;
  }

  // Assinatura dos termos: obrigatória. Sem ela o bolão só mostra este cartão, antes ou depois da ativação (29/12/2026: o pedido
  // sumia quando o bolão ativava, e a pessoa ficava dentro sem assinar). O texto fica ao lado, para ler antes. O Termo de
  // Constituição não: ele traz a lista de participantes e só existe depois da ativação.
  _assinar() {
    return html`
      <section class="la-cartao"><h2><m3e-icon name="edit"></m3e-icon>${t('boloes.assinar_termos_titulo')}</h2>
        <div class="faixa warn"><m3e-icon name="info"></m3e-icon><span>${t('boloes.ainda_nao_assinou')} ${t('v7.as.obrigatoria')}</span></div>
        <div class="botoes-linha">
          <button type="button" class="la-btn ouro" @click=${() => this._pedirAssinatura()}><m3e-icon name="edit"></m3e-icon>${t('v7.as.agora')}</button>
          <button type="button" class="la-btn" @click=${() => abrirDocumento('termos', this.bolaoId, this._ctx.info)}><m3e-icon name="menu_book"></m3e-icon>${t('boloes.termos_condicoes')}</button>
        </div>
      </section>`;
  }
  async _pedirAssinatura() {
    if (this._assinando) return;
    this._assinando = true;
    const { info, souOrg } = this._ctx, id = this.bolaoId, p = { id: info.bolao_participante_id, status_pag: info.status_pag };
    const vale = () => this.isConnected && id === this.bolaoId;
    const ok = await (souOrg ? assinarMinhaParte(p, vale) : assinarTermos(p.id, vale));
    this._assinando = false;
    if (ok && vale()) this._carregar();
  }

  async _devolvido(p) {
    if (!(await confirmar(t('boloes.dev_confirmar', { valor: moeda(p.valor), nome: p.nome }), t('boloes.dev_marcar')))) return;
    try { await rpc('rpc_organizador_marcar_devolvido', { p_participante_id: p.participante_id }); aviso(t('boloes.dev_ok')); this._carregar(); }
    catch (e) { aviso(e.message); }
  }

  // Privacidade do administrador do sistema, no bolão pessoal (só ele participa; quem decide é o servidor): prêmio novo chega guardado, fora
  // dos dois números que todos veem (Bilhetes ganhadores e Prêmios de Loterias Recebidos). Ligar exibe o que estava guardado, e o que já foi
  // exibido não volta a ser escondido. Prêmio acima de R$ 10.000.000 chega guardado em qualquer bolão dele. Bolão, avisos e documentos não mudam.
  _premioAreaComum() {
    const c = this._ctx.premioComum;
    if (!c) return '';
    const situacao = c.ligada ? t('v7.pc.ligado')
      : c.premios ? t(Number(c.bilhetes) === 1 ? 'v7.pc.um' : 'v7.pc.varios', { n: c.bilhetes, valor: moeda(c.valor) }) : t('v7.pc.desligado');
    return html`<section class="la-cartao bl-chave"><div class="la-linha pf-cfg"><span class="la-icone-q"><m3e-icon name="trophy"></m3e-icon></span>
      <span class="la-linha-txt"><span class="la-linha-tit">${t('v7.pc.titulo')}</span><span class="la-linha-sub">${situacao}</span></span>
      <m3e-switch ?checked=${c.ligada} aria-label=${t('v7.pc.titulo')} @change=${e => this._mudarPremioComum(e.target)}></m3e-switch></div></section>`;
  }
  async _mudarPremioComum(chave) {
    const ligar = chave.checked, id = this.bolaoId;
    const mostra = c => { if (this._ctx && this.bolaoId === id) this._ctx = { ...this._ctx, premioComum: c && !c.acabou ? c : null }; chave.checked = !!(c && c.ligada); };
    chave.disabled = true;
    try {
      let ate = null;
      if (ligar) {
        // Números de agora: pode ter chegado prêmio depois que a tela abriu. Só é exibido o que a pergunta mostrou.
        const c = await rpc('rpc_premio_area_comum_estado', { p_bolao_id: id });
        if (c && c.premios && !await confirmar(t('v7.pc.exibir', { valor: moeda(c.valor) }), t('v7.pc.exibir_ok'), false, { titulo: t('v7.pc.exibir_tit') })) { mostra(c); return; }
        ate = c ? c.ate : null;
      }
      mostra(await rpc('rpc_premio_area_comum_ligar', { p_bolao_id: id, p_ligar: ligar, p_ate: ate }));
    } catch (e) { chave.checked = !ligar; aviso(t('v7.pc.erro')); }
    finally { chave.disabled = false; }
  }

  _informacoes() {
    const { souOrg, ativado, palpAtivo, nPalpitesPend, confirmados } = this._ctx;
    const id = this.bolaoId;
    const acoes = [];
    if (souOrg) {
      if (!bolaoEncerrou(this._ctx.info.semana_fim)) acoes.push(['campaign', t('boloes.enviar_msg_participantes'), '/bolao/' + id + '/mensagem']);
      if (!ativado) acoes.push(['person_add', t('organizador.adicionar_participante_titulo'), '/bolao/' + id + '/adicionar-participante']);
      acoes.push(['casino', t('organizador.adicionar_jogos'), '/bolao/' + id + '/adicionar-jogos']);
      acoes.push(['receipt_long', semHtml(t('organizador.btn_enviar_bilhete')), '/bolao/' + id + '/bilhete']);
      acoes.push(['notifications_active', semHtml(t('organizador.btn_avisar_participantes')), '/bolao/' + id + '/avisar']);
      acoes.push(['mail', semHtml(t('palpite.recebidos_btn')) + (nPalpitesPend > 0 ? ' (' + nPalpitesPend + ')' : ''), '/bolao/' + id + '/palpites']);
    }
    const docs = [
      ['menu_book', t('boloes.termos_condicoes'), 'doc:termos', 'doc-termos'],
      ['description', t('boloes.termo_constituicao'), 'doc:constituicao', 'doc-termo'],
      ['folder', t('boloes.dossie_premio'), 'doc:dossie', 'doc-dossie', t('boloes.title_dossie_premio')],
      ['description', t('boloes.regras_funcionamento_itcmd'), URL_REGRAS, 'doc-regras'],
      ['description', t('boloes.isencao_itcmd'), URL_ITCMD, 'doc-itcmd']
    ];
    return html`
      <div class="la-duas bl-duas bl-info">
        <div class="bl-col">${this._geral()}${this._suaCota()}${this._comprovantes()}</div>
        <div class="bl-col">${this._pagamento()}<la-mensagens-bolao bp=${this._ctx.info.bolao_participante_id}></la-mensagens-bolao>${palpAtivo && !souOrg ? html`
          <section class="la-cartao bl-palpite">
            <button type="button" class="la-btn ouro" @click=${() => ir('/bolao/' + id + '/palpite')}><m3e-icon name="mail"></m3e-icon>${semHtml(t('palpite.enviar_palpite_btn'))}</button>
            <p class="meta">${t('palpite.enviar_palpite_desc')}</p></section>` : ''}${this._premioAreaComum()}</div>
        ${confirmados.length ? html`
        <section class="la-cartao bl-confirmados" style="--col:${porLinha(confirmados.length, 5)};--col-m:${porLinha(confirmados.length, 3)}"><h2 class="ok-titulo"><m3e-icon name="verified"></m3e-icon>${t('boloes.confirmado_participacao')}</h2>
          <dl class="linhas">${confirmados.map(r => html`<div>${this._linha(r.nome, t(Number(r.cotas) === 1 ? 'boloes.cota_confirmada' : 'boloes.cotas_confirmadas', { n: r.cotas }), 'ok')}</div>`)}</dl>
        </section>` : ''}
      </div>
      ${acoes.length ? html`
        <div class="botoes-acao">
          ${acoes.map(([ic, txt, rota]) => html`<button type="button" class="la-btn" @click=${() => ir(rota)}><m3e-icon name=${ic}></m3e-icon>${txt}</button>`)}
        </div>` : ''}
      <section class="la-cartao"><h2>${t('boloes.documentos')}</h2>
        <div class="docs-lista">
          ${docs.map(([ic, txt, alvo, video, dica]) => html`
            <div class="doc-linha" title=${dica || ''}>
              <m3e-action-list>
                <m3e-list-action @click=${() => alvo.startsWith('http') ? window.open(noIdioma(alvo, idiomaAtual()), '_blank', 'noopener') : abrirDocumento(alvo.slice(4), id, this._ctx.info)}>
                  <m3e-icon slot="leading" name=${ic}></m3e-icon><span class="nm">${txt}</span>
                  ${alvo.startsWith('http') ? html`<m3e-icon slot="trailing" name="open_in_new"></m3e-icon>` : ''}
                </m3e-list-action>
              </m3e-action-list>
              ${videoDoc(video) ? html`<button class="doc-video" type="button" aria-label=${t('doc.assistir_video') + ': ' + txt} title=${t('doc.assistir_video')}
                @click=${() => abrirVideo(videoDoc(video))}><m3e-icon name="play_arrow"></m3e-icon></button>` : ''}
            </div>`)}
        </div>
      </section>`;
  }

  _jogos() {
    if (this._ctx.carregandoJogos) return html`<div class="la-esqueleto" style="height:200px" aria-label=${t('geral.carregando_pontos')}></div>`;
    return html`<la-jogos-bolao ?org=${this._ctx.souOrg} bolao-id=${this.bolaoId} @recarregar=${() => this._recarregarJogos()} .jogos=${this._ctx.jogos || []} .bilhetes=${this._ctx.bilhetes || []} .info=${this._ctx.info}></la-jogos-bolao>`;
  }


  render() {
    if (this._erro) return html`<div class="bl"><div class="la-cartao la-vazio" role="alert"><m3e-icon name="cloud_off"></m3e-icon><span>${this._erro}</span>
      <button type="button" class="la-btn" @click=${() => this._carregar()}>${t('geral.tentar_de_novo')}</button></div></div>`;
    if (!this._ctx) return html`<div class="bl"><div class="la-esqueleto" style="height:116px"></div><div class="la-esqueleto" style="height:260px"></div></div>`;
    const { info, ativado, souOrg, nPalpitesPend, precisaCpf } = this._ctx;
    const pago = info.status_pag === 'pago', falta = !info.termos_aceitos_em; // sem assinar, o bolão não abre: cotas, comprovante e jogos vêm depois
    const logo = info.modalidade !== 'multi' && info.loteria ? logoLoteria(info.loteria) : '';
    const periodo = info.semana_inicio && info.semana_fim ? dataTela(info.semana_inicio) + ' – ' + dataTela(info.semana_fim) : '';
    const aba = (id, txt) => html`<button type="button" role="tab" aria-selected=${this._aba === id} class=${this._aba === id ? 'on' : ''} @click=${() => { this._aba = id; }}>${txt}</button>`;
    return html`
      <div class="bl">
        ${(nomeNaTrilha(this.bolaoId, info.bolao_nome), '')}
        <header class="la-cartao bl-cab">
          <div class="bl-titulo"><span class="la-icone-q"><m3e-icon name=${iconeBolao(info.icone)}></m3e-icon></span>
            <h1>${info.bolao_nome}</h1></div>
          <div class="bl-chips"><span class="la-selo ${ativado ? 'ok' : 'alerta'}">${ativado ? t('v7.boloes.ativado') : t('boloes.aguardando_ativacao')}</span>${info.modalidade === 'multi' ? html`<span class="la-selo ouro"><m3e-icon name="layers"></m3e-icon>${t('boloes.multi_loteria')}</span>`
            : logo ? html`<span class="la-chip-lot" style=${estiloLot(info.loteria)}><img src=${logo} alt=${nomeLoteria(info.loteria)} height="20"></span>` : html`<span class="la-selo">${nomeLoteria(info.loteria)}</span>`}
            ${periodo ? html`<span class="la-linha-sub">${periodo}</span>` : ''}</div>
        </header>
        ${!ativado ? html`<div class="faixa warn"><m3e-icon name="schedule"></m3e-icon><span>${t(falta ? 'v7.as.ordem' : 'boloes.aguardando_ativacao_desc')}</span></div>` : ''}
        ${precisaCpf && (!ativado || falta) ? this._cpfPendente() : falta ? this._assinar() : html`
        ${precisaCpf ? this._cpfPendente() : ''}
        ${this._cotas()}
        ${!pago && info.admin_pix ? html`<div class="faixa ok"><m3e-icon name="pix"></m3e-icon><span>${t('boloes.pague_cota_pix')}</span></div>
          <div class="faixa warn"><m3e-icon name="info"></m3e-icon><span>${t('boloes.aviso_status_apos_comprovante')} ${t('boloes.ver_aba_financeiro')}</span></div>` : ''}
        ${souOrg && nPalpitesPend > 0 ? html`
          <div class="faixa warn"><m3e-icon name="mail"></m3e-icon><span>${t('palpite.a_analisar_n', { n: nPalpitesPend })}</span>
            <button type="button" class="la-btn ouro" @click=${() => ir('/bolao/' + this.bolaoId + '/palpites')}>${semHtml(t('palpite.analisar_btn'))}</button></div>` : ''}
        <div class="la-abas" role="tablist">${aba('info', t('boloes.aba_informacoes'))}${aba('financeiro', t('boloes.aba_financeiro'))}${aba('jogos', t('boloes.aba_jogos'))}</div>
        <div class="bl-corpo">${this._aba === 'financeiro' ? this._financeiro() : this._aba === 'jogos' ? this._jogos() : this._informacoes()}</div>`}
      </div>`;
  }
}
customElements.define('la-bolao', LaBolao);
