import { html } from 'lit';
import { t } from '../lib/i18n.js';

// Bolões ativos e inativos sempre separados: as mesmas abas na tela Bolões e nas listas do organizador, e dois grupos nos campos "Bolão".
export const separar = lista => ({ ativos: lista.filter(b => !b.encerrado), inativos: lista.filter(b => b.encerrado) });

/** "Ativos (n) | Inativos (n)". `novas` diz quantas mensagens novas há em cada aba (só na tela de mensagens). */
export const abasBoloes = (lista, aberta, escolher, novas = () => 0) => { const g = separar(lista); return html`
  <div class="la-abas" role="tablist">${['ativos', 'inativos'].map(id => html`
    <button type="button" role="tab" aria-selected=${aberta === id ? 'true' : 'false'} class=${aberta === id ? 'on' : ''} @click=${() => escolher(id)}>${t('boloes.' + id + '_n', { n: g[id].length })}${novas(g[id]) ? html` <span class="tag perigo-tag">${novas(g[id])}</span>` : ''}</button>`)}
  </div>`; };

/** Aba sem nenhum bolão. */
export const abaVazia = aberta => html`<div class="la-vazio"><m3e-icon name="groups"></m3e-icon><span>${t(aberta === 'inativos' ? 'boloes.nenhum_inativo' : 'boloes.nenhum_ativo')}</span></div>`;

/** Opções de um campo "Bolão": os ativos primeiro e os inativos num grupo à parte. Sem inativos, a lista fica simples. */
export function opcoesBoloes(lista, escolhido) {
  const { ativos, inativos } = separar(lista), op = b => html`<option value=${b.id} ?selected=${b.id === escolhido}>${b.nome}</option>`;
  if (!inativos.length) return ativos.map(op);
  return html`${ativos.length ? html`<optgroup label=${t('boloes.ativos_n', { n: ativos.length })}>${ativos.map(op)}</optgroup>` : ''}
    <optgroup label=${t('boloes.inativos_n', { n: inativos.length })}>${inativos.map(op)}</optgroup>`;
}
