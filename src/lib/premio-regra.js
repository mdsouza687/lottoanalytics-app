// Regra 2 da divisão do prêmio (bolões novos): Crédito no saldo e Reserva são opcionais; o PIX é obrigatório e
// recebe tudo o que sobrar. A conta oficial é a do servidor (_creditar_premio_saldo_core); aqui só prévia e documentos.
import { t } from './i18n.js';
import { sb } from './supabase.js';

const brl = v => Number(v || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const pctTexto = v => String(Math.round(Number(v == null ? 25 : v) * 100) / 100).replace('.', ',');

/** Partes de UMA cota. tetoCredito = quanto o crédito ainda pode levar por cota. */
export function dividir(porCota, { credito, reserva, preco }, tetoCredito) {
  const c = credito ? Math.min(porCota, tetoCredito) : 0;
  const r = reserva ? Math.min(porCota - c, preco || 0) : 0;
  return { credito: c, reserva: r, pix: porCota - c - r };
}

/** Configuração do bolão: { regra, credito, reserva, percentual, preco_cota }. */
export async function carregarRegra(bolaoId) {
  const { data, error } = await sb.rpc('rpc_bolao_regra_premio', { p_bolao_id: bolaoId });
  if (error) throw error;
  return data;
}

/** Trecho da divisão no Termo de Constituição e nos Termos e Condições: só o que está ligado, e sempre o PIX. */
export function htmlDivisao(cfg) {
  const preco = Number(cfg.preco_cota || 0), teto = Number(cfg.percentual) / 100 * preco;
  const c = { credito: !!cfg.credito, reserva: !!cfg.reserva, preco };
  const itens = [];
  if (c.credito) itens.push(preco > 0 ? t('v7.pr.doc_credito', { pct: pctTexto(cfg.percentual), valor: brl(teto) })
    : t('v7.pr.doc_credito_sem_valor', { pct: pctTexto(cfg.percentual) }));
  if (c.reserva) itens.push(t('v7.pr.doc_reserva', { cota: brl(preco) }));
  itens.push(t(c.credito || c.reserva ? 'v7.pr.doc_pix' : 'v7.pr.doc_so_pix'));
  return '<p>' + t('v7.pr.doc_intro') + '</p><ul>' + itens.map(i => '<li>' + i + '</li>').join('') + '</ul>'
    + ((c.credito || c.reserva) && preco > 0 ? htmlExemplos(c, teto) : '')
    + '<p>' + t('v7.pr.doc_fim') + '</p>';
}

// Tabela de exemplos com os valores do bolão; as colunas desligadas não aparecem.
function htmlExemplos(c, teto) {
  const base = c.credito ? teto : 0, p = c.preco;
  const premios = [...new Set([c.credito ? teto * 0.6 : p * 0.5, base + p * 0.6, base + p * 3, base + p * 28]
    .map(v => Math.max(1, Math.round(v))))];
  const colunas = [c.credito && ['credito', 'v7.pr.col_saldo'], c.reserva && ['reserva', 'v7.pr.col_reserva'], ['pix', 'v7.pr.col_pix']].filter(Boolean);
  const celula = (tag, x) => '<' + tag + ' style="text-align:right">' + x + '</' + tag + '>';
  return '<div style="font-size:11px;font-weight:700;margin:6px 0 3px">' + t('v7.pr.ex_titulo') + '</div>'
    + '<table><thead><tr>' + celula('th', t('v7.pr.col_premio')) + colunas.map(([, k]) => celula('th', t(k))).join('') + '</tr></thead><tbody>'
    + premios.map(v => { const d = dividir(v, c, teto); return '<tr>' + celula('td', 'R$ ' + brl(v))
      + colunas.map(([k]) => celula('td', 'R$ ' + brl(d[k]))).join('') + '</tr>'; }).join('')
    + '</tbody></table>';
}
