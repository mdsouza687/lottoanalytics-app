// Desbloqueio por biometria, igual ao celular 6.2.1 (WebAuthn local, sem nada no servidor): não é outra forma de entrar
// na conta — depois do login normal neste aparelho, a digital/Face ID destrava a sessão que já está guardada. Vale por
// 30 minutos (Fase 152: não pede de novo a cada atualização da página). Mesmas chaves do celular (la_biometria_*),
// então quem já ativou continua ativado depois da troca de versão. Fica fora do app do Windows (o Desktop não tem).
import { sb } from './supabase.js';

const CRED = 'la_biometria_cred', ATIVA = 'la_biometria_ativa', OK_ATE = 'la_biometria_ok_ate';
const PRAZO = 30 * 60 * 1000;
const ouvintes = new Set();
const avisar = () => ouvintes.forEach(f => f());
export const aoMudarBiometria = f => { ouvintes.add(f); return () => ouvintes.delete(f); };

const b64 = buf => { const b = new Uint8Array(buf); let s = ''; for (let i = 0; i < b.length; i++) s += String.fromCharCode(b[i]); return btoa(s); };
const buf = s => { const bin = atob(s), b = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i); return b.buffer; };
const ler = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };

export async function biometriaDisponivel() {
  if (/Electron/.test(navigator.userAgent) || !(window.PublicKeyCredential && navigator.credentials)) return false;
  try { return await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable(); } catch (e) { return false; }
}
export const biometriaAtiva = () => ler(ATIVA) === '1' && !!ler(CRED);
/** Sessão aberta com biometria ligada e fora do prazo de 30 min → mostrar a tela de desbloqueio. */
export const precisaDesbloquear = () => biometriaAtiva() && Date.now() >= (parseInt(ler(OK_ATE) || '0', 10) || 0);

export async function ativarBiometria(email, nomeApp) {
  const cred = await navigator.credentials.create({ publicKey: {
    challenge: crypto.getRandomValues(new Uint8Array(32)),
    rp: { name: nomeApp || 'LottoAnalytics Participante' },
    user: { id: crypto.getRandomValues(new Uint8Array(16)), name: email || 'participante', displayName: email || 'Participante' },
    pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
    authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required' },
    timeout: 60000
  } });
  localStorage.setItem(CRED, b64(cred.rawId)); localStorage.setItem(ATIVA, '1');
  localStorage.setItem(OK_ATE, String(Date.now() + PRAZO)); // acabou de confirmar: não pede de novo agora
  avisar();
}
export function desativarBiometria() {
  [CRED, ATIVA, OK_ATE].forEach(k => { try { localStorage.removeItem(k); } catch (e) { /* ok */ } });
  avisar();
}
export async function desbloquear() {
  const c = ler(CRED); if (!c) return false;
  try {
    await navigator.credentials.get({ publicKey: { challenge: crypto.getRandomValues(new Uint8Array(32)), allowCredentials: [{ id: buf(c), type: 'public-key' }], userVerification: 'required', timeout: 60000 } });
    localStorage.setItem(OK_ATE, String(Date.now() + PRAZO)); avisar(); return true;
  } catch (e) { return false; }
}
/** "Entrar com e-mail e senha": desliga a biometria neste aparelho e sai (como o celular). */
export async function entrarComSenha() {
  try { localStorage.removeItem(ATIVA); localStorage.removeItem(OK_ATE); } catch (e) { /* ok */ }
  await sb.auth.signOut({ scope: 'local' }); avisar();
}
/** Acabou de entrar com e-mail e senha: não pede a biometria em seguida. */
export function marcarDesbloqueado() { try { if (biometriaAtiva()) localStorage.setItem(OK_ATE, String(Date.now() + PRAZO)); } catch (e) { /* ok */ } }
/** 30 min sem uso com a biometria ligada: tranca o app (a sessão continua) — volta só com a digital/Face ID (12/12/2026). */
export function bloquearPorInatividade() { try { localStorage.removeItem(OK_ATE); } catch (e) { /* ok */ } avisar(); }
/** Ao sair da conta, a próxima abertura pede a biometria de novo. */
export function limparPrazoBiometria() { try { localStorage.removeItem(OK_ATE); } catch (e) { /* ok */ } }
