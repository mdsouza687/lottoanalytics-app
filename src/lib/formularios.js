// Regras de formulário iguais às do app atual (cadastro, CPF, WhatsApp, PIX, e-mail).
export const DOMINIOS_EMAIL_COMUNS = ['gmail.com', 'hotmail.com', 'outlook.com', 'yahoo.com', 'yahoo.com.br', 'hotmail.com.br',
  'outlook.com.br', 'live.com', 'icloud.com', 'bol.com.br', 'uol.com.br', 'terra.com.br', 'globo.com', 'r7.com'];

export const emailValido = e => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
export const whatsappValido = v => { const d = (v || '').replace(/\D/g, ''); return d.length === 10 || d.length === 11; };
export const cpfCompleto = v => (v || '').replace(/\D/g, '').length === 11;

function distancia(a, b) {
  const m = a.length, n = b.length, d = [];
  for (let i = 0; i <= m; i++) d[i] = [i];
  for (let j = 0; j <= n; j++) d[0][j] = j;
  for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++)
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[m][n];
}

/** Domínio provavelmente digitado errado (1 letra de diferença de um conhecido) → sugestão; senão null. */
export function sugerirDominio(email) {
  const m = /@([^\s@]+)$/.exec(email); if (!m) return null;
  const dom = m[1].toLowerCase();
  if (DOMINIOS_EMAIL_COMUNS.includes(dom)) return null;
  let melhor = null, dist = 99;
  for (const d of DOMINIOS_EMAIL_COMUNS) { const x = distancia(dom, d); if (x < dist) { dist = x; melhor = d; } }
  return melhor && dist > 0 && dist <= 1 ? melhor : null;
}

export function mascaraCpf(v) {
  const d = (v || '').replace(/\D/g, '').slice(0, 11);
  return d.replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})\.(\d{3})(\d)/, '$1.$2.$3').replace(/(\d{3})\.(\d{3})\.(\d{3})(\d)/, '$1.$2.$3-$4');
}
export function mascaraCnpj(v) {
  const c = (v || '').replace(/\D/g, '').slice(0, 14);
  return c.replace(/(\d{2})(\d)/, '$1.$2').replace(/(\d{2})\.(\d{3})(\d)/, '$1.$2.$3').replace(/\.(\d{3})(\d)/, '.$1/$2').replace(/(\d{4})(\d)/, '$1-$2');
}
export function mascaraPix(v, tipo) {
  if (tipo === 'cpf') return mascaraCpf(v);
  if (tipo === 'cnpj') return mascaraCnpj(v);
  return v; // telefone, e-mail e aleatória: sem máscara
}
export function mascaraTelefone(v) {
  const d = (v || '').replace(/\D/g, '').slice(0, 11);
  if (d.length <= 2) return d;
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

/** CPF válido de verdade (11 dígitos e dígitos verificadores; recusa sequências como 111.111.111-11). */
export function cpfValido(v) {
  const d = (v || '').replace(/\D/g, '');
  if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;
  const dv = n => { let s = 0; for (let i = 0; i < n; i++) s += Number(d[i]) * (n + 1 - i); const r = (s * 10) % 11; return r === 10 ? 0 : r; };
  return dv(9) === Number(d[9]) && dv(10) === Number(d[10]);
}
/** CNPJ válido (14 dígitos e dígitos verificadores). */
export function cnpjValido(v) {
  const d = (v || '').replace(/\D/g, '');
  if (d.length !== 14 || /^(\d)\1{13}$/.test(d)) return false;
  const dv = n => { const p = n === 12 ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2] : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]; let s = 0; for (let i = 0; i < n; i++) s += Number(d[i]) * p[i]; const r = s % 11; return r < 2 ? 0 : 11 - r; };
  return dv(12) === Number(d[12]) && dv(13) === Number(d[13]);
}
