// Popup com a explicação de uma loteria: abas Como jogar, Preços e Prêmios. Textos e números em lib/guia-loterias.js.
import { html, render } from 'lit';
import { t } from '../lib/i18n.js';
import { estiloLot } from '../lib/jogos.js';
import { nomeLoteria } from '../lib/loterias.js';
import { guiaDaLoteria } from '../lib/guia-loterias.js';
import { iconeLoteria } from './loterias-inicio.js';

const exemplo = e => html`<div class="guia-ex"><small>${e.titulo}</small>
  <div class="guia-linha"><div class="guia-bolas ${e.n.length > 7 ? 'mini' : ''}" style="--n:${e.n.length}">${e.n.map((n, i) => html`<span class="guia-b">${e.colunas ? html`<i>${e.colunas[i]}</i>` : ''}<span class="la-bola">${n}</span></span>`)}</div>
    ${e.trevos ? html`<span class="guia-grupo">${e.trevos[0]} ${e.trevos[1].map(n => html`<span class="la-bola trevo">${n}</span>`)}</span>` : ''}
    ${e.bola ? html`<span class="guia-grupo">${e.bola[0]} <span class="la-bola guia-esp">${e.bola[1]}</span></span>` : ''}</div>
  ${e.extra ? html`<p class="guia-extra">${e.extra[0]}: <b>${e.extra[1]}</b></p>` : ''}${e.mais ? html`<p class="guia-extra">${e.mais}</p>` : ''}</div>`;

const jogar = g => html`<p class="guia-resumo">${g.resumo}</p>${exemplo(g.exemplo)}
  <div class="guia-fatos">${g.fatos.map(([ic, tit, linhas]) => html`<div class="guia-fato"><m3e-icon name=${ic}></m3e-icon><div><small>${tit}</small>${linhas.map(x => html`<b>${x}</b>`)}</div></div>`)}</div>`;

const precos = g => html`${g.precos.intro ? html`<p class="guia-resumo">${g.precos.intro}</p>` : ''}
  <table class="guia-tab ${g.precos.grade ? 'grade' : g.precos.cab.length === 3 ? 'tres' : ''}"><thead>${g.precos.grade
    ? html`<tr><th scope="col" rowspan="2">${g.precos.cab[0]}</th><th scope="colgroup" colspan=${g.precos.cab.length - 1} class="grupo">${g.precos.grade}</th></tr><tr>${g.precos.cab.slice(1).map(c => html`<th scope="col">${c}</th>`)}</tr>`
    : html`<tr>${g.precos.cab.map(c => html`<th scope="col">${c}</th>`)}</tr>`}</thead>
    <tbody>${g.precos.linhas.map(l => html`<tr>${l.map(v => html`<td>${v}</td>`)}</tr>`)}</tbody></table>
  ${g.precos.nota ? html`<p class="guia-nota">${g.precos.nota}</p>` : ''}`;

const premios = g => html`<table class="guia-tab premio"><thead><tr>${g.premios.cab.map(c => html`<th scope="col">${c}</th>`)}</tr></thead>
    <tbody>${g.premios.linhas.map(([a, chance, ...v]) => html`<tr><td>${a}<small>${chance}</small></td>${v.map(x => html`<td>${x}</td>`)}</tr>`)}</tbody></table>
  <p class="guia-nota">${g.premios.nota}</p>
  ${g.blocos.map(([ic, tit, txt]) => html`<div class="guia-bloco"><m3e-icon name=${ic}></m3e-icon><div><h3>${tit}</h3><p>${txt}</p></div></div>`)}`;

/** Abre a explicação da loteria `l`. */
export function abrirGuia(l) {
  if (document.querySelector('m3e-dialog.guia')) return; // dois toques seguidos não abrem duas janelas
  const g = guiaDaLoteria(l), corpos = [jogar, precos, premios], d = document.createElement('m3e-dialog');
  let aba = 0;
  d.className = 'guia'; d.setAttribute('style', estiloLot(l));
  const pinta = () => render(html`
    <div slot="header" class="guia-cab"><div class="guia-nome">${iconeLoteria(l)}<span>${nomeLoteria(l)}</span></div>
      <div class="la-abas" role="tablist">${g.abas.map((n, i) => html`<button type="button" role="tab" aria-selected=${i === aba ? 'true' : 'false'} class=${i === aba ? 'on' : ''} @click=${() => trocar(i)}>${n}</button>`)}</div></div>
    <div class="guia-corpo" role="tabpanel">${corpos[aba](g)}</div>
    <div slot="actions" class="guia-acoes"><m3e-button variant="filled"><m3e-dialog-action return-value="ok">${t('geral.fechar')}</m3e-dialog-action></m3e-button></div>`, d);
  const trocar = i => { aba = i; pinta(); const c = d.shadowRoot && d.shadowRoot.querySelector('.content'); if (c) c.scrollTop = 0; }; // cada aba começa do alto
  pinta();
  (document.querySelector('m3e-theme') || document.body).appendChild(d);
  d.addEventListener('closed', () => d.remove());
  requestAnimationFrame(() => d.show());
}
