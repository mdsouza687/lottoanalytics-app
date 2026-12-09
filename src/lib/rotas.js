// Rotas por hash (#/boloes, #/bolao/<id>/financeiro): funcionam na web, no PWA e no Electron (file://).
const ouvintes = new Set();

export function rotaAtual() {
  const h = (location.hash || '#/inicio').replace(/^#\/?/, '');
  const partes = h.split('/').filter(Boolean);
  return { caminho: '/' + partes.join('/'), partes };
}

export function ir(caminho) {
  const alvo = '#' + (caminho.startsWith('/') ? caminho : '/' + caminho);
  if (location.hash === alvo) ouvintes.forEach(f => f(rotaAtual()));
  else location.hash = alvo;
}

export function aoMudarRota(f) { ouvintes.add(f); return () => ouvintes.delete(f); }

window.addEventListener('hashchange', () => {
  const r = rotaAtual();
  ouvintes.forEach(f => f(r));
});
