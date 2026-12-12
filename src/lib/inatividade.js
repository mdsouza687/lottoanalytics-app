// Inatividade, igual ao app ativo (LA_INATIVIDADE, pedido de 08/12/2026, SÓ no celular):
// 30 minutos sem usar (tocar, rolar, digitar) = precisa entrar de novo. A última atividade fica no aparelho;
// a conferência roda ao abrir, ao voltar para o app e a cada 30 s. Saída só neste aparelho (scope 'local').
// No app único, "celular" = aparelho de toque e fora do Electron (o Desktop não tem essa regra).
import { sb } from './supabase.js';
import { biometriaAtiva, bloquearPorInatividade } from './biometria.js';

const LIMITE = 30 * 60 * 1000;
const CHAVE = 'la_ultima_atividade';
export const CHAVE_AVISO = 'la7_aviso_inatividade';
let ultGrava = 0, encerrando = false;

const ehCelular = () => !/Electron/.test(navigator.userAgent) && matchMedia('(pointer: coarse)').matches;
const ler = () => { try { return parseInt(localStorage.getItem(CHAVE) || '0', 10) || 0; } catch (e) { return 0; } };
function marcar(forcar) {
  const agora = Date.now();
  if (!forcar && agora - ultGrava < 5000) return; // grava no máximo a cada 5 s
  ultGrava = agora;
  try { localStorage.setItem(CHAVE, String(agora)); } catch (e) {}
}
const expirou = ult => !!ult && Date.now() - ult >= LIMITE;

async function encerrar() {
  if (encerrando) return; encerrando = true;
  try {
    // biometria ligada: não sai da conta, só tranca — a tela de desbloqueio pede apenas a digital/Face ID
    if (biometriaAtiva()) { bloquearPorInatividade(); marcar(true); return; }
    try { sessionStorage.setItem(CHAVE_AVISO, '1'); } catch (e) {}
    await sb.auth.signOut({ scope: 'local' }).catch(() => {});
    marcar(true);
  } finally { encerrando = false; }
}

async function verificar() {
  if (encerrando || !expirou(ler())) return;
  const { data } = await sb.auth.getSession().catch(() => ({ data: null }));
  if (data && data.session) await encerrar(); // sem sessão (tela de entrada) não há o que encerrar
}

/** Liga a regra. Deve rodar antes da primeira tela, para conferir a abertura. */
export async function iniciarInatividade() {
  if (!ehCelular()) return;
  const naAbertura = ler();
  if (!naAbertura) marcar(true);
  else if (expirou(naAbertura)) await verificar();
  ['pointerdown', 'touchstart', 'mousedown', 'keydown', 'wheel', 'scroll', 'input'].forEach(ev =>
    document.addEventListener(ev, () => marcar(false), { capture: true, passive: true }));
  document.addEventListener('visibilitychange', () => { if (!document.hidden) verificar(); });
  window.addEventListener('pageshow', e => { if (e && e.persisted) verificar(); });
  setInterval(() => { if (!document.hidden) verificar(); }, 30000);
}
