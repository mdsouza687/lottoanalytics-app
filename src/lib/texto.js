// Textos do app ativo podem trazer marcação simples (<br/>, <b>) e emojis. Como o ativo (_iconizaTexto),
// os emojis viram ícones do sistema novo; a marcação é aplicada. Os textos são do próprio app (dicionário),
// nunca digitados por usuários — por isso podem ser renderizados como HTML.
import { unsafeHTML } from 'lit/directives/unsafe-html.js';
import { t } from './i18n.js';

const EMOJI = {
  '🎉': 'celebration', '🏆': 'trophy', '✅': 'check_circle', '✔️': 'check', '✓': 'check', '⚠️': 'warning', '⚠': 'warning',
  '📄': 'description', '💰': 'payments', '💸': 'payments', '📅': 'calendar_month', '📍': 'location_on', '🔒': 'lock', '🔓': 'lock_open',
  '✉️': 'mail', '📩': 'mail', '📨': 'mail', '🎯': 'target', '🍀': 'eco', '⭐': 'star', '❌': 'close', '⏰': 'schedule', '🕒': 'schedule',
  '📊': 'insights', '📈': 'trending_up', '🔔': 'notifications', '👤': 'person', '👥': 'groups', '🎲': 'casino', '🧾': 'receipt_long', '📎': 'attach_file', '📥': 'savings'
};
const RE = new RegExp(Object.keys(EMOJI).map(e => e.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'g');
const SVG = /<svg[\s\S]*?<\/svg>/g; // alguns textos trazem um ícone SVG embutido: o novo usa os ícones próprios

/** Texto do dicionário pronto para exibir (marcação aplicada, emojis como ícones). */
export function rico(s) {
  const limpo = String(s == null ? '' : s).replace(SVG, '').replace(RE, e => `<span class="material-symbols-outlined ico-texto" aria-hidden="true">${EMOJI[e]}</span>`);
  return unsafeHTML(limpo.trim());
}

/** Atalho: t() + rico(). */
export const tr = (chave, vars) => rico(t(chave, vars));

/** Texto puro (sem marcação, sem emoji), para títulos, rótulos e atributos. */
export const puro = s => String(s == null ? '' : s).replace(SVG, '').replace(/<[^>]+>/g, '').replace(RE, '')
  .replace(/[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}][\u{FE0F}\u{200D}]?/gu, '').replace(/\s+/g, ' ').trim();
