// Datas que já chegam prontas em dia/mês/ano (resultado da Caixa, período do bolão): só para MOSTRAR na ordem do idioma.
// Em inglês (EUA) vira mês/dia/ano; nos outros quatro idiomas fica como está. Nunca usar no que é gravado nem comparado.
import { idiomaAtual } from './i18n.js';

export const dataTela = s => s == null ? '' : idiomaAtual() === 'en-US' ? String(s).replace(/(^|\D)(\d{1,2})\/(\d{1,2})(?=\/\d{4}(?!\d))/g, '$1$3/$2') : String(s);
/** Dia e mês, sem o ano ("14/12"): em inglês (EUA) o mês vem antes. */
export const diaMes = (d, m) => idiomaAtual() === 'en-US' ? m + '/' + d : d + '/' + m;
/** Período "início a fim". Em inglês o "a" não quer dizer nada, então vai um traço. */
export const periodoTela = (ini, fim) => dataTela(ini) + (/^en/.test(idiomaAtual()) ? ' – ' : ' a ') + dataTela(fim);
/** Bolão inativo: o último dia do período (dd/mm/aaaa) já passou das 13h de Brasília, como em rpc_participante_meus_boloes. Sem período, continua ativo. */
export const bolaoEncerrou = fim => { const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(fim || ''); return !!m && Date.UTC(+m[3], +m[2] - 1, +m[1], 16) <= Date.now(); };
/** Data na ordem do aparelho, igual à do campo de calendário ao lado (quem escolhe a ordem desse campo é o aparelho, não o app). */
export const dataAparelho = s => {
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(s || '');
  return m ? new Date(+m[3], m[2] - 1, +m[1]).toLocaleDateString(undefined, { day: '2-digit', month: '2-digit', year: 'numeric', calendar: 'gregory' }) : s || '';
};
