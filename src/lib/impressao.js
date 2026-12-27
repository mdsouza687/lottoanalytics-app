// Impressão. Duas partes:
//
// 1) Volantes oficiais (Caixa e EUA): usa o código do app ativo copiado por `scripts/extrair-legado.mjs impressao`
//    (src/legado/impressao.js). As imagens (public/assets/volantes) e as coordenadas são as mesmas do Desktop, e as
//    marcações saem nas mesmas posições nas 11 loterias (comparado em 09/12 rodando os dois códigos com os mesmos jogos).
//
// 2) No app do Windows (Electron), toda impressão — documentos, Relatório, Dossiê, volantes — sai como PDF de verdade
//    aberto no visualizador do Windows (window.lottoPrint.imprimirHtml), igual ao Desktop desde 24/09/2026: o
//    window.print() dentro de um quadro abre o diálogo nativo do Electron, que pode travar a janela principal.
//    No navegador nada muda: o botão Imprimir usa a janela de impressão do próprio navegador.
import { t, idiomaAtual } from './i18n.js';
import { sb } from './supabase.js';
import { aviso, confirmar, alertar } from './avisos.js';
import { estilizarBarra } from './estilo-documentos.js';

let L = null;
async function carregar() {
  if (L) return L;
  const { instalarImpressao } = await import('../legado/impressao.js');
  L = instalarImpressao({
    t, sb, toast: m => aviso(String(m).replace(/<[^>]+>/g, '')), laConfirm: confirmar, laAlerta: alertar, _idiomaAtual: idiomaAtual,
    SUPABASE_CONFIG: { url: import.meta.env.VITE_SUPABASE_URL, key: import.meta.env.VITE_SUPABASE_KEY }, versao: __VERSAO__,
    estilizar: estilizarBarra // barra Imprimir/Fechar com o visual dos documentos
  });
  return L;
}

/** Imprime os jogos nos volantes da loteria. jogos = [{ numeros, trevos, ssCols, extras: { mes, time, extra } }].
 *  teim = { n, tipo }: o código do ativo lê a teimosinha do campo #gj-teim da tela do celular (só marca no volante a
 *  teimosinha do tipo "impressão"); aqui um campo temporário com o mesmo id leva o valor até ele. */
export async function imprimirVolantes(loteria, jogos, teim) {
  let campo = null;
  try {
    const g = await carregar();
    g.definirJogos(jogos);
    g.definirTeimosinhaTipo(teim && teim.tipo);
    if (teim && teim.n > 1 && !document.getElementById('gj-teim')) {
      campo = document.createElement('select'); campo.id = 'gj-teim'; campo.hidden = true;
      campo.innerHTML = '<option value="' + Number(teim.n) + '" selected></option>'; document.body.appendChild(campo);
    }
    g._gjImprimirVolantes(loteria);
  } catch (e) { aviso(t('geral.erro_enviar', { msg: e.message })); }
  finally { if (campo) campo.remove(); }
}

// ── Windows: impressão por PDF ──────────────────────────────────────────────────────────────────
const pastaDoApp = () => location.href.split('#')[0].replace(/[^/]*$/, '');

// No Windows a página do app é um arquivo local: o <base> que os geradores põem (location.origin + '/') e os endereços
// que eles montam (location.origin + '/assets/…' → file:///C:/assets/…) caem na raiz do disco, e as imagens dos
// volantes não carregariam. Corrige o <base> e as imagens para a pasta do app. Vale para a tela e para o PDF.
function corrigirEnderecos(raizDoc, docCriador) {
  const pasta = pastaDoApp();
  let base = raizDoc.querySelector('base');
  if (!base) { base = docCriador.createElement('base'); (raizDoc.querySelector('head') || raizDoc).prepend(base); }
  if (base.getAttribute('href') !== pasta) base.setAttribute('href', pasta);
  raizDoc.querySelectorAll('img[src]').forEach(img => {
    const s = img.getAttribute('src');
    if (/^(data:|blob:|https?:)/.test(s) || s.startsWith(pasta)) return;
    const raiz = /^file:\/\/\/(?:[A-Za-z]:\/)?(assets\/.*)$/.exec(s);
    img.setAttribute('src', raiz ? pasta + raiz[1] : new URL(s, pasta).href);
  });
}

function prepararQuadro(frame) {
  const w = frame.contentWindow, doc = frame.contentDocument;
  if (!w || !doc || w.__laPdf) return;
  w.__laPdf = true;
  const corrigir = () => { try { corrigirEnderecos(doc.documentElement, doc); } catch (e) { /* quadro fechado */ } };
  corrigir(); setTimeout(corrigir, 0); frame.addEventListener('load', corrigir);
  try { new MutationObserver(corrigir).observe(doc.documentElement, { childList: true, subtree: true }); } catch (e) { /* ok */ }
  w.print = async () => {
    const copia = doc.documentElement.cloneNode(true);
    corrigirEnderecos(copia, doc);
    copia.querySelectorAll('#print-bar, #print-spacer, .print-bar').forEach(n => n.remove());
    const html = '<!DOCTYPE html>' + copia.outerHTML;
    const titulo = (doc.title || 'LottoAnalytics').trim();
    try {
      const r = await window.lottoPrint.imprimirHtml(titulo, html);
      window.__laUltimaImpressao = r; // para conferência (testes)
      if (r && r.ok === false) aviso(t('geral.erro_enviar', { msg: r.erro || '' }));
    } catch (e) { aviso(t('geral.erro_enviar', { msg: e.message })); }
  };
}

/** Liga a impressão por PDF no app do Windows (chamado uma vez, na abertura do app). */
export function instalarImpressaoWindows() {
  if (!window.lottoPrint || !window.lottoPrint.imprimirHtml) return;
  const ver = () => document.querySelectorAll('#doc-print-overlay iframe').forEach(prepararQuadro);
  new MutationObserver(ver).observe(document.body, { childList: true, subtree: true });
}
