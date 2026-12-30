// Visual do app novo nos documentos do bolão (Termos, Termo de Constituição, Dossiê, Relatório): só cores, fonte e ajuste à tela,
// aplicado por cima do HTML gerado. O texto jurídico não muda.
import fonteLatina from '@fontsource-variable/plus-jakarta-sans/files/plus-jakarta-sans-latin-wght-normal.woff2?url';
import fonteExt from '@fontsource-variable/plus-jakarta-sans/files/plus-jakarta-sans-latin-ext-wght-normal.woff2?url';

const abs = u => new URL(u, document.baseURI).href;
const fontes = () => `@font-face{font-family:'LA Jakarta';src:url(${abs(fonteLatina)}) format('woff2');font-weight:200 800}
@font-face{font-family:'LA Jakarta';src:url(${abs(fonteExt)}) format('woff2');font-weight:200 800;unicode-range:U+0100-02FF}
`;
// botões Imprimir e Fechar: os mesmos em todos os documentos, nos volantes e nas listas de jogos
const BOTOES = `button[style*="#16a34a"]{background:#9A6A0E!important;border-radius:999px!important;color:#fff!important}
button[style*="transparent"]{border-radius:999px!important;border-color:#B8C3DB!important}`;
const CELULAR = `@media screen and (max-width:480px){#print-bar{gap:8px!important;padding-left:12px!important;padding-right:12px!important}#print-bar>*{min-width:0}#print-bar button{flex:none;white-space:nowrap;padding-left:14px!important;padding-right:14px!important}}`;
const css = () => `
${fontes()}body,body *:not(svg):not(svg *){font-family:'LA Jakarta','Segoe UI',system-ui,sans-serif!important}
body{color:#13203B}
h1,h2,h3{color:#13203B!important}
h2{border-bottom:2px solid #C99A2E!important;padding-bottom:4px}
th{background:#F7ECD2!important;color:#13203B!important;border-color:#E4DFD2!important}
td{border-color:#E4DFD2!important}
.sub{color:#4F5B73!important}
.box{background:#F6F4EE!important;border-color:#E4DFD2!important}
[style*="#1a1f2e"]{background:#0F1D38!important}
${BOTOES}
@media screen{body{margin:0!important;padding:0 12px 20px!important}#print-bar{position:sticky!important;margin:0 -12px}#print-spacer{height:14px!important}.la-rolagem{overflow-x:auto;max-width:100%}}
@media screen and (max-width:480px){.la-rolagem th,.la-rolagem td{padding-left:3px!important;padding-right:3px!important}.la-rolagem td img[style*="max-height:30px"]{max-width:72px!important}}
${CELULAR}`;

// Cinzas, dourado e verde claros demais para texto pequeno → tom mais escuro da mesma cor (contraste mínimo 4,5).
const ESCURECE = {
  'rgb(153, 153, 153)': '#5F6675', 'rgb(136, 136, 136)': '#5F6675', 'rgb(119, 119, 119)': '#5F6675',
  'rgb(184, 134, 11)': '#7F570A', 'rgb(22, 163, 74)': '#0E6B32', 'rgb(0, 166, 82)': '#0A6E3B'
};
function ajustar(doc) {
  const jan = doc.defaultView;
  const barra = doc.getElementById('print-bar');
  const trocas = []; // lê tudo antes de trocar: documento grande não recalcula o estilo a cada elemento
  doc.querySelectorAll('body *').forEach(e => {
    if (barra && barra.contains(e)) return;
    const novo = ESCURECE[jan.getComputedStyle(e).color];
    if (novo) trocas.push([e, novo]);
  });
  trocas.forEach(([e, novo]) => e.style.setProperty('color', novo, 'important'));
  // o valor não se separa do símbolo da moeda no fim da linha (R$ 100.000,00)
  const textos = doc.createTreeWalker(doc.body, 4); // 4 = só textos
  for (let n = textos.nextNode(); n; n = textos.nextNode()) if (/(?:\$|€|£) [\d−-]/.test(n.nodeValue)) n.nodeValue = n.nodeValue.replace(/(\$|€|£) (?=[\d−-])/g, '$1\u00a0').replace(/([−-])(?=R\$|\$|€|£)/g, '$1\u2060'); // o sinal de menos também fica junto
  // tabela larga rola dentro do próprio quadro; a página não fica mais larga que a tela
  doc.querySelectorAll('table').forEach(tb => {
    if (tb.closest('.la-rolagem')) return;
    const q = doc.createElement('div'); q.className = 'la-rolagem';
    tb.replaceWith(q); q.appendChild(tb);
  });
}

export function estilizarDocumento(doc) {
  const st = doc.createElement('style');
  st.id = 'tema-app';
  st.textContent = css();
  (doc.head || doc.body).appendChild(st);
  ajustar(doc);
}

/** Só a barra Imprimir/Fechar (volantes e listas de jogos): a folha impressa não muda, porque o volante sai em milímetros. */
export function estilizarBarra(doc) {
  const st = doc.createElement('style');
  st.id = 'tema-barra';
  st.textContent = `${fontes()}#print-bar,#print-bar *:not(svg):not(svg *){font-family:'LA Jakarta','Segoe UI',system-ui,sans-serif!important}
#print-bar{background:#0F1D38!important}
${BOTOES.replace(/^button/gm, '#print-bar button')}
${CELULAR}`;
  (doc.head || doc.body).appendChild(st);
}
