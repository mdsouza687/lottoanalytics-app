import { LitElement, html } from 'lit';
import { t } from '../lib/i18n.js';
import { sb } from '../lib/supabase.js';
import { ir } from '../lib/rotas.js';
import { aviso } from '../lib/avisos.js';
import { puro } from '../lib/texto.js';
import { nomeLoteria, ordemVolante } from '../lib/loterias.js';
import { regras } from '../lib/jogos.js';
import { abrirGrupoWhatsapp } from '../lib/whatsapp.js';
import { iconeCab } from '../lib/cabecalho.js';
import { colunas } from '../lib/colunas.js';

// Avisar participantes (renderAvisarParticipantesOrganizador do app ativo): junta o que ainda não foi avisado —
// jogos novos (avisado_em vazio), bilhetes novos (notificado_em vazio) e quem enviou os jogos vindos de
// palpite —, sugere a mensagem, manda o push para o bolão e marca tudo como avisado. Abaixo, "Enviar pelo WhatsApp"
// (todos ou só quem não pagou), que abre o wa.me com a mensagem pronta para cada um, ou uma vez só, para um grupo.
const sem = s => puro(String(s || '').replace(/<[^>]+>/g, '')).trim();

// O celular descarta a notificação com mais de 4 KB e ninguém recebe: a lista para antes disso e o resto vira "e mais N".
const LIMITE_AVISO = 3500;
const inteiro = s => s.split(' ').join(String.fromCharCode(160)); // espaço que não quebra: o trecho não se divide no fim da linha
const peso = s => new TextEncoder().encode(JSON.stringify(s)).length;
// O servidor devolve no máximo 1.000 linhas por vez; um bolão grande pode ter mais do que isso por avisar.
async function todas(consulta) {
  const linhas = [];
  for (;;) {
    const { data, error } = await consulta().range(linhas.length, linhas.length + 999);
    if (error) return { error };
    linhas.push(...data);
    if (data.length < 1000) return { data: linhas };
  }
}
// Lista dos jogos novos para o aviso (pedido de 15/12/2026: o aviso traz loterias, concursos e os jogos):
// "Mega-Sena — concurso 3097" e, embaixo, cada jogo; a mesma aposta em vários concursos (teimosinha) aparece uma vez,
// com todos os concursos. Trevos, mês da sorte e time do coração entram junto (também premiam).
function listaJogos(jogos, L, antes) {
  const dois = n => String(n).padStart(2, '0');
  const porLot = {}, vezes = {};
  for (const j of jogos) {
    const e = j.extras || {};
    // Super Sete: a ordem das colunas é o próprio jogo, não pode ordenar
    let txt = j.loteria === 'supersete' ? (e.ssCols || (j.numeros || []).map(n => [n])).map(c => c.join(',')).join(' ')
      : ordemVolante(j.loteria, (j.numeros || []).slice().sort((a, b) => a - b)).map(dois).join(' ');
    if (j.trevos && j.trevos.length) txt += ' + ' + t('jogo.trevo_abrev') + ' ' + j.trevos.map(dois).join(' ');
    if (e.mes != null && L && L.MESES_PWA) txt += ' + ' + (L.MESES_PWA[e.mes - 1] || e.mes);
    if (e.time != null && L && L.LA_TIMEMANIA_TIMES) txt += ' + ' + (L.LA_TIMEMANIA_TIMES[e.time] || e.time);
    if (e.extra != null) txt += ' + ' + dois(e.extra);
    const lot = (porLot[j.loteria] = porLot[j.loteria] || {});
    // a mesma aposta duas vezes no mesmo concurso são dois jogos: aparece duas vezes
    const rep = j.loteria + '|' + j.concurso_ref + '|' + txt, chave = txt + '|' + (vezes[rep] = (vezes[rep] || 0) + 1);
    (lot[chave] = lot[chave] || new Set()).add(Number(j.concurso_ref));
  }
  const linhas = []; // [texto, quantos jogos a linha traz]
  for (const [l, apostas] of Object.entries(porLot)) {
    // agrupa por conjunto de concursos: "concurso 3097" ou "concursos 3097, 3098 e 3099"
    const porConc = {};
    for (const [txt, cs] of Object.entries(apostas)) { const k = [...cs].sort((a, b) => a - b).join(','); (porConc[k] = porConc[k] || []).push(txt.split('|')[0]); }
    for (const [k, lista] of Object.entries(porConc)) {
      const cs = k.split(',');
      linhas.push(['', 0], [nomeLoteria(l) + ' — ' + (cs.length > 1 ? t('v7.aviso.concursos', { lista: juntarNomes(cs) }) : t('v7.aviso.concurso', { n: cs[0] })) + (lista.length > 1 ? ' (' + inteiro(t('v7.aviso.n_jogos', { n: lista.length })) + ')' : ''), 0], ...emColunas(lista));
    }
  }
  let total = peso(antes) + 120, n = 0; // 120: a linha "e mais N"
  while (n < linhas.length && (total += peso(linhas[n][0])) <= LIMITE_AVISO) n++;
  const resto = linhas.slice(n).reduce((a, x) => a + x[1], 0);
  while (resto && n && !linhas[n - 1][1]) n--; // não deixa um título sem nenhum jogo embaixo
  return linhas.slice(0, n).map(x => x[0]).concat(resto ? ['', t('v7.aviso.mais', { n: resto })] : []).join('\n').trim();
}
// Duas colunas (pedido de 27/12/2026), só para apostas curtas e do mesmo tamanho; as longas, ou com mês, time e trevos,
// seguem uma por linha. Cada jogo fica inteiro: em tela estreita, um vai para baixo do outro.
function emColunas(lista) {
  if (lista.length < 4 || lista.some(x => x.length !== lista[0].length || x.length > 23)) return lista.map((x, i) => [(i + 1) + ') ' + x, 1]);
  const linhas = [];
  for (let i = 0; i < lista.length; i += 2) { const par = lista.slice(i, i + 2); linhas.push([par.map(inteiro).join('    '), par.length]); }
  return linhas;
}
function juntarNomes(n) { const e = t('organizador.aviso_e'); return n.length < 2 ? (n[0] || '') : n.slice(0, -1).join(', ') + e + n[n.length - 1]; }
// Autores dos palpites vinculados DEPOIS do último aviso que tocam algum concurso pendente (_avisoAutoresPalpite).
function autoresPalpite(pend, palpites, ultimo) {
  const chave = {}; (pend || []).forEach(j => { chave[j.loteria + '|' + String(j.concurso_ref)] = 1; });
  const nomes = [], vistos = {};
  (palpites || []).forEach(p => {
    if (ultimo && p.analisado_em && new Date(p.analisado_em) <= new Date(ultimo)) return;
    const toca = (p.concursos || []).some(c => chave[p.loteria + '|' + String(c)]);
    const n = String(p.autor_nome || '').trim();
    if (toca && n && !vistos[n.toLowerCase()]) { vistos[n.toLowerCase()] = 1; nomes.push(n); }
  });
  return nomes;
}
// Número para o wa.me (_waNumeroAdminPWA): +DDI mantém; EUA/Canadá (1 + DDD de 3 + 7); senão Brasil (55).
function numeroWhats(raw) {
  const s = String(raw || '').trim(), d = s.replace(/\D/g, '');
  if (s.charAt(0) === '+') return d;
  if (d.length === 11 && d.charAt(0) === '1' && d.charAt(2) !== '9') return d;
  return d.length <= 11 ? '55' + d : d;
}
const abrirWhats = (num, msg) => window.open('https://wa.me/' + numeroWhats(num) + '?text=' + encodeURIComponent(msg), '_blank', 'noopener');

class LaAvisarParticipantes extends LitElement {
  static properties = { bolaoId: { type: String, attribute: 'bolao-id' }, _v: { state: true } };
  createRenderRoot() { return this; }
  constructor() { super(); this._v = 0; this.d = null; this.erro = ''; this.titulo = ''; this.corpo = ''; this.waModo = 'bolao'; this.waCorpo = ''; this.waDest = null; this.waCarregando = false; this.enviando = false; }
  _att() { this._v++; }
  connectedCallback() { super.connectedCallback(); this._carregar(); }

  async _carregar() {
    const id = this.bolaoId;
    const L = await regras().catch(() => null);
    const [rJ, rB, rP, rU, rNome] = await Promise.all([
      // só o que ainda não foi avisado (27/12/2026): cada jogo guarda em avisado_em quando entrou em um aviso; a Aposta espelho
      // também é jogo do bolão. A marca da rodada não serve: ela volta a ficar vazia a cada jogo novo e trazia os antigos junto
      todas(() => sb.from('jogos').select('id,loteria,concurso_ref,numeros,trevos,extras').eq('bolao_id', id).eq('status', 'ativo').is('deleted_at', null).is('avisado_em', null).order('created_at').order('id')),
      todas(() => sb.from('bolao_bilhetes').select('id').eq('bolao_id', id).is('notificado_em', null).order('id')),
      sb.from('palpites').select('autor_nome,loteria,concursos,analisado_em').eq('bolao_id', id).eq('status', 'vinculado'),
      sb.from('jogos').select('avisado_em').eq('bolao_id', id).not('avisado_em', 'is', null).order('avisado_em', { ascending: false }).limit(1),
      sb.from('boloes').select('nome').eq('id', id).maybeSingle()
    ]);
    this.nome = rNome.data && rNome.data.nome;
    if (rJ.error || rB.error) { this.d = { falha: sem(t('organizador.erro_carregar_pendencias', { msg: (rJ.error || rB.error).message })) }; this._att(); return; }
    const jN = rJ.data || [], bN = rB.data || [];
    this.d = { jogosIds: jN.map(j => j.id), bilhetesIds: bN.map(b => b.id), nada: !jN.length && !bN.length };
    if (!this.d.nada) {
      const partes = [];
      if (jN.length) {
        const por = {}; jN.forEach(j => { (por[j.loteria] = por[j.loteria] || new Set()).add(j.concurso_ref); });
        Object.keys(por).forEach(l => partes.push(nomeLoteria(l) + ' (#' + [...por[l]].sort((a, b) => a - b).join(', #') + ')'));
      }
      const autores = jN.length && rP && !rP.error ? autoresPalpite(jN, rP.data, rU && !rU.error && rU.data && rU.data[0] ? rU.data[0].avisado_em : null) : [];
      if (autores.length) partes.push(t('organizador.aviso_jogos_de_palpite', { nomes: juntarNomes(autores) }));
      if (bN.length) partes.push(bN.length + ' ' + (bN.length > 1 ? t('organizador.bilhetes_novos') : t('organizador.bilhete_novo')));
      this.titulo = '🔔 ' + t('boloes.aviso_organizador');
      this.corpo = sem(t('organizador.corpo_aviso_sugerido', { lista: partes.join(', ') }));
      // os jogos novos, com os números
      if (jN.length) { const abre = this.corpo + '\n\n' + t('v7.aviso.jogos_adicionados') + '\n'; this.corpo = abre + listaJogos(jN, L, this.titulo + abre); }
      // no WhatsApp não há título: a mensagem começa com o nome do bolão, como em Enviar mensagem
      this.waCorpo = (this.nome ? sem(t('boloes.bolao_informa', { nome: this.nome })) + '\n\n' : '') + this.corpo;
    }
    this._att();
  }

  async _enviar() {
    if (this.enviando) return;
    const titulo = this.titulo.trim(), corpo = this.corpo.trim();
    this.erro = '';
    if (!titulo || !corpo) { this.erro = sem(t('boloes.preencha_titulo_mensagem')); this._att(); return; }
    this.enviando = true; this._att();
    try {
      // o servidor envia e marca de uma vez: se o envio falhar nada fica marcado, e o que saiu não volta no próximo aviso
      const { error } = await sb.rpc('rpc_avisar_novidades', { p_bolao_id: this.bolaoId, p_titulo: titulo, p_corpo: corpo, p_jogos: this.d.jogosIds, p_bilhetes: this.d.bilhetesIds });
      if (error) throw error;
      aviso('✓ ' + sem(t('organizador.aviso_enviado')));
      ir('/organizador/bolao/' + this.bolaoId);
    } catch (e) { this.erro = sem(t('geral.erro_enviar', { msg: e.message })); }
    finally { this.enviando = false; this._att(); }
  }

  async _whats() {
    const msg = this.waCorpo.trim();
    if (!msg) { aviso(sem(t('whats.escreva'))); return; }
    this.waCarregando = true; this.waDest = null; this.waErro = ''; this._att();
    try {
      const { data, error } = await sb.rpc('rpc_admin_listar_whatsapp_mensagem', { p_modo: this.waModo, p_bolao_id: this.bolaoId, p_participante_user_id: null });
      if (error) throw error;
      const dest = data || [];
      if (!dest.length) aviso(sem(t('whats.nenhum')));
      else if (dest.length === 1) abrirWhats(dest[0].whatsapp, msg);
      else { this.waDest = dest; this.waMsg = msg; }
    } catch (e) { this.waErro = sem(t('geral.erro_enviar', { msg: e.message })); }
    this.waCarregando = false; this._att();
  }

  // Para um grupo (pedido de 27/12/2026). Só quando a mensagem é para todos: a cobrança de quem não pagou exporia as pessoas.
  _grupo() {
    const msg = this.waCorpo.trim();
    if (!msg) { aviso(sem(t('whats.escreva'))); return; }
    abrirGrupoWhatsapp(msg);
  }

  render() {
    const d = this.d, comGrupo = this.waModo === 'bolao';
    const cab = html`<header class="cabeca">
      <m3e-icon-button aria-label=${t('geral.voltar')} @click=${() => ir('/organizador/bolao/' + this.bolaoId)}><m3e-icon name="arrow_back"></m3e-icon></m3e-icon-button>
      ${iconeCab('notifications_active')}<div class="cabeca-txt"><h1>${sem(t('organizador.avisar_participantes_titulo'))}</h1>${this.nome ? html`<p class="meta">${this.nome}</p>` : ''}</div></header>`;
    if (!d) return html`<div class="centro"><m3e-loading-indicator aria-label=${t('geral.carregando_pontos')}></m3e-loading-indicator></div>`;
    if (d.falha) return html`<div class="tela">${cab}<div class="erro" role="alert"><span>${d.falha}</span></div></div>`;
    return html`
      <div class="tela avisar">
        ${cab}
        <div class="solto em-colunas" style=${colunas(2, 2)}>
        <section class="painel">
          <p class="meta">${sem(t('organizador.avisar_participantes_desc'))}</p>
          ${d.nada ? html`<div class="vazio"><m3e-icon name="info"></m3e-icon><span>${sem(t('organizador.nada_novo_para_avisar'))}</span></div>` : html`
            <m3e-form-field variant="outlined"><label slot="label">${sem(t('boloes.titulo'))}</label>
              <input .value=${this.titulo} @input=${e => { this.titulo = e.target.value; }}></m3e-form-field>
            <m3e-form-field variant="outlined"><label slot="label">${sem(t('boloes.mensagem'))}</label>
              <textarea class="cresce" rows="4" .value=${this.corpo} @input=${e => { this.corpo = e.target.value; }}></textarea></m3e-form-field>
            ${this.erro ? html`<div class="erro" role="alert"><span>${this.erro}</span></div>` : ''}
            <button type="button" class="la-btn ouro" ?disabled=${this.enviando} @click=${() => this._enviar()}><m3e-icon name="notifications_active"></m3e-icon>${sem(t('organizador.enviar_aviso'))}</button>`}
        </section>
        <section class="painel">
          <h2><m3e-icon name="chat"></m3e-icon>${sem(t('whats.titulo'))}</h2>
          <p class="meta">${sem(t(comGrupo ? 'v7.whats.desc' : 'whats.desc'))}</p>
          <m3e-form-field variant="outlined"><label slot="label">${sem(t('whats.para'))}</label>
            <select .value=${this.waModo} @change=${e => { this.waModo = e.target.value; this._att(); }}>
              <option value="bolao">${sem(t('whats.todos'))}</option><option value="bolao_pendentes">${sem(t('whats.pendentes'))}</option></select></m3e-form-field>
          <m3e-form-field variant="outlined"><label slot="label">${sem(t('boloes.mensagem'))}</label>
            <textarea class="cresce" rows="4" .value=${this.waCorpo} @input=${e => { this.waCorpo = e.target.value; }}></textarea></m3e-form-field>
          <div class="par-whats">
            <button type="button" class="la-btn" ?disabled=${this.waCarregando} @click=${() => this._whats()}><m3e-icon name="chat"></m3e-icon>${sem(t('whats.abrir'))}</button>
            ${comGrupo ? html`<button type="button" class="la-btn" @click=${() => this._grupo()}><m3e-icon name="groups"></m3e-icon>${sem(t('v7.whats.grupo'))}</button>` : ''}
          </div>
          ${this.waCarregando ? html`<m3e-loading-indicator></m3e-loading-indicator>` : ''}
          ${this.waErro ? html`<div class="erro" role="alert"><span>${this.waErro}</span></div>` : ''}
          ${this.waDest ? html`<p class="rotulo-campo">${sem(t('whats.um_por_um', { n: this.waDest.length }))}</p>
            <ul class="lista-whats">${this.waDest.map(p => html`<li><span>${p.nome || p.whatsapp}</span>
              <button type="button" class="la-btn" @click=${() => abrirWhats(p.whatsapp, this.waMsg)}><m3e-icon name="chat"></m3e-icon>${sem(t('whats.abrir_conversa'))}</button></li>`)}</ul>` : ''}
        </section></div>
      </div>`;
  }
}
customElements.define('la-avisar-participantes', LaAvisarParticipantes);
