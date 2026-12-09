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
export function alertar(mensagem, titulo) {
  return new Promise(resolve => {
    const d = document.createElement('m3e-dialog');
    if (titulo) { const h = document.createElement('span'); h.slot = 'header'; h.textContent = titulo; d.appendChild(h); }
    const p = document.createElement('p');
    p.style.cssText = 'margin:0;font-size:15px;line-height:22px;white-space:pre-line';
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

/** Pede um texto (equivale ao prompt() — que não existe no Windows/Electron). Resolve o texto, ou null se cancelar. */
export function pedirTexto(mensagem, tipo = 'text', valorInicial = '') {
  return new Promise(resolve => {
    const d = document.createElement('m3e-dialog');
    const p = document.createElement('p');
    p.style.cssText = 'margin:0 0 12px;font-size:15px;line-height:22px';
    p.textContent = mensagem;
    const campo = document.createElement('m3e-form-field');
    campo.setAttribute('variant', 'outlined');
    campo.style.width = '100%';
    const inp = document.createElement('input');
    inp.type = tipo;
    inp.value = valorInicial || '';
    campo.appendChild(inp);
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
    acoes.append(btn(t('geral.cancelar'), 'nao', 'text'), btn(t('geral.continuar'), 'sim', 'filled'));
    d.append(p, campo, acoes);
    (document.querySelector('m3e-theme') || document.body).appendChild(d);
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); d.hide('sim'); } });
    d.addEventListener('closed', () => { resolve(d.returnValue === 'sim' ? inp.value : null); d.remove(); });
    requestAnimationFrame(() => { d.show(); setTimeout(() => inp.focus(), 50); });
  });
}
