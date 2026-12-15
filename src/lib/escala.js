// Auto-ajuste de largura (igual ao app 6.2.1 do celular, pedido de 02/10 para o S25 Ultra / Android 16):
// alguns celulares montam a página com ~980 px (como o "site para computador") e a encolhem para caber, deixando o app
// minúsculo e com o layout de computador (barra lateral). Quando o layout é bem mais largo que a tela física do aparelho
// (e há toque), o app é ampliado (zoom) até ocupar a tela, e as regras de largura do CSS passam a valer para a largura
// "de verdade" (largura da janela ÷ zoom) — assim aparece o layout de celular, com a barra de baixo.

let zoom = 1;
const originais = new WeakMap(); // regra @media → texto original
const ouvintes = new Set();

// Computador (sem toque), tela larga: a página inicial e as demais telas ficavam grandes demais (pedido de 15/12/2026,
// "tudo muito grande"). Reduz a escala em 15% a partir de 1500 px (cobre o Chrome com zoom de 125%, onde a janela de 1920 px
// vira ~1536). A tela larga de entrada (web/Windows) tem o próprio ajuste e fica fora (classe land-sem-rolagem).
const ESCALA_COMPUTADOR = 0.85;
function medir() {
  const larg = window.innerWidth || 0, alt = window.innerHeight || 0;
  if (!((navigator.maxTouchPoints || 0) > 0)) {
    return (larg >= 1500 && !document.documentElement.classList.contains('land-sem-rolagem')) ? ESCALA_COMPUTADOR : 1;
  }
  const paisagem = larg > alt;
  const sw = screen.width || 0, sh = screen.height || 0;
  const tela = paisagem ? Math.max(sw, sh) : Math.min(sw, sh);
  const toque = (navigator.maxTouchPoints || 0) > 0;
  // 1,6: o "modo computador" real mede ~2,4x a tela; valores intermediários aparecem só no meio de um giro/retomada
  return (toque && tela > 0 && tela <= (paisagem ? 1000 : 700) && larg > tela * 1.6) ? larg / tela : 1;
}

/** Largura útil da tela em px do CSS, já descontado o zoom automático. */
export function larguraEfetiva() { return (window.innerWidth || 0) / zoom; }

// Reescreve as regras @media de largura de todas as folhas de estilo para a largura efetiva.
function ajustarMedias() {
  const w = larguraEfetiva();
  for (const folha of document.styleSheets) {
    let regras; try { regras = folha.cssRules; } catch (e) { continue; }
    percorrer(regras, w);
  }
}
function percorrer(regras, w) {
  for (const r of regras) {
    if (r.media && r.cssRules) {
      let orig = originais.get(r);
      if (orig == null) {
        orig = r.media.mediaText;
        if (/^\((min|max)-width:\s*\d+px\)$/.test(orig)) originais.set(r, orig); else orig = '';
      }
      if (orig) {
        if (zoom === 1) { if (r.media.mediaText !== orig) r.media.mediaText = orig; }
        else {
          const [, tipo, n] = /^\((min|max)-width:\s*(\d+)px\)$/.exec(orig);
          const vale = tipo === 'min' ? w >= +n : w <= +n;
          const novo = vale ? 'all' : 'not all';
          if (r.media.mediaText !== novo) r.media.mediaText = novo;
        }
      }
      percorrer(r.cssRules, w);
    }
  }
}

function aplicar(z) {
  const de = document.documentElement;
  zoom = z > 0 && z !== 1 ? z : 1;
  let st = document.getElementById('la-escala-css');
  if (zoom !== 1) {
    de.style.zoom = zoom.toFixed(3); de.setAttribute('data-escala-auto', zoom.toFixed(2));
    // o zoom também amplia as medidas em "dvh" e "vw": usa a altura e a largura reais da tela ÷ zoom (--la-vw no CSS)
    const h = (window.innerHeight || 0) / zoom;
    if (!st) { st = document.createElement('style'); st.id = 'la-escala-css'; document.head.appendChild(st); }
    st.textContent = `:root{--la-vw:${(window.innerWidth || 0) / zoom / 100}px}m3e-theme,.app{min-height:${h}px!important}.centro{min-height:${h * 0.6}px!important}` +
      `.mp-mapa{height:${Math.max(320, h - 360)}px!important}` +
      `.abertura.desbloqueio{min-height:${h}px!important}`;
  } else {
    de.style.zoom = ''; de.removeAttribute('data-escala-auto'); if (st) st.textContent = '';
  }
  ajustarMedias();
  ouvintes.forEach(f => { try { f(); } catch (e) {} });
}

let tm = null;
function ajustarEscala() {
  const z = medir();
  clearTimeout(tm);
  if (z === 1) aplicar(1);
  else if (z < 1) aplicar(z); // computador: reduz na hora (não há giro nem teclado)
  // ampliar só se a medida se mantiver depois de assentar (giro, retomada do app e teclado passam por medidas falsas)
  else tm = setTimeout(() => { const z2 = medir(); aplicar(z2 > 1 && Math.abs(z2 - z) < 0.05 ? z2 : 1); }, 350);
  setTimeout(() => aplicar(medir()), 1200);
}

/** Igual a matchMedia('(min-width: Npx)'), mas usando a largura efetiva (com o zoom automático descontado). */
export function mqLargura(min) {
  const mq = window.matchMedia(`(min-width: ${min}px)`);
  const mapa = new Map();
  return {
    get matches() { return larguraEfetiva() >= min; },
    addEventListener(_tipo, f) {
      let ultimo = larguraEfetiva() >= min;
      const g = () => { const m = larguraEfetiva() >= min; if (m !== ultimo) { ultimo = m; f({ matches: m }); } };
      mapa.set(f, g); mq.addEventListener('change', g); ouvintes.add(g);
    },
    removeEventListener(_tipo, f) { const g = mapa.get(f); if (g) { mq.removeEventListener('change', g); ouvintes.delete(g); mapa.delete(f); } },
  };
}

if (medir() !== 1) aplicar(medir());
ajustarEscala();
// folhas de estilo que entram depois (montagem de produção carrega o CSS em <link>; telas novas podem trazer <style>)
new MutationObserver(() => { if (zoom !== 1) ajustarMedias(); }).observe(document.head, { childList: true });
window.addEventListener('load', () => ajustarMedias());
window.addEventListener('resize', ajustarEscala);
window.addEventListener('orientationchange', ajustarEscala);
window.addEventListener('pageshow', ajustarEscala);
window.addEventListener('focus', ajustarEscala);
document.addEventListener('visibilitychange', () => { if (!document.hidden) ajustarEscala(); });
