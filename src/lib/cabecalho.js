import { html } from 'lit';

// Barra azul do alto de cada página no computador: o ícone da seção à esquerda do título, como na página do bolão
// (30/12/2026, pedido do usuário). No celular a barra já existia e continua sem o ícone (.cab-icone, em paginas.css).
export const iconeCab = nome => html`<span class="la-icone-q cab-icone"><m3e-icon name=${nome}></m3e-icon></span>`;
