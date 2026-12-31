import { LitElement, html } from 'lit';
import { t, idiomaAtual } from '../lib/i18n.js';
import { rico } from '../lib/texto.js';
import { rpc } from '../lib/supabase.js';
import { iconeCab } from '../lib/cabecalho.js';

// Lotéricas próximas, no modo do app ativo (chave do Google vazia por custo → "mapa simples"):
// pede a posição do aparelho; mostra o mapa do Google embutido com "lotérica" perto dali (ou da cidade/bairro
// digitado); botões "Minha posição" e "Abrir no Google Maps"; tom de dia ou de noite pelo nascer/pôr do sol no local.
// Outro lugar (29/12/2026, pedido do usuário): a pessoa digita o CEP ou o nome e busca.
//  - CEP: o mapa simples não entende CEP (um de São Paulo abria em Vila Velha); o ViaCEP dá o endereço e a busca vai por ele.
//  - Nome: "em <lugar>, Brasil" e sem zoom fixo. Só com o nome, o Google misturava lotéricas da região de quem busca
//    (Manaus mostrava o Brasil inteiro) e, com zoom fixo, Florianópolis abria no mar.
const urlMapa = (lat, lng, busca) => lat != null
  ? `https://maps.google.com/maps?q=lot%C3%A9rica&ll=${lat},${lng}&z=15&hl=${encodeURIComponent(idiomaAtual())}&output=embed`
  : `https://maps.google.com/maps?q=${encodeURIComponent(busca)}&hl=${encodeURIComponent(idiomaAtual())}&output=embed`;
const urlExterna = (lat, lng, busca) => lat != null ? `https://www.google.com/maps/search/lot%C3%A9rica/@${lat},${lng},15z` : 'https://www.google.com/maps/search/' + encodeURIComponent(busca || 'lotérica');
// o CEP no que foi digitado ("01001-000", "CEP 01001000"); '' = só números, mas não é CEP; null = nome de lugar
const numeroDoCep = v => { const m = /(?:^|\D)(\d{2}\.?\d{3}[-\s]?\d{3})(?!\d)/.exec(v); return m ? m[1].replace(/\D/g, '') : /^[\d.\-\s]+$/.test(v) ? '' : null; };
async function enderecoDoCep(cep) {
  if (cep.length !== 8) return null;
  try {
    const d = await (await fetch('https://viacep.com.br/ws/' + cep + '/json/', AbortSignal.timeout ? { signal: AbortSignal.timeout(10000) } : {})).json();
    return d && !d.erro ? [d.logradouro, d.bairro, d.localidade + ' - ' + d.uf].filter(Boolean).join(', ') : null;
  } catch (e) { return null; }
}

// Mesmo cálculo do ativo (_mpEhDia): dia se o sol está acima do horizonte na posição informada.
function ehDia(lat, lng, d = new Date()) {
  const padrao = d.getHours() >= 6 && d.getHours() < 18;
  try {
    if (lat == null || lng == null || isNaN(lat) || isNaN(lng)) return padrao;
    const rad = Math.PI / 180, n = Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 864e5), g = (360 / 365) * (n - 1) * rad;
    const eqt = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
    const dec = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
    const cosHa = Math.cos(90.833 * rad) / (Math.cos(lat * rad) * Math.cos(dec)) - Math.tan(lat * rad) * Math.tan(dec);
    if (isNaN(cosHa)) return padrao; if (cosHa > 1) return false; if (cosHa < -1) return true;
    const ha = Math.acos(cosHa) / rad, nascer = 720 - 4 * (lng + ha) - eqt, por = 720 - 4 * (lng - ha) - eqt;
    const agora = d.getUTCHours() * 60 + d.getUTCMinutes() + d.getUTCSeconds() / 60;
    return ((agora - nascer) % 1440 + 1440) % 1440 < ((por - nascer) % 1440 + 1440) % 1440;
  } catch (e) { return padrao; }
}

class LaLotericas extends LitElement {
  static properties = { _estado: { state: true }, _lat: { state: true }, _lng: { state: true }, _txt: { state: true }, _pais: { state: true }, _buscando: { state: true }, _semCep: { state: true } };
  createRenderRoot() { return this; }
  connectedCallback() { super.connectedCallback(); this._pais = 'BR'; this._pedido = 0; this._localizar(); this._verPais(); this._timer = setInterval(() => this.requestUpdate(), 60000); }
  disconnectedCallback() { super.disconnectedCallback(); clearInterval(this._timer); }

  // CEP só existe em cadastro do Brasil; nos outros países a busca continua só pelo nome
  async _verPais() { try { const r = await rpc('rpc_participante_obter_perfil_pais'); this._pais = ((Array.isArray(r) ? r[0] : r) || {}).pais || 'BR'; } catch (e) {} }

  // A busca vale mais que a posição: se a pessoa já buscou outro lugar, a posição que chega depois não troca o mapa
  _localizar() {
    const pedido = ++this._pedido; this._semCep = false; this._estado = 'localizando';
    if (!navigator.geolocation) { this._estado = 'sem-local'; return; }
    navigator.geolocation.getCurrentPosition(
      p => { if (pedido !== this._pedido) return; this._lat = p.coords.latitude.toFixed(5); this._lng = p.coords.longitude.toFixed(5); this._txt = ''; this._estado = 'mapa'; },
      () => { if (pedido === this._pedido) this._estado = 'sem-local'; },
      { enableHighAccuracy: false, timeout: 12000, maximumAge: 300000 });
  }
  _minhaPosicao() { this.querySelector('.mp-texto').value = ''; this._txt = ''; this._localizar(); }
  async _buscar() {
    const v = (this.querySelector('.mp-texto').value || '').trim(); if (!v || this._buscando) return;
    const br = this._pais === 'BR', cep = br ? numeroDoCep(v) : null;
    let busca = br ? 'lotérica em ' + v + ', Brasil' : 'lotérica ' + v;
    if (cep != null) {
      this._buscando = true; const endereco = await enderecoDoCep(cep); this._buscando = false;
      if (!endereco) { this._semCep = true; return; }
      busca = 'lotérica perto de ' + endereco;
    }
    this._pedido++; this._semCep = false; this._lat = null; this._lng = null; this._txt = v; this._lugar = busca; this._estado = 'mapa';
  }
  _busca() {
    const ph = t(this._pais === 'BR' ? 'mapa.campo_ph_cep' : 'mapa.campo_ph');
    return html`<div class="lo-busca"><input class="mp-texto lo-campo" .value=${this._txt || ''} placeholder=${ph} aria-label=${ph} @input=${() => { this._semCep = false; }} @keydown=${e => { if (e.key === 'Enter') this._buscar(); }}>
      <button type="button" class="la-btn ouro" ?disabled=${this._buscando} @click=${() => this._buscar()}><m3e-icon name="search"></m3e-icon>${t('mapa.buscar')}</button></div>
      ${this._semCep ? html`<p class="lo-sem-cep" role="alert">${t('mapa.cep_nao_encontrado')}</p>` : ''}`;
  }

  render() {
    const dia = ehDia(this._lat != null ? +this._lat : null, this._lng != null ? +this._lng : null);
    let corpo;
    if (this._estado === 'sem-local') corpo = html`<section class="la-cartao"><p class="la-linha-sub" style="white-space:normal">${rico(t(this._pais === 'BR' ? 'mapa.sem_local_cep' : 'mapa.sem_local'))}</p>${this._busca()}</section>`;
    else corpo = html`
      <section class="la-cartao">${this._busca()}
        <div class="lo-acoes">
          <button type="button" class="la-btn" @click=${() => this._minhaPosicao()}><m3e-icon name="my_location"></m3e-icon>${t('mapa.minha_posicao')}</button>
          <button type="button" class="la-btn" @click=${() => window.open(urlExterna(this._lat, this._lng, this._lugar), '_blank', 'noopener')}><m3e-icon name="map"></m3e-icon>${t('mapa.abrir_google')}</button>
        </div></section>
      <section class="la-cartao lo-mapa-cartao">${this._estado === 'localizando' ? html`<div class="mp-mapa"><div class="la-esqueleto" style="height:100%" role="status" aria-label=${t('mapa.localizando')}></div></div>`
        : html`<div class="mp-mapa ${dia ? 'dia' : 'noite'}"><iframe src=${urlMapa(this._lat, this._lng, this._lugar)} title=${t('mapa.titulo')} loading="lazy" referrerpolicy="no-referrer-when-downgrade" allowfullscreen></iframe></div>`}</section>
      <p class="la-linha-sub" style="white-space:normal">${rico(t('mapa.fonte'))}</p>`;
    return html`<div class="lo"><header class="la-cab">${iconeCab('location_on')}<div><h1>${t('mapa.titulo')}</h1><p>${rico(t('mapa.privacidade'))}</p></div></header>${corpo}</div>`;
  }
}
customElements.define('la-lotericas', LaLotericas);
