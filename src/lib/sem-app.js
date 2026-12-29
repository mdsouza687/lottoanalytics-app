// Quem está no bolão e ainda não tem conta ligada não vê o bolão nem recebe mensagem. O aviso, com os nomes, é o mesmo em
// "Adicionar participante" e em "Participantes e Financeiro" (28/12/2026: a falta de ligação passava sem ninguém perceber).
import { html } from 'lit';
import { t } from './i18n.js';

export const semApp = lista => (lista || []).filter(p => !p.participante_user_id && (p.status || 'ativo') !== 'inativo');

/** Até `max` nomes; o resto vira "e mais N". */
export function nomesCurtos(nomes, max = 3) {
  return nomes.length <= max ? nomes.join(', ') : t('v7.org.e_mais', { nomes: nomes.slice(0, max).join(', '), n: nomes.length - max });
}

export function avisoSemApp(lista) {
  const l = semApp(lista);
  return l.length ? html`<div class="faixa warn"><m3e-icon name="info"></m3e-icon><span>${t(l.length === 1 ? 'v7.org.sem_app' : 'v7.org.sem_app_n', { nomes: nomesCurtos(l.map(p => p.nome)) })}</span></div>` : '';
}
