import { LitElement, html } from 'lit';
import { t } from '../lib/i18n.js';
import { sb, rpc } from '../lib/supabase.js';
import { aviso, confirmar } from '../lib/avisos.js';
import { mascaraCpf, mascaraPix, mascaraTelefone, whatsappValido } from '../lib/formularios.js';
import { carregarConta, conta } from '../lib/conta.js';
import { PAISES, documentoValido, ultimosDoDocumento } from '../lib/paises.js';

// Dados Pessoais, igual ao app ativo (_dadosPessoaisCardHtml / _salvarDadosPessoais): foto (reduzida a 400 px,
// "avatars/<id>/avatar.jpg"), nome, e-mail (só leitura), WhatsApp, telefone, CPF, tipo e chave PIX, CEP com busca
// automática (ViaCEP), número, complemento, rua, bairro, cidade, UF; antes de salvar mostra o resumo para confirmar.
const mascaraCep = v => (v || '').replace(/\D/g, '').slice(0, 8).replace(/(\d{5})(\d)/, '$1-$2');

async function buscarCep(cep) {
  cep = (cep || '').replace(/\D/g, ''); if (cep.length !== 8) return null;
  try { const d = await (await fetch('https://viacep.com.br/ws/' + cep + '/json/')).json(); return d && !d.erro ? { rua: d.logradouro || '', bairro: d.bairro || '', cidade: d.localidade || '', uf: d.uf || '' } : null; } catch (e) { return null; }
}

function reduzir(file, lado) {
  return new Promise((ok, erro) => {
    const img = new Image();
    img.onload = () => { let w = img.width, h = img.height; if (w > h && w > lado) { h = Math.round(h * lado / w); w = lado; } else if (h >= w && h > lado) { w = Math.round(w * lado / h); h = lado; }
      const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(img, 0, 0, w, h); c.toBlob(b => b ? ok(b) : erro(new Error('imagem')), 'image/jpeg', 0.85); };
    img.onerror = () => erro(new Error(t('geral.arquivo_nao_imagem_valida'))); img.src = URL.createObjectURL(file);
  });
}

class LaDadosPessoais extends LitElement {
  static properties = { _d: { state: true }, _foto: { state: true }, _cepSt: { state: true }, _pixTipo: { state: true }, _pais: { state: true }, _pp: { state: true }, _docTipo: { state: true } };
  createRenderRoot() { return this; }
  connectedCallback() { super.connectedCallback(); this._carregar(); }

  async _carregar() {
    let d = {};
    try { const r = await rpc('rpc_participante_obter_dados_pessoais'); d = (r && r[0]) || {}; } catch (e) {}
    const u = (await sb.auth.getUser()).data.user || {};
    const md = u.user_metadata || {};
    d.email = d.email || u.email || ''; d.nome_completo = d.nome_completo || md.nome_completo || ''; d.whatsapp = d.whatsapp || md.whatsapp || '';
    try { this._foto = await rpc('rpc_participante_obter_foto'); } catch (e) {}
    this._pixTipo = d.pix_tipo || 'cpf';
    // País do cadastro (16/12/2026): quem não é brasileiro tem o documento do próprio país, que pode trocar aqui
    const pp = await rpc('rpc_participante_obter_perfil_pais').then(r => (Array.isArray(r) ? r[0] : r) || {}).catch(() => ({}));
    this._pp = pp; this._pais = pp.pais || 'BR';
    this._d = d;
  }

  _v(id) { const el = this.querySelector('#dp-' + id); return el ? (el.value || '').trim() : ''; }

  async _cep(e) {
    e.target.value = mascaraCep(e.target.value);
    if (e.target.value.replace(/\D/g, '').length !== 8) { this._cepSt = ''; return; }
    this._cepSt = '…';
    const end = await buscarCep(e.target.value);
    if (!end) { this._cepSt = ''; aviso(t('organizador.cep_nao_encontrado')); return; }
    this._cepSt = 'ok';
    for (const k of ['rua', 'bairro', 'cidade', 'uf']) this.querySelector('#dp-' + k).value = end[k];
    this.querySelector('#dp-numero').focus();
  }

  async _foto_(e) {
    const f = e.target.files && e.target.files[0]; if (!f) return;
    aviso(t('perfil.enviando_foto'));
    try {
      const blob = await reduzir(f, 400);
      const uid = (await sb.auth.getUser()).data.user.id;
      const up = await sb.storage.from('avatars').upload(uid + '/avatar.jpg', blob, { upsert: true, contentType: 'image/jpeg' });
      if (up.error) throw up.error;
      const url = sb.storage.from('avatars').getPublicUrl(uid + '/avatar.jpg').data.publicUrl + '?v=' + Date.now();
      await rpc('rpc_participante_salvar_foto', { p_foto_url: url });
      this._foto = url; aviso(t('perfil.foto_atualizada'));
    } catch (er) { aviso(t('perfil.erro_enviar_foto', { msg: er.message })); }
  }

  async _salvar() {
    const nome = this._v('nome'), whats = this._v('whatsapp'), tel = this._v('telefone'), cpf = this._v('cpf'), pix = this._v('pix'), tipo = this._pixTipo;
    if (!nome) return aviso(t('boloes.nome_obrigatorio'));
    const fora = this._pais && this._pais !== 'BR';
    if (whats && (fora ? !/^\+?\d{8,15}$/.test(whats.replace(/[\s().-]/g, '')) : !whatsappValido(whats))) return aviso(fora ? t('v7.pais.erro_whatsapp') : t('auth.informe_whatsapp_ddd'));
    const nomes = { cpf: 'CPF', cnpj: 'CNPJ', telefone: t('geral.telefone'), email: t('geral.email'), aleatoria: t('geral.aleatoria') };
    const rua = this._v('rua'), num = this._v('numero'), comp = this._v('complemento'), bairro = this._v('bairro'), cidade = this._v('cidade'), uf = this._v('uf'), cep = this._v('cep');
    let end = null;
    if (rua || num) { const p = [rua + (num ? ', ' + num : '') + (comp ? ' - ' + comp : '')]; if (bairro) p.push(bairro); if (cidade || uf) p.push(cidade + (uf ? '/' + uf : '')); if (cep) p.push('CEP ' + cep); end = p.join(' - '); }
    const resumo = [t('perfil.resumo_cpf', { v: cpf || t('perfil.em_branco') }), t('perfil.resumo_pix', { tipo: nomes[tipo] || tipo, v: pix || t('perfil.em_branco') }), t('perfil.resumo_endereco', { v: end || t('perfil.em_branco') })].join('\n');
    if (!(await confirmar(t('perfil.confirma_dados_certos') + '\n\n' + resumo, t('geral.salvar')))) return;
    try {
      await rpc('rpc_participante_salvar_dados_pessoais', { p_nome: nome, p_whatsapp: whats, p_telefone: tel, p_cpf: cpf, p_pix: pix, p_pix_tipo: tipo,
        p_cep: cep, p_rua: rua, p_numero: num, p_complemento: comp, p_bairro: bairro, p_cidade: cidade, p_uf: uf });
      aviso(t('perfil.dados_salvos')); carregarConta().catch(() => {});
    } catch (e) { aviso(t('perfil.erro_salvar_dados', { msg: e.message })); }
  }

  // Documento do país (só para quem não é brasileiro): lista de documentos do país + CPF; só os 4 últimos caracteres ficam guardados
  async _salvarDoc() {
    const pais = this._pais, docs = this._docsDoPais(), tipo = this._docTipo && docs.some(x => x.id === this._docTipo) ? this._docTipo : docs[0].id, num = this._v('doc');
    if (!documentoValido(pais, tipo, num)) return aviso(t('v7.pais.erro_doc'));
    try {
      if (tipo === 'cpf') await rpc('rpc_participante_informar_cpf', { p_cpf: num });
      else await rpc('rpc_participante_salvar_perfil_pais', { p_pais: pais, p_doc_tipo: tipo, p_doc_ultimos: ultimosDoDocumento(num), p_doc_estado_emissor: '', p_estado_residencia: '', p_data_nascimento: null, p_pag_tipo: '', p_pag_valor: '' });
      aviso(t('v7.pais.salvo')); await this._carregar();
    } catch (e) { aviso(t('perfil.erro_salvar_dados', { msg: e.message })); }
  }
  _docsDoPais() { return [...PAISES[this._pais].docs.map(x => ({ id: x.id, nome: t(x.k) })), { id: 'cpf', nome: t('v7.pais.doc_cpf') }]; }
  _cartaoDocumento() {
    const docs = this._docsDoPais(), pp = this._pp || {}, tipo = this._docTipo && docs.some(x => x.id === this._docTipo) ? this._docTipo : (pp.doc_tipo && docs.some(x => x.id === pp.doc_tipo) ? pp.doc_tipo : docs[0].id);
    const atual = pp.doc_ultimos ? t('v7.pais.doc_atual', { tipo: (docs.find(x => x.id === pp.doc_tipo) || { nome: pp.doc_tipo || '' }).nome, ultimos: pp.doc_ultimos }) : t('v7.pais.doc_nenhum');
    return html`<section class="la-cartao formulario">
      <div class="la-secao-cab"><h2>${t('v7.pais.doc_card_titulo')}</h2></div>
      <p class="meta">${atual}</p>
      <div class="ac-par"><m3e-form-field variant="outlined"><label slot="label" for="dp-doc-tipo">${t('v7.pais.doc_tipo')}</label>
          <select id="dp-doc-tipo" @change=${e => { this._docTipo = e.target.value; }}>${docs.map(x => html`<option value=${x.id} ?selected=${x.id === tipo}>${x.nome}</option>`)}</select></m3e-form-field>
        ${this._campo('doc', t('v7.pais.doc_num'), '', { max: tipo === 'cpf' ? 14 : 24, modo: tipo === 'cpf' ? 'numeric' : 'text', mascara: tipo === 'cpf' ? mascaraCpf : (v => v.toUpperCase()) })}</div>
      <p class="meta">${t('v7.pais.aviso_ultimos')}</p>
      <button type="button" class="la-btn ouro" @click=${() => this._salvarDoc()}><m3e-icon name="check"></m3e-icon>${t('v7.pais.salvar_doc')}</button>
    </section>`;
  }

  _campo(id, rotulo, valor, o = {}) {
    return html`<m3e-form-field variant="outlined" class=${o.cls || ''}><label slot="label" for="dp-${id}">${rotulo}</label>
      <input id="dp-${id}" .value=${valor || ''} ?disabled=${o.sl} inputmode=${o.modo || 'text'} autocomplete=${o.auto || 'off'} maxlength=${o.max || 120} placeholder=${o.ph || ''}
        @input=${o.mascara ? (e => { e.target.value = o.mascara(e.target.value); }) : o.onInput || null}>
      ${o.sufixo ? html`<span slot="suffix">${o.sufixo}</span>` : ''}</m3e-form-field>`;
  }

  render() {
    const d = this._d;
    if (!d) return html`<div class="dp"><div class="la-esqueleto" style="height:80px"></div><div class="la-esqueleto" style="height:360px"></div></div>`;
    const ini = (d.nome_completo || '?').trim().split(/\s+/).slice(0, 2).map(p => p[0]).join('').toUpperCase();
    return html`
      <div class="dp">
        <header class="la-cab"><div><h1>${t('perfil.dados_pessoais')}</h1><p>${t('perfil.sub_dados_pessoais')}</p></div></header>
        <div class="dp-colunas">
          <div class="dp-col dp-esq">
            <section class="la-cartao dp-foto">
              <span class="pf-avatar">${this._foto ? html`<img src=${this._foto} alt="">` : ini}</span>
              <label class="la-btn"><m3e-icon name="photo_camera"></m3e-icon>${t('v7.dp.trocar_foto')}<input type="file" accept="image/*" hidden @change=${e => this._foto_(e)}></label>
              <small class="la-linha-sub" style="white-space:normal;text-align:center">${t('v7.dp.foto_nota')}</small>
            </section>
          </div>
          <div class="dp-col">
            <section class="la-cartao formulario">
              <div class="la-secao-cab"><h2>${t('v7.dp.dados')}</h2></div>
              ${this._campo('nome', t('auth.nome_completo'), d.nome_completo, { auto: 'name' })}
              ${this._campo('email', t('auth.email'), d.email, { sl: true })}
              <div class="ac-par">${this._campo('whatsapp', 'WhatsApp', d.whatsapp, { modo: 'tel', auto: 'tel', max: 20, ph: (this._pais && this._pais !== 'BR') ? '+' + PAISES[this._pais].ddi + ' ' + PAISES[this._pais].fone : '(00) 00000-0000', mascara: (this._pais && this._pais !== 'BR') ? null : mascaraTelefone })}
                ${this._campo('telefone', t('geral.telefone'), d.telefone, { modo: 'tel', max: 20, mascara: mascaraTelefone })}</div>
              <div class="ac-par">${this._campo('cpf', (this._pais && this._pais !== 'BR') ? t('v7.doc.cpf_opcional') : 'CPF', d.cpf, { modo: 'numeric', max: 14, ph: '000.000.000-00', mascara: mascaraCpf })}
                <m3e-form-field variant="outlined"><label slot="label" for="dp-pix-tipo">PIX</label>
                  <select id="dp-pix-tipo" @change=${e => { this._pixTipo = e.target.value; this.querySelector('#dp-pix').value = ''; }}>
                    ${['cpf', 'cnpj', 'telefone', 'email', 'aleatoria'].map(v => html`<option value=${v} ?selected=${this._pixTipo === v}>${{ cpf: 'CPF', cnpj: 'CNPJ', telefone: t('geral.telefone'), email: t('geral.email'), aleatoria: t('geral.aleatoria') }[v]}</option>`)}
                  </select></m3e-form-field></div>
              ${this._campo('pix', t('perfil.chave_pix'), d.pix, { mascara: v => mascaraPix(v, this._pixTipo) })}
            </section>
            ${this._pais && this._pais !== 'BR' ? this._cartaoDocumento() : ''}
            <section class="la-cartao formulario">
              <div class="la-secao-cab"><h2>${t('v7.dp.endereco')}</h2></div>
              <div class="ac-par">${this._campo('cep', 'CEP', d.cep, { modo: 'numeric', max: 9, ph: '00000-000', onInput: e => this._cep(e), sufixo: this._cepSt === 'ok' ? html`<m3e-icon name="check_circle" class="ok"></m3e-icon>` : this._cepSt })}
                ${this._campo('numero', t('organizador.numero'), d.numero, { max: 12 })}</div>
              ${this._campo('complemento', t('organizador.complemento'), d.complemento, { max: 60 })}
              ${this._campo('rua', t('organizador.rua'), d.rua, { auto: 'street-address' })}
              <div class="ac-par">${this._campo('bairro', t('organizador.bairro'), d.bairro, { max: 80 })}
                ${this._campo('cidade', t('organizador.cidade'), d.cidade, { max: 80 })}</div>
              ${this._campo('uf', 'UF', d.uf, { max: 2, mascara: v => v.toUpperCase() })}
            </section>
            <div><button type="button" class="la-btn ouro" @click=${() => this._salvar()}><m3e-icon name="check"></m3e-icon>${t('geral.salvar')}</button></div>
          </div>
        </div>
      </div>`;
  }
}
customElements.define('la-dados-pessoais', LaDadosPessoais);
