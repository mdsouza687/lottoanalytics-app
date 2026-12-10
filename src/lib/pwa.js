import { registerSW } from 'virtual:pwa-register';
import { t } from './i18n.js';
import { mostrarNovidades } from './novidades.js';

// Instalação: o navegador oferece "Instalar o app" (Android, iPhone pelo Safari, Chrome/Edge no computador).
// Atualização: quando há versão nova, aparece um aviso com o botão "Atualizar".
let pedidoInstalacao = null;
const ouvintes = new Set();

export function podeInstalar() { return !!pedidoInstalacao; }
export function aoMudarInstalacao(f) { ouvintes.add(f); return () => ouvintes.delete(f); }
export function rodandoInstalado() {
  return matchMedia('(display-mode: standalone)').matches || navigator.standalone === true || /Electron/.test(navigator.userAgent);
}

export async function instalar() {
  if (!pedidoInstalacao) return false;
  pedidoInstalacao.prompt();
  const r = await pedidoInstalacao.userChoice;
  pedidoInstalacao = null;
  ouvintes.forEach(f => f(false));
  return r.outcome === 'accepted';
}

// Na casca do Windows: avisos da atualização automática (como o banner do Desktop atual).
function avisosElectron() {
  const up = window.lottoUpdater;
  if (!up) return;
  const aviso = (m, acao, cb) => window.M3eSnackbar && window.M3eSnackbar.open(m, acao || false, cb ? { actionCallback: cb } : undefined);
  up.onEvent(ev => {
    if (!ev) return;
    if (ev.type === 'available') aviso(t('v7.update.baixando', { v: ev.version }));
    else if (ev.type === 'downloaded') aviso(t('v7.update.pronta', { v: ev.version }), t('v7.update.instalar'), () => up.instalarAgora());
    else if (ev.type === 'updated') mostrarNovidades(ev.version); // janela de novidades, como o Desktop
  });
}

export function registrarSW() {
  avisosElectron();
  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    pedidoInstalacao = e;
    ouvintes.forEach(f => f(true));
  });
  if (!('serviceWorker' in navigator) || /Electron/.test(navigator.userAgent)) return;
  // Atualização automática, como o celular 6.2.1 (_checarVersaoNova): confere ao abrir, ao voltar para o app e a cada
  // 10 minutos; havendo versão nova, recarrega sozinho. Antes a v7 só mostrava um aviso "Atualizar" e quem não tocava
  // continuava na versão antiga (achado em produção, 10/12: correções publicadas não chegavam).
  const atualizar = registerSW({
    onNeedRefresh() { atualizar(true); },
    onRegisteredSW(_url, reg) {
      if (!reg) return;
      const checar = () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}); };
      document.addEventListener('visibilitychange', checar);
      setInterval(checar, 10 * 60 * 1000);
    }
  });
}
