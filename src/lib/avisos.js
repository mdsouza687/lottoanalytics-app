// Avisos curtos (snackbar) e confirmação (diálogo temado, nunca o confirm() nativo).
import { t } from './i18n.js';

export function aviso(msg, acao, cb) {
  if (window.M3eSnackbar) window.M3eSnackbar.open(msg, acao || false, cb ? { actionCallback: cb } : undefined);
}

/** Abre um diálogo de confirmação. Resolve true se a pessoa confirmar. */
export function confirmar(mensagem, rotuloConfirmar, perigoso = false) {
  return new Promise(resolve => {
    const d = document.createElement('m3e-dialog');
    d.setAttribute('alert', '');
    const p = document.createElement('p');
    p.style.cssText = 'margin:0;font-size:15px;line-height:22px';
    p.textContent = mensagem;
    const acoes = document.createElement('div');
    acoes.slot = 'actions';
    acoes.style.cssText = 'display:flex;gap:8px;justify-content:flex-end';
    const btn = (texto, valor, variante) => {
      const b = document.createElement('m3e-button');
      b.setAttribute('variant', variante);
      const a = document.createElement('m3e-dialog-action');
      a.setAttribute('return-value', valor);
      a.textContent = texto;
      b.appendChild(a);
      return b;
    };
    acoes.append(btn(t('geral.cancelar'), 'nao', 'text'), btn(rotuloConfirmar, 'sim', perigoso ? 'tonal' : 'filled'));
    d.append(p, acoes);
    (document.querySelector('m3e-theme') || document.body).appendChild(d);
    d.addEventListener('closed', () => { resolve(d.returnValue === 'sim'); d.remove(); });
    requestAnimationFrame(() => d.show());
  });
}

/** Aviso com um só botão (equivale ao laAlerta do app ativo). */
export function alertar(mensagem) {
  return new Promise(resolve => {
    const d = document.createElement('m3e-dialog');
    const p = document.createElement('p');
    p.style.cssText = 'margin:0;font-size:15px;line-height:22px';
    p.textContent = mensagem;
    const acoes = document.createElement('div');
    acoes.slot = 'actions';
    acoes.style.cssText = 'display:flex;justify-content:flex-end';
    const b = document.createElement('m3e-button');
    b.setAttribute('variant', 'filled');
    const a = document.createElement('m3e-dialog-action');
    a.setAttribute('return-value', 'ok');
    a.textContent = 'OK';
    b.appendChild(a); acoes.appendChild(b); d.append(p, acoes);
    (document.querySelector('m3e-theme') || document.body).appendChild(d);
    d.addEventListener('closed', () => { d.remove(); resolve(); });
    requestAnimationFrame(() => d.show());
  });
}
