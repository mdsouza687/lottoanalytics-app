// Notificações push, iguais ao celular 6.2.1 (Fase 25): chegam com o app fechado. A assinatura do aparelho vai para o
// servidor pela mesma função (rpc_participante_salvar_push_subscription) e quem envia é a função enviar-push.
// A chave pública VAPID não é segredo (padrão Web Push); a privada fica só no servidor. Fora do app do Windows
// (o Desktop não tem push). No iPhone, o push só existe com o app instalado na Tela de Início.
import { sb } from './supabase.js';

const VAPID_PUBLIC_KEY = 'BFPIiL21HqG3OJSnJtgKhIqPdBsZjwn6rgiQ6eVNPAQ2OA5788mHP74QbqpUTFW5mm_hSO4Mno3G2rDe77mgIXA';
const chave = b64 => { const p = '='.repeat((4 - b64.length % 4) % 4), raw = atob((b64 + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(raw, c => c.charCodeAt(0)); };

export const pushSuportado = () => !/Electron/.test(navigator.userAgent) && 'serviceWorker' in navigator && 'PushManager' in window;
/** iPhone/iPad fora da Tela de Início: o push não aparece até instalar (não é limite do aparelho). */
export const iosSemInstalar = () => /iphone|ipad|ipod/i.test(navigator.userAgent || '') && !(('standalone' in navigator) && navigator.standalone);

async function registro() {
  // O service worker do app (vite-plugin-pwa) já traz os eventos de push; sem ele (ex.: servidor de desenvolvimento)
  // não há como assinar.
  const reg = await navigator.serviceWorker.getRegistration();
  if (reg) return reg;
  return Promise.race([navigator.serviceWorker.ready, new Promise(r => setTimeout(() => r(null), 4000))]);
}

export async function pushAtivo() {
  if (!pushSuportado()) return false;
  try { const reg = await navigator.serviceWorker.getRegistration(); return !!(reg && await reg.pushManager.getSubscription()); } catch (e) { return false; }
}

/** Pede a permissão, assina e grava no servidor. Lança erro com o motivo (o Perfil mostra a mensagem). */
export async function ativarPush() {
  const perm = await Notification.requestPermission();
  if (perm !== 'granted') { const e = new Error('permissao'); e.codigo = 'permissao'; throw e; }
  const reg = await registro();
  if (!reg) { const e = new Error('sw'); e.codigo = 'sw'; throw e; }
  const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: chave(VAPID_PUBLIC_KEY) });
  const j = sub.toJSON();
  const { error } = await sb.rpc('rpc_participante_salvar_push_subscription', { p_endpoint: j.endpoint, p_p256dh: j.keys.p256dh, p_auth: j.keys.auth });
  if (error) throw error;
}

export async function desativarPush() {
  const reg = await navigator.serviceWorker.getRegistration();
  const sub = reg ? await reg.pushManager.getSubscription() : null;
  if (sub) { await sb.rpc('rpc_participante_remover_push_subscription', { p_endpoint: sub.endpoint }); await sub.unsubscribe(); }
}
