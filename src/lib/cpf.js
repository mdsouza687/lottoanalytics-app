// Por que o CPF é obrigatório (administrador e participantes): explicação em diálogo, aberta pelo botão ao lado do campo
// e também sozinha quando alguém tenta seguir sem CPF (pedido do usuário, 09/12).
import { html } from 'lit';
import { t } from './i18n.js';
import { alertar } from './avisos.js';

export const explicarCpf = () => alertar(t('v7.doc.porque_texto'), t('v7.doc.porque_titulo'));

/** Botão "Por que o CPF é obrigatório?" para pôr embaixo do campo. */
export const botaoPorqueCpf = () => html`<button type="button" class="link-porque" @click=${explicarCpf}>
  <m3e-icon name="help"></m3e-icon>${t('v7.doc.porque_titulo')}</button>`;
