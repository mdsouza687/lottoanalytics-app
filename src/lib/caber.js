// Tudo cabe na caixa (24/12/2026): com cota de R$ 100 mil os valores saíam dos cartões e ficavam um por cima do outro, e na
// conferência do bilhete o campo cortava as dezenas dos jogos grandes (a Mega-Sena vai até 20). O ajuste usa a medida real do
// texto na tela, então serve para qualquer valor, idioma e tamanho de aparelho:
//  1. valores em destaque: a letra diminui até caber, igual em todos os cartões do quadro; se ficaria pequena demais, o quadro
//     passa a um cartão por linha (rótulo à esquerda, valor à direita);
//  2. campos de uma linha e seus rótulos: fora da edição, a letra diminui até o conteúdo aparecer inteiro; ao tocar, volta ao tamanho normal;
//  3. campos de texto com a classe "cresce": a altura acompanha o conteúdo.

const QUADROS = [ // quadro, valores dentro dele, menor letra (px) antes de passar a um cartão por linha
  ['.conf-indic', '.la-cartao > b', 18],
  ['.pe-grade', '.pe-card b.num', 0],
  ['.rd-conta', 'dd', 14],
  ['.pt-sum', '.pt-val', 12],
];
const VALORES = '.bl-saldo, .pp-valor, .parte-estimada > b, .rd-valor, .linhas.lado dd, .land-numeros b, .land-premio';
const CAMPOS = '.cx-caixa > select, .cx-caixa > input:not([type=date]):not([type=time]), m3e-form-field select, m3e-form-field input:not([type=checkbox]):not([type=radio]):not([type=file]):not([type=date]):not([type=time]):not([type=range]):not([type=password])';
const ROTULOS = 'm3e-form-field > label[slot=label], .topo-titulo'; // rótulo do campo e nome da tela na barra do celular
const MENOR_CAMPO = 11;

const feitos = new WeakMap(); // elemento → texto e largura já ajustados
const vigiados = new WeakSet();
let vigia = null;
let vigiaNomes = null; // nomes dos campos: mudam de tamanho sozinhos quando o campo termina de montar, recebe um valor ou fica vazio

function larguraTexto(e) { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect().width; }
// Largura livre dentro da caixa, na mesma escala do texto medido (o app aplica zoom em telas muito largas).
function larguraLivre(caixa) {
  const s = getComputedStyle(caixa), escala = caixa.offsetWidth ? caixa.getBoundingClientRect().width / caixa.offsetWidth : 1;
  return (caixa.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight)) * escala;
}
function menorRazao(itens, parte = 1) {
  return itens.reduce((m, e) => { const n = larguraTexto(e); return n ? Math.min(m, (larguraLivre(e.parentElement) * parte - 1) / n) : m; }, 1);
}

// Cabe de fato? Meio ponto de folga: numa caixa que acompanha o conteúdo, texto e caixa têm a mesma largura.
function cabe(itens, parte = 1) { return itens.every(e => larguraTexto(e) <= larguraLivre(e.parentElement) * parte + .5); }

function ajustarValores(quadro, itens, minimo) {
  const larg = Math.round(quadro.getBoundingClientRect().width);
  if (!larg || !itens.length) return;
  const marca = larg + '|' + window.innerWidth + '|' + itens.map(e => e.textContent).join('¦');
  if (feitos.get(quadro) === marca) return;
  feitos.set(quadro, marca);
  itens.forEach(e => e.style.removeProperty('font-size'));
  quadro.classList.remove('uma-coluna');
  if (cabe(itens)) return;
  const normal = parseFloat(getComputedStyle(itens[0]).fontSize);
  // No Windows a largura de cada algarismo é arredondada para pontos inteiros: diminuir a letra nem sempre estreita na mesma
  // proporção. Por isso confere a medida de novo e só para quando o valor cabe de fato.
  const encaixar = parte => {
    itens.forEach(e => e.style.removeProperty('font-size'));
    let px = Math.min(normal, Math.floor(normal * menorRazao(itens, parte) * 10) / 10);
    for (let k = 0; k < 24; k++, px = Math.round((px - .5) * 10) / 10) {
      if (px < normal) itens.forEach(e => e.style.setProperty('font-size', px + 'px'));
      if (px <= 10 || cabe(itens, parte)) break;
    }
    return px;
  };
  if (encaixar(1) < minimo) { quadro.classList.add('uma-coluna'); encaixar(.64); }
}

// Quanto o texto passa da caixa. Numa lista de opções o navegador não informa isso: mede a opção escolhida, com espaço para a seta.
const regua = document.createElement('canvas').getContext('2d');
function sobra(e) {
  if (e.tagName !== 'SELECT') return e.scrollWidth - e.clientWidth;
  const s = getComputedStyle(e), txt = textoDe(e);
  regua.font = s.fontStyle + ' ' + s.fontWeight + ' ' + s.fontSize + ' ' + s.fontFamily;
  return regua.measureText(txt).width + txt.length * (parseFloat(s.letterSpacing) || 0) + 26 + parseFloat(s.paddingLeft) + parseFloat(s.paddingRight) - e.clientWidth;
}
function textoDe(e) { return e.tagName === 'SELECT' ? (e.selectedOptions[0] ? e.selectedOptions[0].text : '') : e.value === undefined ? e.textContent : e.value; }

function normalizar(e) { e.style.removeProperty('font-size'); e.style.removeProperty('letter-spacing'); }

function ajustarCampo(e) {
  if ((e === document.activeElement && e.tagName !== 'SELECT') || !e.clientWidth) return;
  // O nome tem uma altura dentro do campo vazio e outra na borda: sem ela, trocar de lugar não seria notado
  const texto = textoDe(e), marca = e.clientWidth + '|' + texto + (e.tagName === 'LABEL' ? '|' + e.clientHeight : '');
  if (feitos.get(e) === marca) return;
  feitos.set(e, marca);
  normalizar(e);
  if (texto && sobra(e) > 0) {
    e.style.setProperty('letter-spacing', '0');
    let px = parseFloat(getComputedStyle(e).fontSize);
    while (px > MENOR_CAMPO && sobra(e) > 0) { px = Math.max(MENOR_CAMPO, px - .25); e.style.setProperty('font-size', px + 'px'); }
  }
}

function crescer(e) {
  if (!e.clientWidth) return;
  const marca = e.clientWidth + '|' + e.value;
  if (feitos.get(e) === marca) return;
  feitos.set(e, marca);
  e.style.height = 'auto';
  e.style.height = e.scrollHeight + 'px';
}

function vigiar(e, quem = vigia) { if (quem && !vigiados.has(e)) { vigiados.add(e); quem.observe(e); } }

/** Ajusta tudo o que está na tela. O que não mudou de texto nem de largura é pulado. */
export function ajustarTudo() {
  for (const [sel, dentro, minimo] of QUADROS) document.querySelectorAll(sel).forEach(q => { vigiar(q); ajustarValores(q, [...q.querySelectorAll(dentro)], minimo); });
  document.querySelectorAll(VALORES).forEach(e => { if (e.parentElement) vigiar(e.parentElement); ajustarValores(e, [e], 0); });
  document.querySelectorAll(CAMPOS + ', ' + ROTULOS).forEach(e => { if (e.tagName === 'LABEL') vigiar(e, vigiaNomes); ajustarCampo(e); });
  document.querySelectorAll('textarea.cresce').forEach(e => { vigiar(e); crescer(e); });
}

export function iniciarAjuste() {
  if (typeof ResizeObserver === 'function') {
    vigia = new ResizeObserver(() => ajustarTudo());
    vigiaNomes = new ResizeObserver(nomes => nomes.forEach(n => ajustarCampo(n.target)));
  }
  // roda logo depois de cada mudança de conteúdo, antes de a tela ser pintada: o valor nunca aparece estourado
  new MutationObserver(ajustarTudo).observe(document.body, { childList: true, characterData: true, subtree: true });
  window.addEventListener('resize', ajustarTudo);
  document.addEventListener('toggle', ajustarTudo, true); // campos dentro de um item que acabou de ser aberto
  document.addEventListener('input', e => { if (e.target.matches && e.target.matches('textarea.cresce')) crescer(e.target); });
  const editar = e => { if (e.target.matches && e.target.matches(CAMPOS)) { feitos.delete(e.target); normalizar(e.target); } };
  document.addEventListener('pointerdown', editar, true); // antes do foco: o iPhone amplia a página se a letra do campo for pequena
  document.addEventListener('focusin', editar);
  document.addEventListener('change', () => setTimeout(ajustarTudo, 0));
  document.addEventListener('focusout', () => setTimeout(ajustarTudo, 0));
  if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', () => { // a letra do app chegou: mede de novo
    document.querySelectorAll(QUADROS.map(q => q[0]).join(',') + ',' + VALORES + ',' + CAMPOS + ',' + ROTULOS + ',textarea.cresce').forEach(e => feitos.delete(e)); ajustarTudo(); });
  ajustarTudo();
}
