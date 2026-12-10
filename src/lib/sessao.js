import { sb } from './supabase.js';
import { iniciarInatividade } from './inatividade.js';
import { limparPrazoBiometria, marcarDesbloqueado } from './biometria.js';
import { aviso } from './avisos.js';
import { t } from './i18n.js';

// Estado da sessão (usuário logado) com aviso a quem estiver ouvindo.
let usuario = null;
let pronto = false;
const ouvintes = new Set();
const avisar = () => ouvintes.forEach(f => f(usuario));

export function usuarioAtual() { return usuario; }
export function sessaoPronta() { return pronto; }
export function aoMudarSessao(f) { ouvintes.add(f); return () => ouvintes.delete(f); }

export async function iniciarSessao() {
  await iniciarInatividade(); // confere os 30 min sem uso antes da primeira tela (só no celular)
  const { data } = await sb.auth.getSession();
  usuario = data.session ? data.session.user : null;
  // Biometria ligada e a sessão guardada sumiu (expirou): a biometria não renova sozinha — avisa para entrar com
  // e-mail e senha (auth.sessao_expirou_biometria, como o celular).
  try { if (!usuario && localStorage.getItem('la_biometria_ativa') === '1') setTimeout(() => aviso(t('auth.sessao_expirou_biometria')), 800); } catch (e) { /* ok */ }
  pronto = true;
  avisar();
  sb.auth.onAuthStateChange((_ev, s) => { usuario = s ? s.user : null; avisar(); });
}

export async function entrar(email, senha) {
  const { data, error } = await sb.auth.signInWithPassword({ email: email.trim(), password: senha });
  if (error) throw error;
  marcarDesbloqueado();
  return data.user;
}

export async function sair() {
  // signOut local: igual ao app atual (não derruba a sessão em outros aparelhos)
  limparPrazoBiometria(); // na próxima abertura, pede a biometria de novo (como o celular)
  await sb.auth.signOut({ scope: 'local' });
}

export function primeiroNome(u = usuario) {
  const n = (u && (u.user_metadata && (u.user_metadata.nome_completo || u.user_metadata.nome || u.user_metadata.full_name))) || (u && u.email) || '';
  return String(n).split(/[\s@]/)[0];
}
