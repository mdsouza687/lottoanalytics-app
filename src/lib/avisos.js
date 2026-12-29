// Avisos curtos (snackbar) e confirmação (diálogo temado, nunca o confirm() nativo).
import { t } from './i18n.js';

export function aviso(msg, acao, cb) {
  if (window.M3eSnackbar) window.M3eSnackbar.open(msg, acao || false, cb ? { actionCallback: cb } : undefined);
}

/** Fecha o aviso curto que está na tela, só se ainda for este texto (um aviso mais novo continua aparecendo). */
export function fecharAviso(msg) {
  const a = document.querySelector('m3e-snackbar[open]');
  if (a && a.textContent.trim() === msg) window.M3eSnackbar.dismiss();
}

/** Abre um diálogo de confirmação. Resolve true se a pessoa confirmar. Opcionais: `titulo` e `cancelar` (o texto do outro botão, quando "Cancelar" não diz o que acontece). */
export function confirmar(mensagem, rotuloConfirmar, perigoso = false, { titulo = '', cancelar = '' } = {}) {
  return new Promise(resolve => {
    const d = document.createElement('m3e-dialog');
    d.setAttribute('alert', '');
    if (titulo) { const h = document.createElement('span'); h.slot = 'header'; h.textContent = titulo; d.appendChild(h); }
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
    acoes.append(btn(cancelar || t('geral.cancelar'), 'nao', 'text'), btn(rotuloConfirmar, 'sim', perigoso ? 'tonal' : 'filled'));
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

/** Motivo da exclusão (compliance, 15/12/2026): mostra o que será excluído e pede o motivo, que vai para todos os
 *  participantes e para o registro de exclusões. Com `obrigatorio`, o botão só libera com 5+ letras. Devolve o texto ou null. */
export function pedirMotivo({ titulo, explicacao, resumo, obrigatorio, rotuloConfirmar }) {
  return new Promise(resolve => {
    const d = document.createElement('m3e-dialog');
    const h = document.createElement('span'); h.slot = 'header'; h.textContent = titulo;
    const corpo = document.createElement('div'); corpo.style.cssText = 'display:flex;flex-direction:column;gap:12px';
    const p = document.createElement('p'); p.style.cssText = 'margin:0;font-size:15px;line-height:22px'; p.textContent = explicacao;
    corpo.appendChild(p);
    if (resumo) { const r = document.createElement('pre'); r.className = 'motivo-resumo'; r.textContent = resumo; corpo.appendChild(r); }
    const campo = document.createElement('m3e-form-field'); campo.setAttribute('variant', 'outlined'); campo.style.width = '100%';
    const lb = document.createElement('label'); lb.slot = 'label'; lb.textContent = t('v7.exc.motivo');
    const tx = document.createElement('textarea'); tx.rows = 3; tx.maxLength = 500;
    campo.append(lb, tx); corpo.appendChild(campo);
    const acoes = document.createElement('div'); acoes.slot = 'actions'; acoes.style.cssText = 'display:flex;gap:8px;justify-content:flex-end';
    const cancelar = document.createElement('m3e-button'); cancelar.setAttribute('variant', 'text');
    const ca = document.createElement('m3e-dialog-action'); ca.setAttribute('return-value', 'nao'); ca.textContent = t('geral.cancelar'); cancelar.appendChild(ca);
    const ok = document.createElement('m3e-button'); ok.setAttribute('variant', 'filled');
    const oa = document.createElement('m3e-dialog-action'); oa.setAttribute('return-value', 'sim'); oa.textContent = rotuloConfirmar || t('geral.continuar'); ok.appendChild(oa);
    const conferir = () => { const curto = obrigatorio && tx.value.trim().length < 5; ok.toggleAttribute('disabled', curto); };
    tx.addEventListener('input', conferir); conferir();
    acoes.append(cancelar, ok);
    d.append(h, corpo, acoes);
    (document.querySelector('m3e-theme') || document.body).appendChild(d);
    d.addEventListener('closed', () => { const v = tx.value.trim(); resolve(d.returnValue === 'sim' && (!obrigatorio || v.length >= 5) ? v : null); d.remove(); });
    requestAnimationFrame(() => { d.show(); setTimeout(() => tx.focus(), 60); });
  });
}
