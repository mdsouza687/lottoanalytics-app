import { LitElement, html } from 'lit';
import { live } from 'lit/directives/live.js';
import { t, moeda } from '../lib/i18n.js';
import { diaMes } from '../lib/datas.js';
import { sb, rpc } from '../lib/supabase.js';
import { ir } from '../lib/rotas.js';
import { aviso, confirmar } from '../lib/avisos.js';
import { nomeLoteria, ordemVolante } from '../lib/loterias.js';
import { puro } from '../lib/texto.js';
import { regras, R, gerarSurpresinha, concursoVigente, estiloLot, MOTORES, QTDS_SURPRESINHA, garantirAguardaBilhete, concursoDoBolao } from '../lib/jogos.js';
import { iconeCab } from '../lib/cabecalho.js';

// Enviar palpite (participante) e Inserir jogos (organizador) — a mesma tela do app ativo
// (_renderInserirJogoOrganizadorBase + _ij*), com o mesmo volante de cada loteria, Surpresinha (6 motores), Teimosinha
// (impressão/online), Aposta espelho, custo e aviso "acima do mínimo", lista a enviar/vincular, limite por seção dos
// palpites e "Meus palpites". As regras vêm do app ativo (lib/jogos.js); aqui só a tela.
const sem = s => puro(String(s || '').replace(/<[^>]+>/g, '')).trim();
const pad2 = n => String(n).padStart(2, '0');
const rotuloConc = cs => '#' + cs[0] + (cs.length > 1 ? ' (+' + (cs.length - 1) + ')' : '');

class LaAdicionarJogos extends LitElement {
  static properties = {
    bolaoId: { type: String, attribute: 'bolao-id' }, modo: { type: String },
    _pronto: { state: true }, _v: { state: true }
  };
  createRenderRoot() { return this; }

  constructor() {
    super();
    this.modo = 'palpite';
    this._pronto = false; this._v = 0;
    this.loteria = 'megasena'; this.concurso = '';
    this.sel = new Set(); this.selEsp = new Set();
    this.espelho = false; this.mes = ''; this.time = ''; this.espMes = ''; this.espTime = '';
    this.qtd = 6; this.teim = 0; this.teimTipo = 'online';
    this.surp = false; this.surpQtd = 1; this.motor = 'urna'; this.semente = '';
    this.pendentes = []; this.sessao = []; this.erro = ''; this.erroVinc = '';
    this.uso = null; this.usoErro = false; this.meus = null; this.enviando = false; this.lote = false;
    try { this.meusMin = localStorage.getItem('la_meus_palpites_min') === '1'; } catch (e) { this.meusMin = false; }
  }
  get palpite() { return this.modo === 'palpite'; }
  get cfg() { return R().LOTERIA_CFG_PWA[this.loteria]; }
  _att() { this._v++; }

  async connectedCallback() {
    super.connectedCallback();
    await regras();
    if (this.palpite && !(await R()._palpitesAtivos(this.bolaoId))) { aviso(t('palpite.desativado')); ir('/bolao/' + this.bolaoId); return; }
    this._carregarNome();
    this._trocarLoteria(this.loteria);
    this._pronto = true;
    if (this.palpite) this._carregarMeus();
  }

  async _carregarNome() {
    try {
      const r = await sb.from('boloes').select('nome,ativado_em,arrecadacao_total').eq('id', this.bolaoId).maybeSingle();
      if (r.data && r.data.nome) { this.nome = r.data.nome; this._att(); if (!this.palpite) this._saldo(r.data); return; }
      const s = await rpc('rpc_participante_status_pagamento', { p_bolao_id: this.bolaoId });
      const l = Array.isArray(s) ? s[0] : s; if (l && l.bolao_nome) { this.nome = l.bolao_nome; this._att(); }
    } catch (e) { /* só o nome no cabeçalho */ }
  }

  // Saldo disponível do bolão (_ajSaldo do celular): só depois de ativado, para quem organiza; é o limite do que ainda
  // dá para vincular (arrecadação menos o custo das rodadas).
  async _saldo(b) {
    if (!b || !b.ativado_em) return;
    try {
      const { data } = await sb.from('bolao_concursos').select('custo').eq('bolao_id', this.bolaoId);
      const gasto = (data || []).reduce((a, x) => a + Number(x.custo || 0), 0);
      this.saldo = Math.round((Number(b.arrecadacao_total || 0) - gasto) * 100) / 100; this._att();
    } catch (e) { /* sem a linha de saldo */ }
  }

  // ── volante ───────────────────────────────────────────────────────────────────────────────────
  _trocarLoteria(l) {
    this.loteria = l; const cfg = this.cfg;
    this.sel = new Set(); this.selEsp = new Set(); this.espelho = false;
    this.mes = ''; this.time = ''; this.espMes = ''; this.espTime = '';
    this.qtd = cfg.min; this.teim = 0; this.erro = '';
    this.concurso = ''; this._att();
    concursoDoBolao(this.bolaoId, l).then(v => { if (v.num && this.loteria === l && !this.concurso) { this.concurso = String(v.num); this._att(); } }); // sorteio especial: edição especial
    if (this.surp) this._surpPreencher();
  }

  _toggle(esp, val, extra) {
    const cfg = this.cfg, sel = esp ? this.selEsp : this.sel;
    if (!esp && this.surp) this.surp = false;
    if (sel.has(val)) sel.delete(val);
    else if (cfg.superSete) {
      const col = Math.floor(val / 10);
      if ([...sel].filter(v => Math.floor(v / 10) === col).length >= 3) return aviso(t('organizador.max_digitos_coluna_n', { n: col + 1 }));
      if (sel.size >= 21) return aviso(t('organizador.max_numeros_supersete_total'));
      sel.add(val);
    } else if (extra) {
      if (cfg.americano) { [...sel].filter(v => v >= 1000).forEach(v => sel.delete(v)); sel.add(val); }
      else {
        if ([...sel].filter(v => v >= 1000).length >= (cfg.trevosMax || 6)) return aviso(t('organizador.max_trevos_n', { max: cfg.trevosMax || 6 }));
        sel.add(val);
      }
    } else {
      if ([...sel].filter(v => v < 1000).length >= cfg.max) return aviso(t('organizador.max_dezenas_loteria', { max: cfg.max }));
      sel.add(val);
    }
    if (!esp && cfg.min !== cfg.max) { const mc = [...sel].filter(v => v < 1000).length; if (mc >= cfg.min && mc <= cfg.max) this.qtd = mc; }
    this._att();
  }

  _numeros(esp) { // cópia de _ijNumerosESsCols
    const cfg = this.cfg, main = [...(esp ? this.selEsp : this.sel)].filter(v => v < 1000);
    if (cfg.superSete) {
      const cols = [[], [], [], [], [], [], []];
      main.forEach(v => cols[Math.floor(v / 10)].push(v % 10));
      cols.forEach(c => c.sort((a, b) => a - b));
      const vazias = []; cols.forEach((c, i) => { if (!c.length) vazias.push(i); });
      return { numeros: [].concat(...cols), ssCols: cols, colsVazias: vazias };
    }
    return { numeros: main.sort((a, b) => a - b), ssCols: null, colsVazias: [] };
  }
  _extras(esp) { return [...(esp ? this.selEsp : this.sel)].filter(v => v >= 1000).map(v => v - 1000).sort((a, b) => a - b); }

  _grade(esp) {
    const cfg = this.cfg, sel = esp ? this.selEsp : this.sel, l = this.loteria;
    const b = (val, rot, extra, cls = '') => html`<button type="button" class="vol-n ${cls} ${sel.has(val) ? 'on' : ''}" aria-pressed=${sel.has(val) ? 'true' : 'false'}
      @click=${() => this._toggle(esp, val, extra)}>${rot}</button>`;
    if (cfg.superSete) return html`
      <div class="vol-ss">${[0, 1, 2, 3, 4, 5, 6].map(c => html`<div class="vol-col"><div class="vol-col-cab">${c + 1}</div>
        ${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(d => b(c * 10 + d, String(d), false))}</div>`)}</div>
      <p class="meta">${t('organizador.selecione_1a3_digitos_supersete')}</p>`;
    let ini = cfg.start, fim = cfg.start + cfg.universe - 1, cols = 10;
    if (cfg.universe === 100) { ini = 1; fim = 100; }
    else if (!cfg.hasTrevo && !cfg.americano) cols = cfg.universe <= 25 ? 5 : cfg.universe <= 31 ? 7 : 10;
    const nums = []; for (let k = ini; k <= fim; k++) { const v = cfg.universe === 100 ? k % 100 : k; nums.push(b(v, pad2(v), false)); }
    return html`
      <div class="vol-grade" style="--cols:${cols}">${nums}</div>
      ${cfg.hasTrevo ? html`<p class="vol-extra-rot trevo">${t('organizador.selecione_trevos_min_max', { min: cfg.trevosMin || 2, max: cfg.trevosMax || 6 })}</p>
        <div class="vol-extras">${Array.from({ length: cfg.trevosUniverse || 6 }, (_, i) => b(1000 + i + 1, String(i + 1), true, 'trevo'))}</div>` : ''}
      ${cfg.americano ? html`<p class="vol-extra-rot extra">${t('organizador.selecione_bola_extra', { nome: cfg.bolaExtraNome })} (1-${cfg.bolaExtraMax})</p>
        <div class="vol-extras">${Array.from({ length: cfg.bolaExtraMax }, (_, i) => b(1000 + i + 1, pad2(i + 1), true, 'extra'))}</div>` : ''}`;
  }

  _camposLoteria(esp) {
    const cfg = this.cfg, L = R();
    const mes = esp ? this.espMes : this.mes, time = esp ? this.espTime : this.time;
    return html`
      ${cfg.temMes ? html`<m3e-form-field variant="outlined"><label slot="label">${t('organizador.mes_da_sorte')}</label>
        <select id=${esp ? '' : 'ij-mes'} .value=${mes} @change=${e => { esp ? this.espMes = e.target.value : this.mes = e.target.value; this._att(); }}>
          <option value="">${t(this.palpite ? 'palpite.escolha_mes' : 'geral.aleatoria')}</option>
          ${L.MESES_PWA.map((m, i) => html`<option value=${String(i + 1)} ?selected=${mes === String(i + 1)}>${m}</option>`)}</select></m3e-form-field>` : ''}
      ${cfg.temTime ? html`<m3e-form-field variant="outlined"><label slot="label">${t('organizador.time_do_coracao')}</label>
        <select id=${esp ? '' : 'ij-time'} .value=${time} @change=${e => { esp ? this.espTime = e.target.value : this.time = e.target.value; this._att(); }}>
          <option value="">${t(this.palpite ? 'palpite.escolha_time' : 'geral.aleatoria')}</option>
          ${L.LA_TIMEMANIA_TIMES.map((n, i) => html`<option value=${String(i)} ?selected=${time === String(i)}>${n}</option>`)}</select></m3e-form-field>` : ''}
      <p class="rotulo-campo">${t('organizador.selecione_dezenas_cartao')}</p>
      <div class="volante">${this._grade(esp)}</div>`;
  }

  // ── Surpresinha / quantidade / teimosinha ──────────────────────────────────────────────────────
  async _surpPreencher() {
    const l = this.loteria;
    const r = await gerarSurpresinha(l, this.qtd || this.cfg.min, 1, this.motor, this.semente);
    if (this.motor === 'seed') this.semente = r.semente;
    if (!this.surp || this.loteria !== l || !r.jogos.length) return;
    this._aplicarJogo(r.jogos[0]);
  }
  _aplicarJogo(jg) { // cópia de _ijAplicarJogoSurp
    const cfg = this.cfg, set = new Set();
    if (cfg.superSete && jg.ssCols) jg.ssCols.forEach((cc, i) => cc.forEach(d => set.add(i * 10 + d)));
    else jg.numeros.forEach(n => set.add(n));
    if (cfg.hasTrevo && jg.trevos) jg.trevos.forEach(n => set.add(1000 + n));
    if (cfg.americano && jg.extras && jg.extras.extra != null) set.add(1000 + jg.extras.extra);
    this.sel = set;
    if (cfg.temMes && jg.extras && jg.extras.mes != null) this.mes = String(jg.extras.mes);
    if (cfg.temTime && jg.extras && jg.extras.time != null) this.time = String(jg.extras.time);
    this._att();
  }
  _qtdMudou(q) {
    this.qtd = q;
    if (this.surp) return this._surpPreencher();
    if (!this.cfg.superSete) { const main = [...this.sel].filter(v => v < 1000).sort((a, b) => a - b); main.slice(q).forEach(v => this.sel.delete(v)); }
    this._att();
  }

  _controles() {
    const cfg = this.cfg, L = R(), l = this.loteria, fixo = cfg.min === cfg.max;
    const temTeim = !!(cfg.teimosinha && cfg.teimosinha.length);
    const qs = []; for (let n = cfg.min; n <= cfg.max; n++) qs.push(n);
    const teims = temTeim ? L._teimosinhaOpcoes(l, this.teimTipo) : [];
    return html`
      <div class="ij-ctrl">
        <label class="ij-switch"><m3e-switch ?checked=${this.surp} @change=${e => { this.surp = e.target.checked; this._att(); if (this.surp) this._surpPreencher(); }}></m3e-switch>${t('ij.surpresinha')}</label>
        <div class="ij-linha">
          <m3e-form-field variant="outlined" class="cor-lot">
            <select ?disabled=${fixo} .value=${live(String(this.qtd))} @change=${e => this._qtdMudou(Number(e.target.value))}>
              ${qs.map(n => html`<option value=${n} ?selected=${n === this.qtd}>${t('ij.n_numeros', { n })}${cfg.superSete || cfg.fixo ? '' : ' · ' + L._bMoneyLot(l, L._custoApostaPWA(l, n, cfg.hasTrevo ? cfg.trevosMin : 0, null))}</option>`)}</select></m3e-form-field>
          ${temTeim ? html`<m3e-form-field variant="outlined"><label slot="label">${t('ij.teimosinha')}</label>
            <select .value=${live(String(this.teim))} @change=${e => { this.teim = Number(e.target.value); this._att(); }}>
              <option value="0">${t('ij.teimosinha')}</option>
              ${teims.map(n => html`<option value=${n} ?selected=${n === this.teim}>${t('ij.teimosinha')} · ${n} ${t('organizador.concursos_plural')} ${t('ij.seguidos')}</option>`)}</select></m3e-form-field>` : ''}
        </div>
        ${this.surp ? html`
          <div class="ij-surp">
            <m3e-form-field variant="outlined"><label slot="label">${t('ij.surp_qtd_jogos')}</label>
              <select @change=${e => { this.surpQtd = Number(e.target.value); }}>
                ${QTDS_SURPRESINHA.map(n => html`<option value=${n} ?selected=${n === this.surpQtd}>${t('ij.surp_n_jogos', { n })}</option>`)}</select></m3e-form-field>
            <m3e-form-field variant="outlined"><label slot="label">${t('ij.surp_motor')}</label>
              <select @change=${e => { this.motor = e.target.value; this._att(); this._surpPreencher(); }}>
                ${MOTORES.map(m => html`<option value=${m} ?selected=${m === this.motor}>${puro(t('organizador.modo_' + m))}</option>`)}</select></m3e-form-field>
            ${this.motor === 'seed' ? html`<m3e-form-field variant="outlined" class="largo"><label slot="label">${t('organizador.seed_placeholder')}</label>
              <input .value=${this.semente} @change=${e => { this.semente = e.target.value; this._surpPreencher(); }}></m3e-form-field>` : ''}
          </div>` : ''}
        ${temTeim ? html`<div class="ij-teim-tipo"><span class="meta">${t('ij.teimosinha_tipo')}:</span>
          ${['impressao', 'online'].map(v => html`<button type="button" class="pilula ${this.teimTipo === v ? 'on' : ''}" aria-pressed=${this.teimTipo === v ? 'true' : 'false'}
            @click=${() => { this.teimTipo = v; if (!L._teimosinhaOpcoes(l, v).includes(this.teim)) this.teim = 0; this._att(); }}>${t('ij.tipo_' + v)}</button>`)}</div>` : ''}
      </div>`;
  }

  // ── prévia e custo ────────────────────────────────────────────────────────────────────────────
  _bolas(r, esp) {
    const cfg = this.cfg;
    if (cfg.superSete) return html`<span class="bolas ss">${r.ssCols.map((c, i) => html`<span class="ss-col"><small>${i + 1}</small>${c.map(d => html`<span class="bola lot">${d}</span>`)}</span>`)}</span>`;
    const L = R(), ex = this._extras(esp), mes = esp ? this.espMes : this.mes, time = esp ? this.espTime : this.time;
    return html`<span class="bolas">${ordemVolante(this.loteria, r.numeros).map(n => html`<span class="bola lot">${pad2(n)}</span>`)}
      ${ex.length && cfg.hasTrevo ? html`<span class="meta">${t('jogo.trevo_abrev')}</span>${ex.map(n => html`<span class="bola trevo">${n}</span>`)}` : ''}
      ${ex.length && cfg.americano ? html`<span class="meta">+</span>${ex.map(n => html`<span class="bola extra">${pad2(n)}</span>`)}` : ''}
      ${cfg.temMes && mes ? html`<span class="tag neutra">${L.MESES_PWA[Number(mes) - 1]}</span>` : ''}
      ${cfg.temTime && time !== '' ? html`<span class="tag neutra">${L.LA_TIMEMANIA_TIMES[Number(time)]}</span>` : ''}</span>`;
  }
  _custoPrevia() {
    const L = R(), l = this.loteria, cfg = this.cfg, r = this._numeros(false);
    if (!r.numeros.length) return '';
    const nEx = cfg.hasTrevo ? this._extras(false).length : 0;
    let custo = L._custoApostaPWA(l, r.numeros.length, nEx, r.ssCols);
    const acima = L._ijAvisoAcimaInfo(l, r.numeros.length, nEx, r.ssCols);
    let esp = '';
    if (this.espelho) {
      const re = this._numeros(true);
      if (re.numeros.length) {
        custo += L._custoApostaPWA(l, re.numeros.length, cfg.hasTrevo ? this._extras(true).length : 0, re.ssCols);
        esp = html`<div class="ij-previa-linha"><m3e-icon name="flip" title=${sem(t('gerador.aposta_espelho'))}></m3e-icon>${this._bolas(re, true)}</div>`;
      }
    }
    const nT = this.teim > 1 ? this.teim : 1;
    return html`<div class="ij-previa">
      <div class="ij-previa-linha">${this._bolas(r, false)}</div>${esp}
      <p class="ij-custo">${t('organizador.custo_desta_aposta', { valor: L._bMoneyLot(l, custo) })}</p>
      ${nT > 1 ? html`<p class="meta">${t('ij.total_teimosinha', { n: nT, valor: L._bMoneyLot(l, custo * nT) })}</p>` : ''}
      ${acima ? html`<div class="faixa warn"><m3e-icon name="warning"></m3e-icon><span><b>${t('ij.aviso_titulo')}</b> ${L._ijAvisoAcimaTexto(l, acima)}</span></div>` : ''}
    </div>`;
  }

  // ── adicionar à lista (cópia de _ijAdicionar / _ijAdicionarUm) ────────────────────────────────
  async _adicionar() {
    if (!this.surp || this.surpQtd <= 1 || this.lote) return this._adicionarUm();
    this.lote = true; this._att();
    try {
      const l = this.loteria, teim = this.teim;
      const r = await gerarSurpresinha(l, this.qtd || this.cfg.min, this.surpQtd, this.motor, this.semente);
      if (this.motor === 'seed') this.semente = r.semente;
      for (const jg of r.jogos) {
        const antes = this.pendentes.length;
        this._aplicarJogo(jg); this.teim = teim;
        await this._adicionarUm(true);
        if (this.pendentes.length === antes) break; // validação falhou: a mensagem já está na tela
      }
    } finally { this.lote = false; this._att(); }
  }

  async _adicionarUm(emLote) {
    const L = R(), cfg = this.cfg, l = this.loteria;
    const falha = m => { this.erro = m; this._att(); };
    this.erro = '';
    if (!this.concurso) { const v = await concursoDoBolao(this.bolaoId, l); if (v.num) this.concurso = String(v.num); }
    let conc = parseInt(this.concurso, 10);
    if (!conc || conc <= 0) return falha(t('organizador.concurso_obrigatorio'));
    // edição especial (Mega da Virada…) fica alguns concursos à frente do vigente: não pergunta "usar o vigente?"
    const esp = await concursoDoBolao(this.bolaoId, l);
    const chk = esp.especial && conc === esp.num ? { realizado: false, distante: false } : await L._concursoJaRealizadoPWA(l, conc);
    if (chk.realizado) {
      if (!(await confirmar(t('organizador.concurso_ja_realizado_confirm', { concurso: conc, loteria: nomeLoteria(l), vigente: chk.vigente }), t('organizador.repetir_para_vigente'))))
        return falha(t('organizador.ajuste_concurso_bilhete'));
      conc = chk.vigente; this.concurso = String(conc);
    } else if (chk.distante) {
      if (!(await confirmar(t('organizador.concurso_distante_confirm', { concurso: conc, loteria: nomeLoteria(l), vigente: chk.vigente }), t('organizador.usar_vigente'))))
        return falha(t('organizador.ajuste_concurso_bilhete'));
      conc = chk.vigente; this.concurso = String(conc);
    }

    const montar = esp => { // devolve { numeros, trevos, extras } ou uma mensagem de erro (string)
      const r = this._numeros(esp), extras = { mes: null, time: null, extra: null, ssCols: null, teimosinhaConcursos: null };
      if (cfg.superSete) {
        if (r.colsVazias.length) return t(esp ? 'organizador.supersete_coluna_invalida_espelho' : 'organizador.supersete_coluna_invalida', { n: r.colsVazias[0] + 1 });
        if (r.numeros.length < 7 || r.numeros.length > 21) return t('organizador.quantidade_invalida', { min: 7, max: 21 });
        extras.ssCols = r.ssCols;
      } else {
        const v = L._validarDezenasPWA(r.numeros, cfg);
        if (!v.ok) return (esp ? t('organizador.numeros_espelho_invalidos') + ' ' : '') + v.msg;
        const mes = esp ? this.espMes : this.mes, time = esp ? this.espTime : this.time;
        if (cfg.temMes) extras.mes = mes ? parseInt(mes, 10) : null;
        if (cfg.temTime) extras.time = time !== '' ? parseInt(time, 10) : null;
        if (this.palpite && cfg.temMes && extras.mes == null) return t('palpite.mes_obrigatorio');
        if (this.palpite && cfg.temTime && extras.time == null) return t('palpite.time_obrigatorio');
        if (cfg.americano) {
          const bx = this._extras(esp);
          if (bx.length !== 1) return t('organizador.bola_extra_invalida', { max: cfg.bolaExtraMax });
          extras.extra = bx[0];
        }
      }
      let trevos = null;
      if (cfg.hasTrevo) {
        trevos = this._extras(esp);
        if (!(trevos.length >= cfg.trevosMin && trevos.length <= cfg.trevosMax)) return t('organizador.trevos_invalidos', { min: cfg.trevosMin, max: cfg.trevosMax });
      }
      return { numeros: r.numeros, trevos, extras };
    };
    const pri = montar(false); if (typeof pri === 'string') return falha(pri);
    let espelho = null;
    if (this.espelho) { const e = montar(true); if (typeof e === 'string') return falha(e); espelho = e; }

    const qtdConc = this.teim > 1 ? this.teim : 1, concursos = [];
    for (let i = 0; i < qtdConc; i++) concursos.push(conc + i);
    if (qtdConc > 1) {
      const cs = concursos.map(String);
      pri.extras.teimosinhaConcursos = cs; pri.extras.teimosinhaTipo = this.teimTipo;
      if (espelho) { espelho.extras.teimosinhaConcursos = cs; espelho.extras.teimosinhaTipo = this.teimTipo; }
    }
    const itens = concursos.map(c => { const it = { loteria: l, numeros: pri.numeros, trevos: pri.trevos, extras: pri.extras, concurso_ref: c }; if (espelho) it.espelho = espelho; return it; });
    const custoUnico = L._custoApostaPWA(l, pri.numeros.length, pri.trevos ? pri.trevos.length : 0, pri.extras.ssCols)
      + (espelho ? L._custoApostaPWA(l, espelho.numeros.length, espelho.trevos ? espelho.trevos.length : 0, espelho.extras.ssCols) : 0);
    this.pendentes = [...this.pendentes, { loteria: l, concursos, itens, custoUnico, qtd: itens.length * (espelho ? 2 : 1) }];
    if (!emLote) aviso(sem(t(this.palpite ? 'palpite.jogo_adicionado_lista' : 'organizador.jogo_adicionado_lista')));
    // como no ativo (_ijTrocarLoteria no fim de _ijAdicionarUm): limpa o concurso e recomeça o volante da mesma loteria,
    // com Surpresinha desligada, quantidade no mínimo e sem Teimosinha (no lote, _adicionar devolve a Teimosinha).
    this.surp = false;
    this._trocarLoteria(l);
    if (this.palpite) this._atualizarUso();
    this._att();
  }

  _remover(i) { this.pendentes = this.pendentes.filter((_, k) => k !== i); if (this.palpite) this._atualizarUso(); this._att(); }

  // ── limite por seção dos palpites (cópia de _ijAtualizarUso) ───────────────────────────────────
  async _atualizarUso() {
    if (!this.pendentes.length) { this.uso = null; this._att(); return; }
    try {
      const payload = this.pendentes.map(p => ({ loteria: p.loteria, concursos: p.concursos, custo_unico: p.custoUnico }));
      const r = await sb.rpc('rpc_palpites_uso', { p_bolao_id: this.bolaoId, p_novos: payload });
      this.usoErro = !!r.error; this.uso = r.error ? null : r.data;
    } catch (e) { this.usoErro = true; this.uso = null; }
    this._att();
  }
  _secaoRotulo(s) { const m = String(s.semana || '').match(/^(\d{4})-(\d{2})-(\d{2})$/); return t('palpite.secao_' + s.idx) + (m ? ' · ' + t('palpite.semana_de', { d: diaMes(m[3], m[2]) }) : ''); }
  _limiteMsg(s, limite) { return t('palpite.limite_atingido_msg', { secao: this._secaoRotulo(s), limite: moeda(limite), usado: moeda(s.usado), novo: moeda(s.novo) }); }
  _excedeu() { const u = this.uso; return !!(u && u.limite != null && (u.secoes || []).some(x => Number(x.novo) > 0 && Number(x.usado) + Number(x.novo) > Number(u.limite))); }

  // ── enviar palpites / vincular jogos ──────────────────────────────────────────────────────────
  async _enviar() {
    if (!this.pendentes.length || this.enviando) return;
    this.erroVinc = '';
    if (this.palpite) {
      const L = R(), acima = [];
      this.pendentes.forEach(p => { const it = p.itens[0]; const inf = L._ijAvisoAcimaInfo(p.loteria, (it.numeros || []).length, (it.trevos || []).length, it.extras && it.extras.ssCols); if (inf) acima.push(nomeLoteria(p.loteria) + ': ' + L._ijAvisoAcimaTexto(p.loteria, inf)); });
      if (acima.length && !(await confirmar(acima.join('\n\n') + '\n\n' + t('ij.enviar_mesmo_assim'), t('ij.enviar_assim_btn')))) return;
    }
    this.enviando = true; this._att();
    const pend = this.pendentes.slice();
    try {
      if (this.palpite) {
        const payload = pend.map(p => ({ loteria: p.loteria, concursos: p.concursos, itens: p.itens, custo_unico: p.custoUnico }));
        const { error } = await sb.rpc('rpc_enviar_palpites', { p_bolao_id: this.bolaoId, p_palpites: payload });
        if (error) throw error;
        aviso(t('palpite.enviado_toast'));
        this._carregarMeus();
      } else {
        const { data: { user } } = await sb.auth.getUser();
        if (!user) { aviso(t('geral.sessao_expirada')); return; }
        const todos = []; let esperada = 0;
        pend.forEach(p => { p.itens.forEach(it => todos.push(Object.assign({}, it, { extras: Object.assign({}, it.extras, { aguarda_bilhete: true }) }))); esperada += p.qtd; }); // custo só entra com o bilhete
        const { data, error } = await sb.rpc('rpc_vincular_jogos_bolao', { p_jogos: todos, p_bolao_id: this.bolaoId });
        if (error) throw error;
        await garantirAguardaBilhete(data);
        const recebida = (data || []).length;
        aviso(recebida < esperada ? t('organizador.jogo_ja_existia_parcial', { n: esperada - recebida }) : t('organizador.jogos_vinculados'));
        for (const p of pend) for (const c of p.concursos) await this._upsertRodada(p.loteria, c, user.id);
      }
      this.sessao = [...pend.map(p => ({ loteria: p.loteria, concursos: p.concursos, custo: p.custoUnico * p.concursos.length })).reverse(), ...this.sessao];
      this.pendentes = []; this.uso = null;
    } catch (e) {
      const msg = String(e.message || '');
      const lim = msg.match(/^LIMITE_PALPITES\|([^|]*)\|(\d)\|([^|]*)\|([^|]*)\|(.*)$/);
      if (this.palpite && msg.includes('PALPITES_DESATIVADOS')) this.erroVinc = t('palpite.desativado');
      else if (this.palpite && lim) this.erroVinc = this._limiteMsg({ semana: lim[1], idx: lim[2], usado: lim[4], novo: lim[5] }, lim[3]);
      else this.erroVinc = t(this.palpite ? 'palpite.erro_enviar' : 'organizador.erro_adicionar_jogo', { msg });
    } finally { this.enviando = false; this._att(); }
  }

  async _upsertRodada(loteria, concursoRef, userId) { // cópia de _ijUpsertCustoRodada com custo novo 0
    const { data: ex } = await sb.from('bolao_concursos').select('id,custo').eq('bolao_id', this.bolaoId).eq('concurso_ref', concursoRef).eq('loteria', loteria).maybeSingle();
    const custo = ex ? Number(ex.custo || 0) : 0;
    const { data: b } = await sb.from('boloes').select('semana_inicio,semana_fim').eq('id', this.bolaoId).maybeSingle();
    const semana = b && b.semana_inicio && b.semana_fim ? b.semana_inicio + ' a ' + b.semana_fim : null;
    await sb.from('bolao_concursos').upsert({ bolao_id: this.bolaoId, user_id: userId, concurso_ref: concursoRef, loteria, custo, jogos_avisados_em: null, semana },
      { onConflict: 'bolao_id,concurso_ref,loteria' });
  }

  async _carregarMeus() {
    const r = await sb.from('palpites').select('id,loteria,concursos,status,motivo_recusa,criado_em').eq('bolao_id', this.bolaoId).order('criado_em', { ascending: false }).limit(20);
    this.meus = (r && r.data) || []; this._att();
  }
  _alternarMeus() { this.meusMin = !this.meusMin; try { localStorage.setItem('la_meus_palpites_min', this.meusMin ? '1' : '0'); } catch (e) {} this._att(); }

  async _voltar() {
    if (this.pendentes.length && !(await confirmar(t(this.palpite ? 'palpite.sair_pendentes' : 'organizador.sair_com_jogos_pendentes'), t('geral.sair')))) return;
    this.pendentes = [];
    ir('/bolao/' + this.bolaoId);
  }

  render() {
    if (!this._pronto) return html`<div class="centro"><m3e-loading-indicator aria-label=${t('geral.carregando_pontos')}></m3e-loading-indicator></div>`;
    const L = R(), cfg = this.cfg, p = this.palpite, total = this.pendentes.reduce((a, x) => a + x.custoUnico * x.concursos.length, 0);
    const u = this.uso, exc = this._excedeu();
    return html`
      <div class="tela ij" style=${estiloLot(this.loteria)}>
        <header class="cabeca">
          <m3e-icon-button aria-label=${t('geral.voltar')} @click=${() => this._voltar()}><m3e-icon name="arrow_back"></m3e-icon></m3e-icon-button>
          ${iconeCab(p ? 'mail' : 'edit_note')}<div class="cabeca-txt"><h1>${sem(t(p ? 'palpite.titulo' : 'organizador.inserir_jogos_titulo'))}</h1><p class="meta">${this.nome || ''}</p>
            ${this.saldo != null ? html`<p class="meta">${sem(t('organizador.aj_saldo'))} <b class=${this.saldo > 0 ? 'ok' : 'warn'}>${R()._bMoney(Math.max(0, this.saldo))}</b></p>` : ''}</div>
        </header>

        <div class="solto ij-colunas"><div class="solto ij-col">
        ${!p ? html`<section class="painel ij-foto"><p class="meta">${t('organizador.foto_bilhete_atalho_desc')}</p>
          <button type="button" class="la-btn" @click=${() => ir('/bolao/' + this.bolaoId + '/bilhete')}><m3e-icon name="photo_camera"></m3e-icon>${sem(t('organizador.foto_bilhete_atalho_btn'))}</button></section>` : ''}

        <section class="painel ij-form">
          <p class="meta">${t(p ? 'palpite.desc' : 'organizador.inserir_jogos_desc')}</p>
          <div class="ij-linha">
            <m3e-form-field variant="outlined"><label slot="label">${t('organizador.selecione_loteria')}</label>
              <select id="ij-loteria" .value=${live(this.loteria)} @change=${e => this._trocarLoteria(e.target.value)}>
                ${Object.keys(L.LOTERIA_CFG_PWA).map(l => html`<option value=${l} ?selected=${l === this.loteria}>${L.loterianome(l)}</option>`)}</select></m3e-form-field>
            <m3e-form-field variant="outlined"><label slot="label">${t('organizador.numero_concurso')}</label>
              <input type="number" inputmode="numeric" .value=${this.concurso} @input=${e => { this.concurso = e.target.value; }}></m3e-form-field>
          </div>
          ${this._controles()}
          ${this._camposLoteria(false)}
          <label class="ij-check"><m3e-checkbox ?checked=${this.espelho} @change=${e => { this.espelho = e.target.checked; this.selEsp = new Set(); this.espMes = ''; this.espTime = ''; this._att(); }}></m3e-checkbox>
            <m3e-icon name="flip"></m3e-icon>${sem(t('gerador.aposta_espelho'))}</label>
          ${this.espelho ? html`<div class="ij-espelho"><p class="rotulo-campo">${t('organizador.numeros_do_espelho')}</p>${this._camposLoteria(true)}</div>` : ''}
          ${this._custoPrevia()}
          <button type="button" class="la-btn ouro" ?disabled=${this.lote} @click=${() => this._adicionar()}><m3e-icon name="add"></m3e-icon>${sem(t('organizador.adicionar_jogo'))}</button>
          ${this.erro ? html`<div class="erro" role="alert"><span>${sem(this.erro)}</span></div>` : ''}
        </section></div>
        <div class="solto ij-col ij-listas">

        <section class="painel">
          <h2>${sem(t(p ? 'palpite.lista_pendentes_titulo' : 'organizador.jogos_para_vincular_titulo'))}</h2>
          ${!this.pendentes.length ? html`<p class="meta">${sem(t(p ? 'palpite.nenhum_para_enviar' : 'organizador.nenhum_jogo_para_vincular'))}</p>` : html`
            <ul class="ij-lista">${this.pendentes.map((x, i) => html`<li><span>${nomeLoteria(x.loteria)} · ${rotuloConc(x.concursos)}</span>
              <b>${moeda(x.custoUnico * x.concursos.length)}</b>
              <m3e-icon-button aria-label=${t('geral.remover')} @click=${() => this._remover(i)}><m3e-icon name="close"></m3e-icon></m3e-icon-button></li>`)}</ul>
            ${p ? html`<dl class="linhas ij-uso">
              <dt><b>${t('palpite.total_lista')}</b></dt><dd>${moeda(total)}</dd>
              ${u && u.limite == null ? html`<dt>${t('palpite.limite_titulo')}</dt><dd>${t('palpite.limite_nao_definido')}</dd>` : ''}
              ${u && u.limite != null ? html`<dt>${t('palpite.limite_titulo')}</dt><dd>${moeda(u.limite)}</dd>` : ''}
            </dl>
            ${this.usoErro ? html`<p class="meta aviso-txt">${t('palpite.limite_erro')}</p>` : ''}
            ${u && u.limite != null ? (u.secoes || []).filter(x => Number(x.novo) > 0).map(x => {
              const tot = Number(x.usado) + Number(x.novo), e = tot > Number(u.limite);
              return html`<p class="meta ${e ? 'erro-txt' : ''}">${this._secaoRotulo(x)}: ${moeda(x.usado)} + ${moeda(x.novo)} = ${moeda(tot)} / ${moeda(u.limite)}</p>
                ${e ? html`<div class="erro" role="alert"><span>${this._limiteMsg(x, u.limite)}</span></div>` : ''}`;
            }) : ''}` : ''}
            <button type="button" class="la-btn ouro" ?disabled=${this.enviando || exc} @click=${() => this._enviar()}>
              <m3e-icon name=${p ? 'send' : 'link'}></m3e-icon>${sem(t(p ? 'palpite.enviar_btn_n' : 'organizador.vincular_btn_n', { n: this.pendentes.length }))}</button>`}
          ${this.erroVinc ? html`<div class="erro" role="alert"><span>${this.erroVinc}</span></div>` : ''}
        </section>

        <section class="painel">
          <h2>${sem(t(p ? 'palpite.lista_enviados_titulo' : 'organizador.jogos_vinculados_agora_titulo'))}</h2>
          ${!this.sessao.length ? html`<p class="meta">${sem(t(p ? 'palpite.nenhum_enviado_visita' : 'organizador.nenhum_jogo_vinculado_visita'))}</p>` : html`
            <ul class="ij-lista">${this.sessao.map(x => html`<li><span>${nomeLoteria(x.loteria)} · ${rotuloConc(x.concursos)}</span><b>${L._bMoneyLot(x.loteria, x.custo)}</b></li>`)}</ul>`}
        </section>

        ${p ? html`<section class="painel">
          <div class="bloco-cab"><h2>${t('palpite.meus_titulo')}</h2>
            <button type="button" class="la-btn" aria-expanded=${this.meusMin ? 'false' : 'true'} @click=${() => this._alternarMeus()}>${t(this.meusMin ? 'palpite.expandir' : 'palpite.minimizar')}</button></div>
          ${this.meusMin ? '' : this.meus == null ? html`<m3e-loading-indicator></m3e-loading-indicator>` : !this.meus.length ? html`<p class="meta">${t('palpite.nenhum_meu')}</p>` : html`
            <ul class="ij-lista">${this.meus.map(x => html`<li><span>${nomeLoteria(x.loteria)} · ${rotuloConc(x.concursos)}
                ${x.status === 'recusado' && x.motivo_recusa ? html`<small class="meta">${x.motivo_recusa}</small>` : ''}</span>
              <span class="tag ${x.status === 'vinculado' ? 'ok' : x.status === 'recusado' ? 'erro' : 'warn'}">${t('palpite.status_' + x.status)}</span></li>`)}</ul>`}
        </section>` : ''}</div></div>
      </div>`;
  }
}
customElements.define('la-adicionar-jogos', LaAdicionarJogos);
