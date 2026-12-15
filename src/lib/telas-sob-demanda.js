// Telas carregadas SOB DEMANDA (auditoria de 15/12/2026). Antes, as 38 telas entravam no download inicial (2 MB de
// JavaScript) mesmo que a pessoa só abrisse a Página Inicial. Agora cada tela é baixada quando a etiqueta dela
// (<la-boloes>, <la-bolao>…) aparece na página — inclusive dentro de outra tela — e, depois do login, as telas da
// barra de baixo são pré-carregadas no tempo ocioso, para o toque continuar instantâneo.
// Entrar, Página Inicial, Desbloqueio e "Em breve" continuam no pacote inicial (são as primeiras telas).
const ARQ = import.meta.glob(['../telas/*.js', '!../telas/entrar.js', '!../telas/inicio.js', '!../telas/desbloqueio.js', '!../telas/em-breve.js']);

// etiqueta → arquivo (uma tela pode definir mais de uma etiqueta)
const TAG = {};
for (const caminho of Object.keys(ARQ)) TAG['la-' + caminho.replace('../telas/', '').replace('.js', '')] = caminho;
TAG['la-organizador-boloes'] = '../telas/organizador.js';
const SELETOR = Object.keys(TAG).join(',');

const pedidos = {};
/** Baixa (uma vez) a tela da etiqueta. Devolve a promessa do carregamento, ou null se não for tela sob demanda. */
export function carregarTela(tag) {
  const arq = TAG[tag]; if (!arq) return null;
  return pedidos[arq] || (pedidos[arq] = ARQ[arq]().catch(e => { delete pedidos[arq]; throw e; })); // falhou (sem rede): tenta de novo na próxima vez
}

function preparar(el) {
  const tag = el.localName;
  if (customElements.get(tag)) return;
  el.setAttribute('data-carregando', ''); // CSS mostra um indicador enquanto a tela chega
  const p = carregarTela(tag);
  if (p) p.then(() => customElements.whenDefined(tag)).then(() => el.removeAttribute('data-carregando'), e => console.error('[tela sob demanda] ' + tag + ':', e && e.message));
}
function varrer(no) {
  if (no.nodeType !== 1) return;
  if (TAG[no.localName]) preparar(no);
  if (no.firstElementChild) no.querySelectorAll(SELETOR).forEach(preparar);
}
new MutationObserver(ms => { for (const m of ms) m.addedNodes.forEach(varrer); }).observe(document.documentElement, { childList: true, subtree: true });

/** Pré-carrega telas no tempo ocioso (sem atrapalhar a tela aberta). */
export function precarregar(tags) {
  const ocioso = window.requestIdleCallback || (f => setTimeout(f, 1200));
  let i = 0;
  const proxima = () => { if (i >= tags.length) return; const p = carregarTela(tags[i++]); (p || Promise.resolve()).catch(() => {}).finally(() => ocioso(proxima)); };
  ocioso(proxima);
}
