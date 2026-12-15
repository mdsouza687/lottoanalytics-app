import { sb, EM_RECUPERACAO } from './supabase.js';
import { concluirCadastroPendente } from './cadastro-pendente.js';
import { iniciarInatividade } from './inatividade.js';
import { limparPrazoBiometria, marcarDesbloqueado } from './biometria.js';
import { aviso } from './avisos.js';
import { t, idiomaAtual, aoMudarIdioma } from './i18n.js';

// Idioma da pessoa no servidor (_registrarIdiomaNoServidor do celular): as notificações push saem nesse idioma.
// Ao entrar, ao abrir com sessão e ao trocar de idioma. en-GB vai como en-US (o servidor só tem 4 textos).
function registrarIdioma() {
  if (!usuario) return;
  const c = idiomaAtual();
  try { Promise.resolve(sb.rpc('rpc_definir_meu_idioma', { p_idioma: c === 'en-GB' ? 'en-US' : c })).catch(() => {}); } catch (e) { /* ok */ }
  // Também nos dados da conta (user_metadata.idioma): os e-mails do Supabase (confirmação do cadastro e troca de senha) escolhem
  // o texto por esse campo. Só grava quando mudou; fora do evento de login, para não travá-lo.
  const m = usuario.user_metadata || {};
  if (m.idioma !== c) setTimeout(() => { try { Promise.resolve(sb.auth.updateUser({ data: { idioma: c } })).catch(() => {}); } catch (e) { /* ok */ } }, 0);
}
aoMudarIdioma(() => registrarIdioma());

// Estado da sessão (usuário logado) com aviso a quem estiver ouvindo.
let usuario = null;
let pronto = false;
const ouvintes = new Set();
const avisar = () => ouvintes.forEach(f => f(usuario));

// Troca de senha pelo link do e-mail: o link já entra na conta, e o app só segue depois de a pessoa escolher a senha nova.
let recuperando = EM_RECUPERACAO;
export function emRecuperacao() { return recuperando; }
export function fimRecuperacao() { recuperando = false; avisar(); }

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
  registrarIdioma();
  sb.auth.onAuthStateChange((ev, s) => {
    usuario = s ? s.user : null;
    if (ev === 'PASSWORD_RECOVERY') recuperando = true;
    if (ev === 'SIGNED_IN') registrarIdioma();
    // cadastro com e-mail confirmado agora: grava CPF, PIX e o teste de 30 dias que ficaram esperando (fora do evento, para não travar o login)
    if (s && s.user && (ev === 'SIGNED_IN' || ev === 'INITIAL_SESSION') && s.user.user_metadata && s.user.user_metadata.cadastro_pendente) setTimeout(() => concluirCadastroPendente(s.user), 0);
    avisar();
  });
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
