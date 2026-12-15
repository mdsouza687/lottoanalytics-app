// Lista de opções no visual do app no lugar da lista do sistema (Android/Windows) — pedido de 15/12/2026: "todas as telas
// devem seguir o design do app, nada default do Android". Vale para TODO <select> do app (telas novas e as do código antigo,
// como as Análises), sem mexer em cada tela: ao tocar no campo, abre esta folha; a escolha muda o <select> e dispara
// 'input' e 'change' como antes, então toda a lógica das telas continua igual. Teclado: Enter/Espaço/Alt+↓ abrem a folha;
// setas continuam mudando o valor direto, como num campo comum.
import { t } from './i18n.js';

let aberto = null;

// texto do rótulo SEM o texto das opções (nas telas antigas o <label> envolve o próprio <select>)
const textoSem = (el, sel) => { if (!el) return ''; const c = el.cloneNode(true); c.querySelectorAll('select, option').forEach(x => x.remove()); return c.textContent.replace(/\s+/g, ' ').trim(); };
function rotuloDo(sel) {
  const ff = sel.closest('m3e-form-field'); const lb = ff && ff.querySelector('label');
  return (sel.getAttribute('aria-label') || textoSem(sel.labels && sel.labels[0], sel) || textoSem(lb, sel) || '').trim();
}

function fechar(devolverFoco = true) {
  if (!aberto) return;
  const { fundo, sel } = aberto; aberto = null;
  fundo.classList.remove('on');
  setTimeout(() => fundo.remove(), 180);
  document.removeEventListener('keydown', teclas, true);
  if (devolverFoco) try { sel.focus({ preventScroll: true }); } catch (e) { /* ok */ }
}

function escolher(sel, valor) {
  if (sel.value !== valor) {
    sel.value = valor;
    sel.dispatchEvent(new Event('input', { bubbles: true }));
    sel.dispatchEvent(new Event('change', { bubbles: true }));
  }
  fechar();
}

function teclas(e) {
  if (!aberto) return;
  const itens = [...aberto.lista.querySelectorAll('.sel-item:not([disabled])')];
  const i = itens.indexOf(document.activeElement);
  if (e.key === 'Escape') { e.preventDefault(); fechar(); }
  else if (e.key === 'ArrowDown') { e.preventDefault(); (itens[i + 1] || itens[0]).focus(); }
  else if (e.key === 'ArrowUp') { e.preventDefault(); (itens[i - 1] || itens[itens.length - 1]).focus(); }
  else if (e.key === 'Tab') { e.preventDefault(); }
}

export function abrirSeletor(sel) {
  if (aberto || sel.disabled || sel.multiple) return;
  const fundo = document.createElement('div'); fundo.className = 'sel-fundo';
  const folha = document.createElement('div'); folha.className = 'sel-folha'; folha.setAttribute('role', 'dialog'); folha.setAttribute('aria-modal', 'true');
  const tit = rotuloDo(sel);
  if (tit) { const h = document.createElement('div'); h.className = 'sel-titulo'; h.textContent = tit; folha.appendChild(h); folha.setAttribute('aria-label', tit); }
  const lista = document.createElement('div'); lista.className = 'sel-lista'; lista.setAttribute('role', 'listbox');
  let marcado = null;
  const item = op => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'sel-item'; b.setAttribute('role', 'option');
    const ok = op.value === sel.value && op.selected;
    b.setAttribute('aria-selected', ok ? 'true' : 'false'); if (ok) { b.classList.add('on'); marcado = b; }
    if (op.disabled) b.disabled = true;
    const tx = document.createElement('span'); tx.className = 'sel-txt'; tx.textContent = op.textContent.trim() || '—';
    const radio = document.createElement('span'); radio.className = 'sel-radio'; radio.setAttribute('aria-hidden', 'true');
    b.append(tx, radio);
    b.addEventListener('click', () => escolher(sel, op.value));
    return b;
  };
  for (const filho of sel.children) {
    if (filho.tagName === 'OPTGROUP') {
      const g = document.createElement('div'); g.className = 'sel-grupo'; g.textContent = filho.label; lista.appendChild(g);
      for (const op of filho.children) if (op.tagName === 'OPTION' && !op.hidden) lista.appendChild(item(op));
    } else if (filho.tagName === 'OPTION' && !filho.hidden) lista.appendChild(item(filho));
  }
  const cancelar = document.createElement('button'); cancelar.type = 'button'; cancelar.className = 'sel-cancelar';
  cancelar.textContent = t('geral.cancelar'); cancelar.addEventListener('click', () => fechar());
  folha.append(lista, cancelar); fundo.appendChild(folha);
  fundo.addEventListener('click', e => { if (e.target === fundo) fechar(); });
  // dentro do <m3e-theme>, para herdar as cores do tema (claro/escuro)
  (document.querySelector('m3e-theme') || document.body).appendChild(fundo);
  aberto = { fundo, sel, lista };
  document.addEventListener('keydown', teclas, true);
  requestAnimationFrame(() => { fundo.classList.add('on'); (marcado || lista.querySelector('.sel-item:not([disabled])') || cancelar).focus({ preventScroll: true }); if (marcado) marcado.scrollIntoView({ block: 'center' }); });
}

// Intercepta o toque/clique ANTES de o sistema abrir a lista dele.
const alvo = e => { const s = e.target && e.target.closest ? e.target.closest('select') : null; return s && !s.multiple && !s.disabled && !s.hasAttribute('data-nativo') ? s : null; };
document.addEventListener('mousedown', e => { const s = alvo(e); if (!s || e.button !== 0) return; e.preventDefault(); s.focus({ preventScroll: true }); abrirSeletor(s); }, true);
document.addEventListener('touchend', e => { const s = alvo(e); if (!s) return; e.preventDefault(); abrirSeletor(s); }, { capture: true, passive: false });
document.addEventListener('keydown', e => {
  const s = alvo(e); if (!s || aberto) return;
  if (e.key === 'Enter' || e.key === ' ' || (e.altKey && e.key === 'ArrowDown') || e.key === 'F4') { e.preventDefault(); abrirSeletor(s); }
}, true);
