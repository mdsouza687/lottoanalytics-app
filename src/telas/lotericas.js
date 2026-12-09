import { LitElement, html } from 'lit';
import { t, idiomaAtual } from '../lib/i18n.js';
import { rico } from '../lib/texto.js';

// Lotéricas próximas, no modo do app ativo (chave do Google vazia por custo → "mapa simples"):
// pede a posição do aparelho; mostra o mapa do Google embutido com "lotérica" perto dali (ou da cidade/bairro
// digitado); botões "Minha posição" e "Abrir no Google Maps"; tom de dia ou de noite pelo nascer/pôr do sol no local.
const urlMapa = (lat, lng, txt) => lat != null
  ? `https://maps.google.com/maps?q=lot%C3%A9rica&ll=${lat},${lng}&z=15&hl=${encodeURIComponent(idiomaAtual())}&output=embed`
  : `https://maps.google.com/maps?q=${encodeURIComponent('lotérica ' + txt)}&z=14&hl=${encodeURIComponent(idiomaAtual())}&output=embed`;
const urlExterna = (lat, lng, txt) => lat != null ? `https://www.google.com/maps/search/lot%C3%A9rica/@${lat},${lng},15z` : 'https://www.google.com/maps/search/' + encodeURIComponent('lotérica ' + txt);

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
  static properties = { _estado: { state: true }, _lat: { state: true }, _lng: { state: true }, _txt: { state: true } };
  createRenderRoot() { return this; }
  connectedCallback() { super.connectedCallback(); this._localizar(); this._timer = setInterval(() => this.requestUpdate(), 60000); }
  disconnectedCallback() { super.disconnectedCallback(); clearInterval(this._timer); }

  _localizar() {
    this._estado = 'localizando';
    if (!navigator.geolocation) { this._estado = 'sem-local'; return; }
    navigator.geolocation.getCurrentPosition(
      p => { this._lat = p.coords.latitude.toFixed(5); this._lng = p.coords.longitude.toFixed(5); this._txt = ''; this._estado = 'mapa'; },
      () => { this._estado = 'sem-local'; },
      { enableHighAccuracy: false, timeout: 12000, maximumAge: 300000 });
  }
  _buscar() {
    const v = (this.querySelector('.mp-texto').value || '').trim(); if (!v) return;
    this._lat = null; this._lng = null; this._txt = v; this._estado = 'mapa';
  }
  _busca() {
    return html`<div class="msg-envio"><input class="msg-entrada mp-texto" .value=${this._txt || ''} placeholder=${t('mapa.campo_ph')} @keydown=${e => { if (e.key === 'Enter') this._buscar(); }}>
      <m3e-button variant="filled" @click=${() => this._buscar()}>${t('mapa.buscar')}</m3e-button></div>`;
  }

  render() {
    const dia = ehDia(this._lat != null ? +this._lat : null, this._lng != null ? +this._lng : null);
    let corpo;
    if (this._estado === 'localizando') corpo = html`<div class="centro" style="min-height:30dvh"><m3e-loading-indicator aria-label=${t('mapa.localizando')}></m3e-loading-indicator></div>`;
    else if (this._estado === 'sem-local') corpo = html`<section class="painel"><p class="meta">${rico(t('mapa.sem_local'))}</p>${this._busca()}</section>`;
    else corpo = html`
      <div class="mp-mapa ${dia ? 'dia' : 'noite'}"><iframe src=${urlMapa(this._lat, this._lng, this._txt)} title=${t('mapa.titulo')} loading="lazy" referrerpolicy="no-referrer-when-downgrade" allowfullscreen></iframe></div>
      ${this._busca()}
      <div class="botoes-acao">
        <m3e-button variant="tonal" @click=${() => this._localizar()}><m3e-icon slot="icon" name="my_location"></m3e-icon>${t('mapa.minha_posicao')}</m3e-button>
        <m3e-button variant="outlined" @click=${() => window.open(urlExterna(this._lat, this._lng, this._txt), '_blank', 'noopener')}><m3e-icon slot="icon" name="map"></m3e-icon>${t('mapa.abrir_google')}</m3e-button>
      </div>
      <p class="meta">${rico(t('mapa.fonte'))}</p>`;
    return html`<div class="tela" style="max-width:960px"><header><h1>${t('mapa.titulo')}</h1><p class="meta">${rico(t('mapa.privacidade'))}</p></header>${corpo}</div>`;
  }
}
customElements.define('la-lotericas', LaLotericas);
