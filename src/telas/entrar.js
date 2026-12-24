import { LitElement, html } from 'lit';
import { mqLargura } from '../lib/escala.js';
import { t, idiomaAtual } from '../lib/i18n.js';
import { sb, rpc, ERRO_LINK } from '../lib/supabase.js';
import { aviso, confirmar } from '../lib/avisos.js';
import { temConviteLink, resolverConviteLink } from '../lib/convites.js';
import { CHAVE_AVISO } from '../lib/inatividade.js';
import { concluirCadastroPendente } from '../lib/cadastro-pendente.js';
import { SITE, EMAIL_SUPORTE, noIdioma } from '../lib/site.js';
import { sair, fimRecuperacao } from '../lib/sessao.js';
import { emailValido, whatsappValido, cpfValido, sugerirDominio, mascaraCpf, mascaraPix, mascaraTelefone } from '../lib/formularios.js';
import { PAISES, ORDEM_PAISES, ESTADOS_US, paisDoIdioma, documentoValido, ultimosDoDocumento, maiorDeIdade, whatsappDoPais, whatsappDoPaisValido } from '../lib/paises.js';
import '../componentes/seletor-idioma.js';
import '../componentes/vitrine.js';
import { topoAcesso, rodapeAcesso, cartaoAcesso } from '../componentes/acesso.js';

const LARGA = mqLargura(1000); // largura efetiva (desconta o zoom automático do celular)
function irDestinoPendente() {
  try { const d = sessionStorage.getItem('la7_apos_login'); if (d) { sessionStorage.removeItem('la7_apos_login'); location.hash = '#' + d; } } catch (e) { /* ok */ }
}

// Tela de abertura, com tudo o que a atual tem:
// idioma no topo · ícone e marca · frase · prêmios recebidos · aviso de convite ·
// Entrar | Criar Conta · e-mail · senha (mostrar) · [criar: nome, WhatsApp, CPF obrigatório, PIX opcional] ·
// Esqueci minha senha (pedido ao admin por WhatsApp) · troca de senha pelo link do admin (?trocarSenha=) · versão.
const TOKEN_SENHA = new URLSearchParams(location.search).get('trocarSenha');
// Regra de senha do Figma (16/12/2026): pelo menos 8 caracteres, com letras e números
const SENHA_OK = s => s.length >= 8 && /[A-Za-z]/.test(s) && /\d/.test(s);

// Traduz o erro de um pedido que ENVIA e-mail (cadastro, nova senha, reenvio) numa mensagem clara. O Supabase devolve coisas como "HTTP 504"
// (servidor de e-mail lento ou fora do ar), "Error sending recovery email" ou "unexpected_failure": o usuário comum não entende nada disso.
function msgEmailErro(error) {
  const txt = (error.code || '') + ' ' + (error.message || '');
  if (!navigator.onLine || /failed to fetch|networkerror|load failed/i.test(txt)) return t('v7.auth.sem_rede');
  if (/rate.?limit|over_email_send/i.test(txt)) return t('v7.auth.limite_email');
  if (error.status >= 500 || /sending.*e-?mail|unexpected_failure|request_timeout|HTTP 5\d\d|gateway|timed? ?out/i.test(txt)) return t('v7.auth.erro_envio_email');
  return error.message;
}

class LaEntrar extends LitElement {
  static properties = { _land: { state: true }, _modo: { state: true }, _msg: { state: true }, _ok: { state: true }, _enviando: { state: true }, _ver: { state: true }, _pixTipo: { state: true }, _pais: { state: true }, _docTipo: { state: true }, _confirmar: { state: true }, _recup: { state: true } };
  createRenderRoot() { return this; }
  constructor() {
    super(); this._land = TOKEN_SENHA ? 'entrar' : 'inicio'; this._modo = TOKEN_SENHA ? 'trocar' : 'entrar'; this._pixTipo = 'cpf'; this._ver = {}; this._pais = paisDoIdioma(); this._docTipo = (PAISES[this._pais].docs[0] || { id: 'cpf' }).id;
    // Saiu por 30 min sem uso: avisa na tela de entrada (como o app ativo)
    try { if (sessionStorage.getItem(CHAVE_AVISO)) { sessionStorage.removeItem(CHAVE_AVISO); this._msg = t('auth.sessao_inatividade'); } } catch (e) {}
    if (this._msg || temConviteLink()) this._land = 'entrar'; // quem veio por convite ou foi desconectado já vê o cartão de entrada
  }

  // leva o foco ao cartão de entrada (botões "Entrar" e "Criar conta gratuita" do cabeçalho e do texto principal)
  _irAoCartao() {
    this.updateComplete.then(() => { const c = this.querySelector('#land-login'); if (c) c.scrollIntoView({ behavior: 'smooth', block: 'center' }); setTimeout(() => { const i = this.querySelector('#land-login input'); if (i) i.focus({ preventScroll: true }); }, 350); });
  }
  _mudar(modo) { this._modo = modo; this._msg = ''; this._ok = false; }
  _erro(m) { this._msg = m; this._ok = false; }
  _selecao(id, rotulo, opcoes, valor, aoMudar) {
    return html`<m3e-form-field variant="outlined"><label slot="label" for=${id}>${rotulo}</label>
      <select id=${id} @change=${aoMudar}>${opcoes.map(([v, n]) => html`<option value=${v} ?selected=${v === valor}>${n}</option>`)}</select></m3e-form-field>`;
  }
  _val(id) { const el = this.querySelector('#' + id); return el ? el.value.trim() : ''; }

  async _entrar() {
    const email = this._val('au-email'), senha = this.querySelector('#au-senha').value;
    if (!email || !senha) return this._erro(t('auth.preencha_email_senha'));
    this._enviando = true;
    const { error } = await sb.auth.signInWithPassword({ email, password: senha }).catch(e => ({ error: e }));
    this._enviando = false;
    if (error) return this._erro(!navigator.onLine ? t('v7.auth.sem_rede') : error.message === 'Invalid login credentials' ? t('auth.email_senha_incorretos')
      : (error.code === 'email_not_confirmed' || /not confirmed/i.test(error.message)) ? (this._confirmar = email, t('v7.auth.email_nao_confirmado')) : error.message);
    await resolverConviteLink().catch(() => null);
    saudar();
    // app do Windows: lembra o e-mail e, se marcado, a senha (criptografada pelo Windows)
    if (!window.lottoCred && window.PasswordCredential && navigator.credentials) {
      try { navigator.credentials.store(new window.PasswordCredential({ id: email, password: senha })).catch(() => {}); } catch (e) { /* aparelho sem suporte */ }
    }
    if (window.lottoCred) { const lembrar = !!(this.querySelector('#au-lembrar') || {}).checked; window.lottoCred.salvar(email, lembrar ? senha : '', lembrar).catch(() => {}); }
    irDestinoPendente();
  }

  async _criar() {
    const email = this._val('au-email'), senha = this.querySelector('#au-senha').value, nome = this._val('au-nome');
    const whatsapp = this._val('au-whatsapp'), cpf = this._val('au-cpf'), pix = this._val('au-pix');
    if (!email || !senha) return this._erro(t('auth.preencha_email_senha'));
    if (!emailValido(email)) return this._erro(t('auth.email_formato_invalido'));
    const sug = sugerirDominio(email);
    if (sug && !(await confirmar(t('auth.email_suspeito_confirma', { atual: /@([^\s@]+)$/.exec(email)[1], sugestao: sug }), t('auth.usar_mesmo_assim')))) return;
    if (!SENHA_OK(senha)) return this._erro(t('v7.ac.senha_regra'));
    if (senha !== this.querySelector('#au-senha2').value) return this._erro(t('auth.senhas_nao_iguais'));
    // País e documento (16/12/2026): brasileiro = CPF; outros países = documento do próprio país (ou CPF). Só maiores de 18 anos.
    const pais = this._pais, ehBR = pais === 'BR', tipoDoc = ehBR ? 'cpf' : this._docTipo;
    const docNum = ehBR ? cpf : this._val('au-doc'), usaCpf = tipoDoc === 'cpf', nasc = this._val('au-nasc'), estado = this._val('au-estado');
    if (ehBR ? !whatsappValido(whatsapp) : !whatsappDoPaisValido(pais, whatsapp)) return this._erro(ehBR ? t('auth.informe_whatsapp_ddd') : t('v7.pais.erro_whatsapp'));
    if (ehBR ? !cpfValido(cpf) : !documentoValido(pais, tipoDoc, docNum)) return this._erro(ehBR ? t('auth.informe_cpf') : t('v7.pais.erro_doc'));
    if (!ehBR && PAISES[pais].estado && !estado) return this._erro(t('v7.pais.erro_estado'));
    if (!nasc) return this._erro(t('v7.pais.erro_nasc'));
    if (!maiorDeIdade(nasc)) return this._erro(t('v7.pais.erro_idade'));
    if (!(this.querySelector('#au-aceite') || {}).checked) return this._erro(t('v7.ac.aceite_obrigatorio'));
    this._enviando = true;
    const { data, error } = await sb.auth.signUp({ email, password: senha, options: { emailRedirectTo: SITE + '/', data: { nome_completo: nome, whatsapp: ehBR ? whatsapp.replace(/\D/g, '') : whatsappDoPais(pais, whatsapp), cpf: usaCpf ? docNum : '', pix: ehBR ? pix : '', pix_tipo: this._pixTipo,
      pais, doc_tipo: tipoDoc, doc_ultimos: ultimosDoDocumento(docNum), estado_residencia: estado, data_nascimento: nasc, cadastro_pendente: true, quer_teste: !temConviteLink(), idioma: idiomaAtual() } } }).catch(e => ({ error: e }));
    this._enviando = false;
    if (error) return this._erro(msgEmailErro(error));
    // com a confirmação de e-mail ligada, e-mail que já tem conta volta sem erro e sem identidade: avisa em vez de dizer "conta criada"
    if (data && data.user && !data.session && Array.isArray(data.user.identities) && !data.user.identities.length) return this._erro(t('v7.auth.email_ja_cadastrado'));
    if (data && data.session) {
      await concluirCadastroPendente(data.user).catch(() => {}); // CPF, PIX e teste de 30 dias (também roda sozinho depois de confirmar o e-mail)
      await resolverConviteLink().catch(() => null);
      irDestinoPendente();
    } else { this._confirmar = email; this._msg = t('v7.auth.conta_criada_email', { email }); this._ok = true; }
  }

  // Esqueci minha senha: manda o link por e-mail (o Supabase só envia se o e-mail tiver conta, e a resposta é a mesma nos dois casos)
  async _pedirSenha() {
    const email = this._val('rs-email');
    if (!email || !emailValido(email)) return this._erro(t('auth.email_formato_invalido'));
    this._enviando = true;
    const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: SITE + '/' }).catch(e => ({ error: e }));
    this._enviando = false;
    if (error) return this._erro(msgEmailErro(error));
    this._msg = t('v7.auth.link_enviado', { email }); this._ok = true;
  }

  // Plano B (sem e-mail): pedido ao suporte, que libera uma senha nova e avisa por WhatsApp
  async _pedirSenhaSuporte() {
    const email = this._val('rs-email'), whatsapp = this._val('rs-whatsapp');
    if (!email || !whatsappValido(whatsapp)) return this._erro(t('auth.informe_email_whatsapp'));
    this._enviando = true;
    const { error } = await sb.from('reset_senha_solicitacoes').insert({ email, whatsapp: whatsapp.replace(/\D/g, '') });
    this._enviando = false;
    if (error) return this._erro(error.message);
    this._msg = t('auth.solicitacao_enviada'); this._ok = true;
  }

  async _reenviarConfirmacao() {
    const email = this._confirmar; if (!email) return;
    this._enviando = true;
    const { error } = await sb.auth.resend({ type: 'signup', email, options: { emailRedirectTo: SITE + '/' } }).catch(e => ({ error: e }));
    this._enviando = false;
    if (error) return this._erro(msgEmailErro(error));
    this._msg = t('v7.auth.confirmacao_reenviada', { email }); this._ok = true;
  }

  async _trocarSenha() {
    const s1 = this.querySelector('#tk-senha').value, s2 = this.querySelector('#tk-senha2').value;
    if (!SENHA_OK(s1)) return this._erro(t('v7.ac.senha_regra'));
    if (s1 !== s2) return this._erro(t('auth.senhas_nao_iguais'));
    // veio do link do e-mail: a conta já está aberta, só falta gravar a senha nova
    if (this._recup) {
      this._enviando = true;
      const { error } = await sb.auth.updateUser({ password: s1 }).catch(e => ({ error: e }));
      this._enviando = false;
      if (error) return this._erro(/different from the old|same.*password/i.test(error.message || '') ? t('v7.auth.senha_igual') : error.message);
      aviso(t('auth.senha_trocada').replace(/<[^>]+>/g, ''));
      fimRecuperacao();
      return;
    }
    this._enviando = true;
    try {
      const r = await fetch(import.meta.env.VITE_SUPABASE_URL + '/functions/v1/participante-trocar-senha-com-token', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token: TOKEN_SENHA, nova_senha: s1 })
      });
      const out = await r.json().catch(() => ({}));
      if (!r.ok) return this._erro(out.error || t('auth.nao_trocou_senha'));
      this._msg = t('auth.senha_trocada').replace(/<[^>]+>/g, ''); this._ok = true;
      history.replaceState(null, '', location.pathname + location.hash);
      setTimeout(() => this._mudar('entrar'), 1500);
    } catch (e) { this._erro(t('auth.erro_conexao', { msg: e.message })); }
    finally { this._enviando = false; }
  }

  _enviar(e) {
    e.preventDefault();
    const modo = this._land === 'criar' && this._modo === 'entrar' ? 'criar' : this._modo; // cartão "Criar conta" da página inicial
    ({ entrar: () => this._entrar(), criar: () => this._criar(), esqueci: () => this._pedirSenha(), esqueci_suporte: () => this._pedirSenhaSuporte(), trocar: () => this._trocarSenha() })[modo]();
  }

  _senha(id, rotulo, auto, ph = '', aoDigitar = null) {
    return html`
      <m3e-form-field variant="outlined">
        <label slot="label" for=${id}>${rotulo}</label>
        <input id=${id} name=${id === 'au-senha' ? 'password' : id} type=${this._ver[id] ? 'text' : 'password'} autocomplete=${auto} placeholder=${ph} @input=${aoDigitar ? (e => aoDigitar(e.target.value)) : null}>
        <m3e-icon-button slot="suffix" aria-label=${t('auth.mostrar_senha')} title=${t('auth.mostrar_senha')} @click=${() => { this._ver = { ...this._ver, [id]: !this._ver[id] }; }}>
          <m3e-icon name=${this._ver[id] ? 'visibility_off' : 'visibility'}></m3e-icon>
        </m3e-icon-button>
      </m3e-form-field>`;
  }
  _campo(id, rotulo, opts = {}) {
    return html`
      <m3e-form-field variant="outlined">
        <label slot="label" for=${id}>${rotulo}</label>
        <input id=${id} name=${id === 'au-email' ? 'email' : id} type=${opts.tipo || 'text'} autocomplete=${opts.auto || 'off'} inputmode=${opts.modo || 'text'}
          placeholder=${opts.ph || ''} maxlength=${opts.max || 200} @input=${opts.mascara ? (e => { e.target.value = opts.mascara(e.target.value); }) : null}>
        ${opts.dica ? html`<span slot="hint">${opts.dica}</span>` : ''}
      </m3e-form-field>`;
  }

  // Formulário de ENTRAR (cartão "Acesse sua conta" do Figma, igual no computador e no celular). Criar conta, Esqueci a senha
  // e Nova senha têm página própria.
  _formulario() {
    const ver = !!this._ver['au-senha'];
    return html`
      ${temConviteLink() ? html`<div class="entrar-aviso ok" role="status"><m3e-icon name="mail"></m3e-icon><span>${t('auth.convite_recebido')}</span></div>` : ''}
      <div class="ac-campo"><label for="au-email">${t('auth.email')}</label>
        <span class="ac-entrada"><m3e-icon name="mail" aria-hidden="true"></m3e-icon>
          <input id="au-email" name="email" type="email" autocomplete="username" inputmode="email" maxlength="200" placeholder=${t('v7.land.email_ph')}></span></div>
      <div class="ac-campo"><label for="au-senha">${t('auth.senha')}</label>
        <span class="ac-entrada"><m3e-icon name="lock" aria-hidden="true"></m3e-icon>
          <input id="au-senha" name="password" type=${ver ? 'text' : 'password'} autocomplete="current-password" placeholder=${t('v7.land.senha_ph')}>
          <button type="button" class="ac-olho" aria-label=${t('auth.mostrar_senha')} title=${t('auth.mostrar_senha')} @click=${() => { this._ver = { ...this._ver, 'au-senha': !ver }; }}>
            <m3e-icon name=${ver ? 'visibility_off' : 'visibility'}></m3e-icon></button></span></div>
      <div class="land-opcoes">
        ${window.lottoCred && this._credOk ? html`<label class="lembrar-senha"><input type="checkbox" id="au-lembrar" ?checked=${this._lembrar}><span>${t('v7.auth.lembrar_senha')}</span></label>` : html`<span></span>`}
        <button type="button" class="land-link" @click=${() => this._mudar('esqueci')}>${t('auth.esqueci_senha')}</button>
      </div>
      <button type="submit" class="land-btn escuro" @click=${e => this._enviar(e)} ?disabled=${this._enviando}>${this._enviando ? t('v7.carregando') : t('auth.entrar')}</button>
      <div class="land-ou"><span>${t('v7.land.ou')}</span></div>
      <button type="button" class="land-btn ouro" @click=${() => this._pedirCriar()}>${t('v7.land.cta_criar_cartao')}</button>`;
  }

  _avisoMsg() {
    return html`${this._msg ? html`<p class="entrar-aviso ${this._ok ? 'ok' : 'erro'}" role=${this._ok ? 'status' : 'alert'}>${this._msg}</p>` : ''}
      ${this._confirmar ? html`<button type="button" class="la-btn texto" @click=${() => this._reenviarConfirmacao()} ?disabled=${this._enviando}>${t('v7.auth.reenviar')}</button>` : ''}`;
  }
  _naoEnviar(e) { if (e.key === 'Enter' && e.target.tagName === 'INPUT') { e.preventDefault(); this._enviar(e); } }

  // ---- páginas do Figma ----
  _paraEntrar() { this._land = 'entrar'; this._mudar('entrar'); this._buscarSenhaGuardada(); }
  _paraInicio() { this._land = 'inicio'; this._mudar('entrar'); }

  // País, documento do país (ou CPF), estado (EUA), WhatsApp e data de nascimento. O app só é liberado para maiores de 18 anos.
  _blocoPais() {
    const pais = this._pais, c = PAISES[pais], ehBR = pais === 'BR';
    const hoje = new Date(), max18 = new Date(hoje.getFullYear() - 18, hoje.getMonth(), hoje.getDate()).toISOString().slice(0, 10);
    const docs = ehBR ? [] : [...c.docs.map(d => ({ id: d.id, nome: t(d.k) })), { id: 'cpf', nome: t('v7.pais.doc_cpf') }];
    const tipo = this._docTipo, ehCpf = !ehBR && tipo === 'cpf';
    const trocarPais = e => { this._pais = e.target.value; this._docTipo = (PAISES[this._pais].docs[0] || { id: 'cpf' }).id; this._msg = ''; };
    return html`
      ${this._selecao('au-pais', t('v7.pais.pais'), ORDEM_PAISES.map(p => [p, t('v7.pais.' + p)]), pais, trocarPais)}
      ${ehBR ? html`<p class="ac-nota-doc"><m3e-icon name="info" aria-hidden="true"></m3e-icon>${t('v7.pais.estrangeiro_br')}</p><div class="ac-par">
        ${this._campo('au-whatsapp', t('auth.whatsapp_ddd'), { auto: 'tel', modo: 'tel', ph: c.fone, mascara: mascaraTelefone })}
        ${this._campo('au-cpf', t('geral.cpf'), { modo: 'numeric', ph: '000.000.000-00', max: 14, mascara: mascaraCpf })}
      </div>` : html`<p class="ac-nota-doc"><m3e-icon name="info" aria-hidden="true"></m3e-icon>${t('v7.pais.estrangeiro')}</p>
        ${this._campo('au-whatsapp', t('auth.whatsapp_ddd').replace(/\s*\(.*\)\s*$/, '') + ' (+' + c.ddi + ')', { auto: 'tel', modo: 'tel', ph: c.fone, max: 20 })}
        ${this._selecao('au-doctipo', t('v7.pais.doc_tipo'), docs.map(d => [d.id, d.nome]), tipo, e => { this._docTipo = e.target.value; })}
        ${this._campo('au-doc', t('v7.pais.doc_num'), { modo: ehCpf ? 'numeric' : 'text', max: ehCpf ? 14 : 24, ph: ehCpf ? '000.000.000-00' : '', mascara: ehCpf ? mascaraCpf : (v => v.toUpperCase()) })}
        ${c.estado ? this._selecao('au-estado', t('v7.pais.estado'), [['', t('v7.pais.escolha')], ...ESTADOS_US], '', null) : ''}
        <p class="ac-nota-doc"><m3e-icon name="info" aria-hidden="true"></m3e-icon>${t('v7.pais.aviso_ultimos')}</p>`}
      <m3e-form-field variant="outlined"><label slot="label" for="au-nasc">${t('v7.pais.nasc')}</label>
        <input id="au-nasc" type="date" required min="1900-01-01" max=${max18} autocomplete="bday"></m3e-form-field>`;
  }

  // Cartão "Criar conta" da página inicial (abre e fecha como o "Entrar" e o "+ Loterias"; preenche e cria ali mesmo)
  _cartaoCriar() {
    return html`<h2 class="land-card-tit">${t('v7.ac.criar_titulo')}</h2><p class="land-card-sub">${t('v7.ac.criar_sub')}</p>
      <form class="ac-cartao ac-inline" novalidate @submit=${e => this._enviar(e)} @keydown=${e => this._naoEnviar(e)}>
        ${temConviteLink() ? html`<div class="entrar-aviso ok" role="status">${t('auth.convite_recebido')}</div>` : ''}
        ${this._campo('au-nome', t('auth.nome_completo'), { auto: 'name', ph: t('v7.ac.nome_ph') })}
        ${this._campo('au-email', t('auth.email'), { tipo: 'email', auto: 'email', modo: 'email', ph: 'seuemail@exemplo.com', dica: t('v7.ac.email_dica') })}
        ${this._blocoPais()}
        <div class="ac-par">
          ${this._senha('au-senha', t('auth.senha'), 'new-password', t('v7.ac.senha_ph'))}
          ${this._senha('au-senha2', t('v7.ac.senha2'), 'new-password', t('v7.ac.senha2_ph'))}
        </div>
        ${this._pais === 'BR' ? html`<details class="ac-pix"><summary>${t('v7.ac.pix_opcional')}</summary>
          <div class="pix-linha">
            <select id="au-pix-tipo" aria-label="PIX" @change=${e => { this._pixTipo = e.target.value; this.querySelector('#au-pix').value = ''; }}>
              <option value="cpf">CPF</option><option value="cnpj">CNPJ</option><option value="telefone">${t('geral.telefone')}</option>
              <option value="email">${t('geral.email')}</option><option value="aleatoria">${t('geral.aleatoria')}</option>
            </select>
            ${this._campo('au-pix', 'PIX ' + t('boloes.opcional_parenteses'), { mascara: v => mascaraPix(v, this._pixTipo) })}
          </div></details>` : ''}
        <label class="ac-aceite"><input type="checkbox" id="au-aceite"><span>${t('v7.ac.aceite_1')} <a href=${noIdioma(SITE + '/regras-funcionamento.html', idiomaAtual())} target="_blank" rel="noopener">${t('v7.ac.termos')}</a> ${t('v7.ac.aceite_2')} <a href=${noIdioma(SITE + '/regras-funcionamento.html', idiomaAtual())} target="_blank" rel="noopener">${t('v7.ac.regras')}</a>.</span></label>
        ${this._avisoMsg()}
        <button type="submit" class="la-btn ouro" @click=${e => this._enviar(e)} ?disabled=${this._enviando}>${this._enviando ? t('v7.carregando') : t('v7.ac.criar_btn')}</button>
        <p class="suporte-linha ac-ja-tem">${t('v7.ac.ja_tem')} <button type="button" class="land-link" @click=${() => this._pedirEntrar()}>${t('auth.entrar')}</button></p>
      </form>`;
  }

  _paginaEsqueci() {
    const suporte = this._modo === 'esqueci_suporte';
    const corpo = suporte ? html`
      ${this._campo('rs-email', t('auth.email'), { tipo: 'email', auto: 'email', modo: 'email', ph: 'seuemail@exemplo.com' })}
      ${this._campo('rs-whatsapp', t('auth.whatsapp_ddd'), { auto: 'tel', modo: 'tel', ph: '(00) 00000-0000', mascara: mascaraTelefone })}
      ${this._avisoMsg()}
      <button type="button" class="la-btn ouro" @click=${() => this._pedirSenhaSuporte()} ?disabled=${this._enviando}>${t('auth.solicitar_nova_senha')}</button>
      <button type="button" class="la-btn" @click=${() => this._mudar('esqueci')}>${t('geral.voltar')}</button>` : html`
      ${this._campo('rs-email', t('auth.email'), { tipo: 'email', auto: 'email', modo: 'email', ph: 'seuemail@exemplo.com' })}
      ${this._avisoMsg()}
      <button type="button" class="la-btn ouro" @click=${() => this._pedirSenha()} ?disabled=${this._enviando}>${t('v7.auth.enviar_link')}</button>
      <button type="button" class="la-btn" @click=${() => this._paraEntrar()}>${t('v7.ac.voltar_entrar')}</button>
      <button type="button" class="la-link" style="align-self:center" @click=${() => this._mudar('esqueci_suporte')}>${t('v7.auth.nao_recebi')}</button>
      <div class="ac-nota"><m3e-icon name="info" aria-hidden="true"></m3e-icon><span>${t('v7.ac.esqueci_nota')}</span></div>`;
    return html`<div class="ac">
      ${topoAcesso({ aoMarca: () => this._paraInicio(), aoEntrar: () => this._paraEntrar() })}
      <form novalidate style="display:contents" @submit=${e => this._enviar(e)} @keydown=${e => this._naoEnviar(e)}>
        ${cartaoAcesso('key', t('v7.ac.esqueci_titulo'), suporte ? t('auth.confirme_email_whatsapp') : t('v7.auth.esqueci_explica'), corpo)}
      </form>${rodapeAcesso()}</div>`;
  }

  _paginaNovaSenha() {
    const regra = (ok, txt) => html`<li class=${ok ? 'ok' : ''}><m3e-icon name=${ok ? 'check_circle' : 'circle'} aria-hidden="true"></m3e-icon>${txt}</li>`;
    const s1 = this._nova1 || '', s2 = this._nova2 || '';
    const corpo = html`
      ${this._senha('tk-senha', t('auth.nova_senha'), 'new-password', '••••••••••', v => { this._nova1 = v; this.requestUpdate(); })}
      ${this._senha('tk-senha2', t('auth.confirmar_nova_senha'), 'new-password', '', v => { this._nova2 = v; this.requestUpdate(); })}
      <ul class="ac-regras">
        ${regra(s1.length >= 8, t('v7.ac.regra_8'))}${regra(/[A-Za-z]/.test(s1) && /\d/.test(s1), t('v7.ac.regra_letras'))}${regra(!!s1 && s1 === s2, t('v7.ac.regra_iguais'))}
      </ul>
      ${this._avisoMsg()}
      <button type="button" class="la-btn ouro" @click=${() => this._trocarSenha()} ?disabled=${this._enviando}>${t('auth.salvar_nova_senha')}</button>
      ${this._recup ? html`<button type="button" class="la-btn" @click=${() => sair()}>${t('v7.auth.cancelar_troca')}</button>` : ''}`;
    return html`<div class="ac">${topoAcesso({ aoMarca: () => this._paraInicio() })}
      <form novalidate style="display:contents" @submit=${e => this._enviar(e)} @keydown=${e => this._naoEnviar(e)}>
        ${cartaoAcesso('lock', t('v7.ac.nova_titulo'), t('v7.ac.nova_sub'), corpo)}
      </form>${rodapeAcesso()}</div>`;
  }

  // busca a senha guardada no gerenciador do navegador e preenche os campos (não entra sozinho); uma vez por abertura da tela
  _buscarSenhaGuardada() {
    if (this._credPedida || window.lottoCred || !window.PasswordCredential || !navigator.credentials) return;
    this._credPedida = true;
    navigator.credentials.get({ password: true, mediation: 'optional' }).then(c => {
      if (!c || c.type !== 'password') return;
      this.updateComplete.then(() => {
        const e = this.querySelector('#au-email'), p = this.querySelector('#au-senha');
        if (e && !e.value) e.value = c.id; if (p && !p.value && c.password) p.value = c.password;
      });
    }).catch(() => {});
  }

  connectedCallback() {
    super.connectedCallback();
    // veio do link de troca de senha do e-mail (já está na conta): só pede a senha nova. Link vencido ou já usado: avisa.
    if (this.hasAttribute('recuperar')) { this._recup = true; this._land = 'entrar'; this._modo = 'trocar'; }
    else if (ERRO_LINK) { this._msg = t('v7.auth.link_vencido'); this._land = 'entrar'; }
    // app do Windows (sem o gerenciador de senhas do navegador): preenche o e-mail e a senha lembrados
    if (window.lottoCred) {
      window.lottoCred.disponivel().then(ok => { this._credOk = ok; this.requestUpdate(); }).catch(() => {});
      window.lottoCred.ler().then(c => {
        this._lembrar = !!c.lembrar; this.requestUpdate();
        this.updateComplete.then(() => {
          const e = this.querySelector('#au-email'), p = this.querySelector('#au-senha');
          if (e && c.email && !e.value) e.value = c.email;
          if (p && c.senha && !p.value) p.value = c.senha;
        });
      }).catch(() => {});
    }
    this._larga = LARGA.matches;
    this._mq = ev => { this._larga = ev.matches; this.requestUpdate(); };
    LARGA.addEventListener('change', this._mq);
    // Botões da vitrine que pedem login (ex.: Jogos Premiados, como no Desktop): mostra o motivo, guarda o destino e
    // leva o foco ao e-mail; depois de entrar, o app abre o destino.
    this.addEventListener('la-pedir-login', ev => {
      if (this._land === 'inicio') { this._land = 'entrar'; this._mudar('entrar'); this._buscarSenhaGuardada(); }
      try { sessionStorage.setItem('la7_apos_login', ev.detail.destino); } catch (x) { /* ok */ }
      if (this._modo !== 'entrar') this._mudar('entrar');
      this._msg = ev.detail.msg; this._ok = true; this.requestUpdate();
      this.updateComplete.then(() => { const i = this.querySelector('#au-email'); if (i) i.focus(); });
    });
  }
  disconnectedCallback() {
    super.disconnectedCallback(); LARGA.removeEventListener('change', this._mq);
    window.removeEventListener('resize', this._ajusta); if (this._ro) this._ro.disconnect(); if (this._ajq) { cancelAnimationFrame(this._ajq); this._ajq = 0; }
    if (document.documentElement.classList.contains('land-sem-rolagem')) { document.documentElement.classList.remove('land-sem-rolagem'); window.dispatchEvent(new Event('resize')); } // devolve a escala do app
  }
  // Tela larga sem rolagem (pedido de 15/12/2026): mede a altura natural da página e aplica o zoom que faz tudo caber na janela
  // (reduz em janelas baixas, amplia em telas grandes sem passar de 1,6x). Refaz ao redimensionar e quando o conteúdo muda.
  _ajustar() {
    if (!this.isConnected) return; // a tela de entrada já saiu (login feito): não religa o modo sem rolagem
    const el = this.querySelector('.entrada-larga.landing'); if (!el) return;
    el.style.setProperty('--z', '1');
    const topo = el.getBoundingClientRect().top + window.scrollY, h = el.offsetHeight;
    const dispo = window.innerHeight - Math.max(0, topo) - 8; // folga: nunca aparece barra de rolagem
    const zAlt = dispo / Math.max(1, h), zLar = window.innerWidth / 1360;
    const z = Math.max(0.35, Math.min(zAlt, Math.max(1, zLar), 1.6));
    const alvo = Math.floor(z * 100) / 100 - 0.005;
    const atual = parseFloat(el.dataset.z || '1');
    if (Math.abs(alvo - atual) > 0.004) { el.dataset.z = String(alvo); }
    el.style.setProperty('--z', String(Math.max(0.35, parseFloat(el.dataset.z || alvo))));
    if (!document.documentElement.classList.contains('land-sem-rolagem')) { document.documentElement.classList.add('land-sem-rolagem'); window.dispatchEvent(new Event('resize')); } // sem a escala do app: a tela de entrada tem a dela
    // confere com o zoom já aplicado (o texto quebra diferente em outra largura): se ainda passar, reduz até caber
    let zz = parseFloat(el.style.getPropertyValue('--z')) || 1;
    for (let i = 0; i < 10 && document.documentElement.scrollHeight > window.innerHeight && zz > 0.35; i++) {
      zz = Math.floor(zz * 97) / 100; el.style.setProperty('--z', String(zz)); el.dataset.z = String(zz);
    }
  }
  _agendarAjuste() { if (this._ajq) return; this._ajq = requestAnimationFrame(() => { this._ajq = 0; if (this._larga && this._land !== 'criar') this._ajustar(); }); }
  updated() {
    if (!this._larga || this._land === 'criar') { document.documentElement.classList.remove('land-sem-rolagem'); const e0 = this.querySelector('.entrada-larga.landing'); if (e0) e0.style.setProperty('--z', '1'); return; }
    if (!this._ajusta) { this._ajusta = () => this._agendarAjuste(); window.addEventListener('resize', this._ajusta); }
    const el = this.querySelector('.entrada-larga.landing');
    if (el && !this._ro && window.ResizeObserver) { this._ro = new ResizeObserver(this._ajusta); this._ro.observe(el); }
    this._agendarAjuste();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(this._ajusta);
  }

  _form() {
    return html`<form class="land-form" novalidate @submit=${e => this._enviar(e)}
          @keydown=${e => { if (e.key === 'Enter' && e.target.tagName === 'INPUT') { e.preventDefault(); this._enviar(e); } }}>
          ${this._formulario()}
          ${this._msg ? html`<p class="entrar-aviso ${this._ok ? 'ok' : 'erro'}" role=${this._ok ? 'status' : 'alert'}>${this._msg}</p>` : ''}
          ${this._confirmar ? html`<button type="button" class="land-link" @click=${() => this._reenviarConfirmacao()} ?disabled=${this._enviando}>${t('v7.auth.reenviar')}</button>` : ''}
          <p class="suporte-linha">${t('v7.auth.duvidas')} <a href="mailto:${EMAIL_SUPORTE}">${EMAIL_SUPORTE}</a></p>
        </form>`;
  }

  render() {
    if (this._modo === 'esqueci' || this._modo === 'esqueci_suporte') { document.documentElement.classList.remove('land-sem-rolagem'); return this._paginaEsqueci(); }
    if (this._modo === 'trocar') { document.documentElement.classList.remove('land-sem-rolagem'); return this._paginaNovaSenha(); }
    const versao = html`<p class="land-versao">${t('perfil.versao_n', { n: __VERSAO__ })} · ${t('geral.desde_ano', { ano: '2026' })}</p>`;
    // A mesma página (Figma "Entrada") no computador e no celular. O cartão "Acesse sua conta" só aparece depois de tocar em Entrar.
    // Entrar e Criar conta funcionam como o "+ Loterias": um toque abre o cartão, outro toque fecha; preenche ali mesmo
    const abrir = l => { this._land = l; this._mudar('entrar'); if (l === 'entrar') this._buscarSenhaGuardada(); this._irAoCartao(); };
    const alternar = l => { if (this._land === l) { this._land = 'inicio'; this._mudar('entrar'); } else abrir(l); };
    this._pedirCriar = () => abrir('criar'); this._pedirEntrar = () => abrir('entrar');
    const cartao = this._land === 'criar' ? this._cartaoCriar()
      : html`<h2 class="land-card-tit">${t('v7.land.card_titulo')}</h2><p class="land-card-sub">${t('v7.land.card_sub')}</p>${this._form()}`;
    return html`
      <div class="${this._larga ? 'entrada-larga' : 'entrada-estreita'} landing"
        @land-entrar=${() => alternar('entrar')}
        @land-criar=${e => (e.detail && e.detail.fixo ? abrir('criar') : alternar('criar'))}
        @land-fechar=${() => { this._land = 'inicio'; this._mudar('entrar'); }}>
        <la-vitrine .cartao=${cartao} .aberto=${this._land !== 'inicio'} .modo=${this._land} .larga=${this._larga}></la-vitrine>
        ${versao}
      </div>`;
  }
}
customElements.define('la-entrar', LaEntrar);

/** Saudação depois de entrar (bom dia / boa tarde / boa noite), como no app atual. */
export async function saudar() {
  try {
    const { data } = await sb.auth.getUser();
    const nome = String((data.user && data.user.user_metadata && data.user.user_metadata.nome_completo) || '').trim().split(/\s+/)[0];
    if (!nome) return;
    const h = new Date().getHours();
    const k = h >= 5 && h < 12 ? 'login.saudacao_manha' : h >= 12 && h < 18 ? 'login.saudacao_tarde' : 'login.saudacao_noite';
    aviso(t(k, { nome }));
  } catch (e) {}
}
