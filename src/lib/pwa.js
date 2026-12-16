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

// Faixa FIXA no meio da tela, como o Desktop 6.2.1: fica até a pessoa instalar (a mensagem rápida de antes sumia em poucos
// segundos e passava despercebida — achado em 15/12/2026, atualização baixada e ninguém viu).
function bannerAtualizacaoPronta(versao, instalar) {
  if (document.getElementById('banner-update-pronta')) return;
  const b = document.createElement('div'); b.id = 'banner-update-pronta'; b.setAttribute('role', 'alert');
  b.style.cssText = 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:2147483000;display:flex;align-items:center;gap:16px;padding:14px 20px;border-radius:16px;background:#272e3e;color:#fff;border:2px solid #face4b;box-shadow:0 10px 40px rgba(0,0,0,.45);font:600 14px/1.35 Plus Jakarta Sans Variable,Segoe UI,system-ui,sans-serif;max-width:min(92vw,560px)';
  const tx = document.createElement('span'); tx.textContent = t('v7.update.pronta', { v: versao });
  const bt = document.createElement('button'); bt.textContent = t('v7.update.instalar');
  bt.style.cssText = 'border:none;border-radius:12px;padding:10px 18px;background:#face4b;color:#2a1f00;font:800 13px Plus Jakarta Sans Variable,Segoe UI,system-ui,sans-serif;cursor:pointer;white-space:nowrap';
  bt.onclick = () => { bt.disabled = true; bt.textContent = t('v7.update.instalando'); instalar(); };
  b.append(tx, bt); document.body.appendChild(b);
}

// Na casca do Windows: avisos da atualização automática (como o banner do Desktop atual).
function avisosElectron() {
  const up = window.lottoUpdater;
  if (!up) return;
  const aviso = (m, acao, cb) => window.M3eSnackbar && window.M3eSnackbar.open(m, acao || false, cb ? { actionCallback: cb } : undefined);
  up.onEvent(ev => {
    if (!ev) return;
    if (ev.type === 'available') aviso(t('v7.update.baixando', { v: ev.version }));
    else if (ev.type === 'downloaded') bannerAtualizacaoPronta(ev.version, () => up.instalarAgora());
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
