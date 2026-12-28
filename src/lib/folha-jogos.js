// Folhas impressas de jogos, iguais às do Desktop 6.2.1 (abrirJanelaImpressao + buildPrintHeader + buildPrintRow):
//  • imprimirListaJogos — "Imprimir jogos" (doPrint): lista dos jogos marcados, com legenda de fixos/excluídos e espelho;
//  • imprimirConferencia — "Imprimir conferência" (_imprimirConferirImpl): resultado oficial, resumo e os jogos
//    conferidos (todos ou só os premiados), com acertos e prêmio.
// Abre no mesmo visualizador dos documentos do celular (#doc-print-overlay com a barra Imprimir/Fechar), que no app do
// Windows vira PDF (lib/impressao.js) e no celular instalado funciona sem janela nova.
import { t, idiomaAtual } from './i18n.js';
import { dataTela } from './datas.js';
import { estilizarBarra } from './estilo-documentos.js';
import { R, corLoteria, corTextoLoteria } from './jogos.js';
import { ordemVolante } from './loterias.js';

const pad = n => String(n).padStart(2, '0');
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// Textos do Desktop sem emoji (padrão da v7: ícones, não emojis) e sem HTML.
const tx = (k, p) => esc(String(t(k, p) || '').replace(/<[^>]+>/g, '').replace(/[\p{Extended_Pictographic}️]/gu, '').trim());
// o mesmo ícone do botão Imprimir dos documentos e dos volantes
const IMPRESSORA = '<svg viewBox="0 0 24 24" width="16" height="16" style="stroke:currentColor;fill:none;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;vertical-align:middle;flex-shrink:0"><path d="M6 9V3h12v6"/><rect x="4" y="9" width="16" height="8" rx="2"/><path d="M6 14h12v7H6z"/></svg>';
const ESP_COR = '#7c3aed', FIXO_COR = '#1d4ed8', TREVO_COR = '#0fae8a', EXTRA_COR = '#00BCD4';

const CSS = `*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact;margin:0;padding:0}
body{font-family:'Plus Jakarta Sans','Segoe UI',Arial,sans-serif;background:#fff;color:#111;padding:14px 16px;font-size:11px}
@media print{@page{margin:7mm 8mm;size:A4}body{padding:0}#print-bar,#print-spacer{display:none!important}}
.pg-hdr{display:flex;justify-content:space-between;align-items:center;padding-bottom:10px;margin-bottom:12px;border-bottom:3px solid var(--cor,#333)}
.pg-hdr-title{font-size:17px;font-weight:800;color:#111;letter-spacing:-.3px}.pg-hdr-sub{font-size:9px;color:#666;margin-top:2px;font-weight:500}
.pg-hdr-right{text-align:right}.pg-hdr-app{font-size:13px;font-weight:800;color:var(--cor,#333)}.pg-hdr-date{font-size:8px;color:#999;margin-top:2px}
.resumo-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-bottom:12px}
.resumo-card{background:#f8f9fa;border:1px solid #e9ecef;border-radius:7px;padding:7px 8px;text-align:center}
.resumo-val{font-size:15px;font-weight:800;color:#111;font-variant-numeric:tabular-nums}.resumo-lbl{font-size:7px;color:#888;text-transform:uppercase;letter-spacing:.6px;margin-top:2px}
.section-label{font-size:8px;font-weight:700;color:var(--cor,#555);letter-spacing:1px;text-transform:uppercase;margin:10px 0 5px;display:flex;align-items:center;gap:5px}
.section-label::after{content:'';flex:1;height:1px;background:var(--cor,#ddd);opacity:.3}
.jogo-row{border:1px solid #e9ecef;background:#fff;border-radius:7px;margin-bottom:3px;padding:5px 9px;display:flex;align-items:center;gap:7px;break-inside:avoid;page-break-inside:avoid}
.jogo-row.premiado{background:#fffde7;border-color:#f9a825}.jogo-num{font-size:8px;color:#bbb;min-width:18px;font-weight:700}
.jogo-balls{flex:1;display:flex;flex-wrap:wrap;gap:2px;align-items:center}
.ball{display:inline-flex;align-items:center;justify-content:center;min-width:21px;height:21px;border-radius:5px;font-weight:700;font-size:8px;color:#fff;font-variant-numeric:tabular-nums}
.ball.fixo{outline:2px solid #fff;outline-offset:-2px;box-shadow:0 0 0 3px var(--cor,#333);font-weight:900}
.ball.miss{background:#eee!important;color:#aaa!important;box-shadow:none;outline:none}.ball-sep{font-size:7px;color:#bbb;padding:0 3px}
.jogo-info{text-align:right;white-space:nowrap;font-size:8px;color:#999}.badge{display:inline-block;padding:1px 5px;border-radius:99px;font-size:7px;font-weight:700;background:#eee;color:#555}
.badge.hit{background:#e8f5e9;color:#2e7d32}.prize{font-weight:800;color:#7a5200;margin-left:4px}
.rotulo{font-size:8px;font-weight:800;min-width:54px}
.fixos-legend{display:flex;align-items:center;flex-wrap:wrap;gap:5px;font-size:8px;color:#666;margin-bottom:8px}.fixos-legend .ball{min-width:14px;height:14px;font-size:6px}
.nenhum{text-align:center;padding:14px;color:#aaa;border:1px dashed #ddd;border-radius:7px;font-style:italic}
.resultado-box{background:#f8f9fa;border:1px solid #e9ecef;border-radius:7px;padding:8px 12px;margin-bottom:10px}
.disclaimer{font-size:7px;color:#aaa;text-align:center;margin-top:12px;border-top:1px solid #eee;padding-top:6px}`;

function abrir(titulo, corpo, cor) {
  const barra = `<div id="print-bar" style="position:fixed;top:0;left:0;right:0;background:#1a1f2e;color:#fff;padding:10px 16px;display:flex;align-items:center;gap:12px;z-index:9999;font-family:Segoe UI,Arial,sans-serif">
    <button onclick="window.print()" style="border:none;border-radius:11px;padding:9px 20px;background:#16a34a;color:#fff;font-size:14px;font-weight:700;cursor:pointer">${IMPRESSORA} ${tx('geral.imprimir')}</button>
    <button onclick="window.close()" style="margin-left:auto;border:1px solid #444;border-radius:11px;padding:9px 16px;background:transparent;color:#fff;font-size:13px;font-weight:600;cursor:pointer">${tx('geral.fechar')}</button></div><div id="print-spacer" style="height:52px"></div>`;
  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${esc(titulo)}</title><style>:root{--cor:${cor}}${CSS}</style></head><body>${barra}${corpo}</body></html>`;
  const antigo = document.getElementById('doc-print-overlay'); if (antigo) antigo.remove();
  const overlay = document.createElement('div'); overlay.id = 'doc-print-overlay';
  overlay.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#fff;';
  const frame = document.createElement('iframe'); frame.style.cssText = 'border:0;width:100%;height:100%;display:block;';
  overlay.appendChild(frame); document.body.appendChild(overlay);
  const doc = frame.contentWindow.document; doc.open(); doc.write(html); doc.close(); estilizarBarra(doc);
  frame.contentWindow.close = () => overlay.remove();
  return frame;
}

function cabecalho(titulo, subtitulo) {
  return `<div class="pg-hdr"><div><div class="pg-hdr-title">${esc(titulo)}</div><div class="pg-hdr-sub">${subtitulo}</div></div>
    <div class="pg-hdr-right"><div class="pg-hdr-app">Lotto Analytics</div><div class="pg-hdr-date">${esc(new Date().toLocaleString(idiomaAtual()))}</div></div></div>`;
}

// buildPrintRow do Desktop. j = { numeros, trevos, extras:{extra,mes,time}, espelho }.
function linha(l, j, idx, { fixos, sorteadas, res, valor, rotulo, cor } = {}) {
  const L = R(), cBase = cor || corLoteria(l), cTxt = cor ? '#fff' : corTextoLoteria(l), ex = j.extras || {};
  const bola = (n, miss, fx) => `<span class="ball${miss ? ' miss' : ''}${fx ? ' fixo' : ''}" style="${miss ? '' : 'background:' + (fx ? FIXO_COR : cBase) + ';color:' + (fx ? '#fff' : cTxt)}">${l === 'supersete' ? n : pad(n)}</span>`;
  const nums = ordemVolante(l, j.numeros).map(Number);
  let b = nums.map(n => bola(n, sorteadas && !sorteadas.has(n), fixos && fixos.has(n) && !cor)).join('');
  if (ex.extra != null) b += `<span class="ball-sep">+</span><span class="ball${res && Number(res.bolaExtra) !== Number(ex.extra) ? ' miss' : ''}" style="background:${EXTRA_COR}">${pad(ex.extra)}</span>`;
  if (j.trevos && j.trevos.length) { const st = new Set(((res && res.trevos) || []).map(Number)); b += `<span class="ball-sep">${tx('geral.trevo')}</span>` + j.trevos.map(v => `<span class="ball${res && !st.has(Number(v)) ? ' miss' : ''}" style="background:${TREVO_COR}">${pad(v)}</span>`).join(''); }
  if (ex.mes != null && ex.mes !== '') { const nome = L.MESES_PWA[Number(ex.mes) - 1] || ''; const hit = res && res.mes && String(res.mes).toLowerCase() === nome.toLowerCase(); b += `<span class="ball-sep">${tx('geral.mes_titlecase')}</span><span class="ball${res && !hit ? ' miss' : ''}" style="padding:0 6px;background:${cBase};color:${cTxt}">${esc(nome)}</span>`; }
  if (ex.time != null && ex.time !== '') { const nome = L.LA_TIMEMANIA_TIMES[Number(ex.time)] || ''; const nrm = x => String(x || '').replace(/\s*\/\s*/g, '/').replace(/\s+/g, ' ').trim().toLowerCase(); const hit = res && res.time && nrm(res.time) === nrm(nome); b += `<span class="ball-sep">${tx('geral.time_titlecase')}</span><span class="ball${res && !hit ? ' miss' : ''}" style="padding:0 6px;background:${cBase};color:${cTxt}">${esc(nome)}</span>`; }
  const acertos = sorteadas ? nums.filter(n => sorteadas.has(n)).length : null;
  const info = acertos !== null ? `<span class="badge${acertos > 0 ? ' hit' : ''}">${tx('v7.conf.n_acertos', { n: acertos, s: acertos !== 1 ? 's' : '' })}</span>${valor ? `<span class="prize">${esc(valor)}</span>` : ''}` : `<span style="color:#bbb">#${idx + 1}</span>`;
  let out = `<div class="jogo-row${valor ? ' premiado' : ''}"><span class="jogo-num">${idx + 1}.</span>${rotulo ? `<span class="rotulo" style="color:${cor || corLoteria(l)}">${rotulo}</span>` : ''}<div class="jogo-balls">${b}</div><div class="jogo-info">${info}</div></div>`;
  if (j.espelho) out += linha(l, { ...j.espelho, espelho: null }, idx, { cor: ESP_COR, rotulo: tx('v7.fx.espelho_maiusc') }).replace(`<span class="jogo-num">${idx + 1}.</span>`, '<span class="jogo-num"></span>').replace('class="jogo-row', 'style="margin-top:-2px" class="jogo-row');
  return out;
}

/** Imprimir jogos (doPrint do Desktop): jogos = apostas marcadas da prévia; fixos/excluidos = números do volante. */
// concurso = o concurso dos jogos (próximo); o cabeçalho mostra o último realizado e o próximo, como o Desktop.
export function imprimirListaJogos(l, jogos, { fixos = [], excluidos = [], concurso = 0 } = {}) {
  concurso = parseInt(concurso, 10) || 0;
  const L = R(), nome = L.loterianome(l).toUpperCase(), fx = new Set(fixos.map(Number));
  const titulo = String(t('v7.fx.titulo_x_jogos_individuais', { nome })).replace(/<[^>]+>/g, '');
  let h = cabecalho(titulo, tx('v7.fx.subtitulo_jogos_individuais', { n: jogos.length, s: jogos.length !== 1 ? 's' : '', concurso: concurso > 1 ? '#' + (concurso - 1) : '—', prox: concurso || '?' }));
  if (fx.size || excluidos.length) {
    h += '<div class="fixos-legend">';
    if (fx.size) h += `<span class="ball fixo" style="background:${FIXO_COR}">01</span><span>${tx('v7.fx.legenda_numero_fixo')}</span><span class="ball" style="background:${corLoteria(l)};color:${corTextoLoteria(l)};margin-left:10px">02</span><span>${tx('v7.fx.legenda_numero_aleatorio')}</span>`;
    if (excluidos.length) h += `<span style="margin-left:12px;color:#b91c1c;font-weight:700">${tx('v7.fx.excluidos_dois_pontos_lista', { lista: ordemVolante(l, [...excluidos].map(Number).sort((a, b) => a - b)).map(pad).join(', ') })}</span>`;
    h += '</div>';
  }
  h += jogos.map((j, i) => linha(l, j, i, { fixos: fx, rotulo: j.espelho ? tx('v7.fx.principal_maiusc') : '' })).join('');
  h += `<div class="disclaimer">${tx('v7.fx.disclaimer_ferramenta_estatistica')}</div>`;
  return abrir(L.loterianome(l), h, corLoteria(l));
}

/** Imprimir conferência (_imprimirConferirImpl do Desktop). lista = [{ j, valor(texto), valorNum, acertos }] já ordenada. */
export function imprimirConferencia(l, res, lista, totalTxt, soPremiados) {
  const L = R(), nome = L.loterianome(l).toUpperCase(), sorteadas = new Set(res.dezenas.map(n => parseInt(n, 10)));
  const premiados = lista.filter(x => x.valorNum > 0), imp = soPremiados ? premiados : lista;
  const titulo = String(t('v7.fx.titulo_x_conferencia', { nome })).replace(/<[^>]+>/g, '');
  const sub = tx('v7.fx.subtitulo_conferencia', { concurso: '#' + res.concurso, data: dataTela(res.data), n: lista.length, premiados: premiados.length, s: premiados.length !== 1 ? 's' : '' }) + (soPremiados ? tx('v7.fx.dot_exibindo_so_premiados') : '');
  const c = corLoteria(l), ct = corTextoLoteria(l);
  let bolas = ordemVolante(l, res.dezenas).map(n => `<span class="ball" style="background:${c};color:${ct}">${l === 'supersete' ? n : pad(parseInt(n, 10))}</span>`).join('');
  if (res.bolaExtra != null) bolas += `<span class="ball-sep">+</span><span class="ball" style="background:${EXTRA_COR}">${pad(res.bolaExtra)}</span>`;
  if (res.trevos && res.trevos.length) bolas += `<span class="ball-sep">${tx('geral.trevo')}</span>` + res.trevos.map(v => `<span class="ball" style="background:${TREVO_COR}">${pad(v)}</span>`).join('');
  if (res.dezenas2 && res.dezenas2.length) bolas += `<span class="ball-sep">${tx('v7.fx.print_2_sorteio_ball_sep')}</span>` + res.dezenas2.map(n => `<span class="ball" style="background:${c};color:${ct}">${pad(parseInt(n, 10))}</span>`).join('');
  if (res.mes) bolas += `<span class="ball-sep">${tx('geral.mes_titlecase')}</span><span class="ball" style="padding:0 6px;background:${c};color:${ct}">${esc(res.mes)}</span>`;
  if (res.time) bolas += `<span class="ball-sep">${tx('geral.time_titlecase')}</span><span class="ball" style="padding:0 6px;background:${c};color:${ct}">${esc(res.time)}</span>`;
  let h = cabecalho(titulo, sub);
  h += `<div class="resultado-box"><div class="section-label">${tx('v7.conf.resultado_oficial')}</div><div class="jogo-balls">${bolas}</div></div>`;
  h += `<div class="resumo-grid"><div class="resumo-card"><div class="resumo-val" style="color:${c}">${esc(totalTxt)}</div><div class="resumo-lbl">${tx('v7.conf.total_ganho')}</div></div>
    <div class="resumo-card"><div class="resumo-val" style="color:#c9a800">${premiados.length}</div><div class="resumo-lbl">${tx('v7.conf.premiados', { s: 's' })}</div></div>
    <div class="resumo-card"><div class="resumo-val" style="color:#555">${lista.length}</div><div class="resumo-lbl">${tx('v7.conf.conferidos')}</div></div></div>`;
  if (imp.length) {
    h += `<div class="section-label">${tx(soPremiados ? 'v7.fx.trofeu_jogos_premiados_print' : 'v7.fx.dado_jogos_conferidos_print')}</div>`;
    h += imp.map((x, i) => linha(l, x.j, i, { sorteadas, res, valor: x.valorNum > 0 ? x.valor : '', cor: x.j.ehEspelho ? ESP_COR : null, rotulo: x.j.ehEspelho ? tx('v7.fx.espelho_maiusc') : '' })).join('');
  } else h += `<div class="nenhum">${tx(soPremiados ? 'v7.fx.nenhum_jogo_premiado_concurso' : 'v7.fx.nenhum_jogo_conferido')}</div>`;
  return abrir(titulo, h, c);
}
