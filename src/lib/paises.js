// Cadastro por país (16/12/2026): todo mundo precisa de um documento para ter acesso.
// Brasil = CPF. Os outros países = lista com os documentos do próprio país + CPF (estrangeiro também pode tirar CPF).
// Do documento do país só os 4 últimos caracteres saem do aparelho (doc_ultimos); o número inteiro nunca é enviado.
import { idiomaAtual } from './i18n.js';
import { cpfValido } from './formularios.js';

// tipo: 'num' = só números; 'alfa' = letras e números. len = [mínimo, máximo] de caracteres (sem espaços e hífens).
export const PAISES = {
  BR: { ddi: '55', fone: '(00) 00000-0000', min: 10, max: 11, docs: [] },
  US: { ddi: '1', fone: '(555) 123-4567', min: 10, max: 10, estado: true,
    docs: [{ id: 'ssn', k: 'v7.pais.doc_ssn', tipo: 'num', len: [9, 9] }, { id: 'itin', k: 'v7.pais.doc_itin', tipo: 'num', len: [9, 9] },
      { id: 'state_id', k: 'v7.pais.doc_state_id', tipo: 'alfa', len: [5, 20] }] },
  GB: { ddi: '44', fone: '07123 456789', min: 10, max: 11, tiraZero: true,
    docs: [{ id: 'ni', k: 'v7.pais.doc_ni', tipo: 'alfa', len: [9, 9] }, { id: 'passport', k: 'v7.pais.doc_passaporte', tipo: 'alfa', len: [6, 12] },
      { id: 'photo_id', k: 'v7.pais.doc_foto', tipo: 'alfa', len: [6, 20] }] },
  ES: { ddi: '34', fone: '612 345 678', min: 9, max: 9,
    docs: [{ id: 'dni', k: 'v7.pais.doc_dni', tipo: 'alfa', len: [9, 9] }, { id: 'nie', k: 'v7.pais.doc_nie', tipo: 'alfa', len: [9, 9] },
      { id: 'passport', k: 'v7.pais.doc_passaporte', tipo: 'alfa', len: [6, 12] }] },
  IT: { ddi: '39', fone: '312 345 6789', min: 9, max: 10,
    docs: [{ id: 'codice_fiscale', k: 'v7.pais.doc_cf', tipo: 'alfa', len: [16, 16] }, { id: 'id_card', k: 'v7.pais.doc_id', tipo: 'alfa', len: [6, 12] },
      { id: 'passport', k: 'v7.pais.doc_passaporte', tipo: 'alfa', len: [6, 12] }] },
};
export const ORDEM_PAISES = ['BR', 'US', 'GB', 'ES', 'IT'];
export const IDADE_MINIMA = 18;

/** O estado (EUA): sigla e nome, na ordem alfabética do nome. */
export const ESTADOS_US = [['AL', 'Alabama'], ['AK', 'Alaska'], ['AZ', 'Arizona'], ['AR', 'Arkansas'], ['CA', 'California'], ['CO', 'Colorado'], ['CT', 'Connecticut'],
  ['DE', 'Delaware'], ['DC', 'District of Columbia'], ['FL', 'Florida'], ['GA', 'Georgia'], ['HI', 'Hawaii'], ['ID', 'Idaho'], ['IL', 'Illinois'], ['IN', 'Indiana'],
  ['IA', 'Iowa'], ['KS', 'Kansas'], ['KY', 'Kentucky'], ['LA', 'Louisiana'], ['ME', 'Maine'], ['MD', 'Maryland'], ['MA', 'Massachusetts'], ['MI', 'Michigan'],
  ['MN', 'Minnesota'], ['MS', 'Mississippi'], ['MO', 'Missouri'], ['MT', 'Montana'], ['NE', 'Nebraska'], ['NV', 'Nevada'], ['NH', 'New Hampshire'], ['NJ', 'New Jersey'],
  ['NM', 'New Mexico'], ['NY', 'New York'], ['NC', 'North Carolina'], ['ND', 'North Dakota'], ['OH', 'Ohio'], ['OK', 'Oklahoma'], ['OR', 'Oregon'], ['PA', 'Pennsylvania'],
  ['RI', 'Rhode Island'], ['SC', 'South Carolina'], ['SD', 'South Dakota'], ['TN', 'Tennessee'], ['TX', 'Texas'], ['UT', 'Utah'], ['VT', 'Vermont'], ['VA', 'Virginia'],
  ['WA', 'Washington'], ['WV', 'West Virginia'], ['WI', 'Wisconsin'], ['WY', 'Wyoming']];

/** País sugerido pelo idioma do app (a pessoa pode trocar). */
export function paisDoIdioma() {
  return { 'pt-BR': 'BR', 'en-US': 'US', 'en-GB': 'GB', 'es-ES': 'ES', 'it-IT': 'IT' }[idiomaAtual()] || 'BR';
}

const limpo = v => String(v || '').replace(/[\s.\-/]/g, '');

/** Documento do país válido? (o CPF, que também vale para estrangeiro, usa a conta do CPF) */
export function documentoValido(pais, tipoDoc, numero) {
  if (tipoDoc === 'cpf') return cpfValido(numero);
  const d = ((PAISES[pais] || {}).docs || []).find(x => x.id === tipoDoc);
  if (!d) return false;
  const n = limpo(numero);
  if (n.length < d.len[0] || n.length > d.len[1]) return false;
  return d.tipo === 'num' ? /^\d+$/.test(n) : /^[A-Za-z0-9]+$/.test(n);
}

/** Os 4 últimos caracteres (o que de fato vai para o servidor). */
export const ultimosDoDocumento = numero => limpo(numero).slice(-4).toUpperCase();

/** 18 anos ou mais na data de hoje. `iso` = 'AAAA-MM-DD'. */
export function maiorDeIdade(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || ''); if (!m) return false;
  const nasc = new Date(+m[1], +m[2] - 1, +m[3]); if (isNaN(nasc) || nasc.getFullYear() < 1900) return false;
  const hoje = new Date(); let idade = hoje.getFullYear() - nasc.getFullYear();
  if (hoje.getMonth() < nasc.getMonth() || (hoje.getMonth() === nasc.getMonth() && hoje.getDate() < nasc.getDate())) idade--;
  return idade >= IDADE_MINIMA;
}

/** WhatsApp de quem não é brasileiro: com "+" e o código do país (o app usa o "+" para saber que não é número do Brasil). */
export function whatsappDoPais(pais, texto) {
  const c = PAISES[pais]; let d = String(texto || '').replace(/\D/g, '');
  if (!c || pais === 'BR') return d;
  if (c.tiraZero && d.startsWith('0')) d = d.slice(1);
  if (d.startsWith(c.ddi) && d.length > c.max) d = d.slice(c.ddi.length);
  return '+' + c.ddi + d;
}
export function whatsappDoPaisValido(pais, texto) {
  const c = PAISES[pais]; if (!c) return false;
  let d = String(texto || '').replace(/\D/g, '');
  if (c.tiraZero && d.startsWith('0')) d = d.slice(1);
  return d.length >= c.min - (c.tiraZero ? 1 : 0) && d.length <= c.max;
}
