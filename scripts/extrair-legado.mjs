// Copia do app ativo (só leitura) funções do index.html do celular — com tudo de que dependem — para src/legado/,
// para que regras e textos fiquem idênticos ao app ativo. A tela é do app novo; o "miolo" vem daqui.
// Uso: node scripts/extrair-legado.mjs <documentos|jogos> [index.html do celular]
//   documentos → src/legado/documentos.js (Termos e Condições, Termo de Constituição, Dossiê do Prêmio)
//   jogos      → src/legado/jogos.js (configuração das loterias, custo, validação, teimosinha, concurso vigente,
//                aviso "acima do mínimo", bolinhas e o motor de geração da Surpresinha)
import fs from 'node:fs';
import path from 'node:path';

const PRESET = process.argv[2] || 'documentos';
const origem = process.argv[3] || 'C:/Users/mario/Documents/lottoanalytics-participante/index.html';
const html = fs.readFileSync(origem, 'utf8');
const blocos = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)].map(m => m[1]);
const fonte = blocos.join('\n;\n');

// Fecha um trecho que começa em `ini` (posição de "{", "[" ou "(") respeitando strings, comentários e regex simples.
function fechar(s, ini) {
  const abre = s[ini], fecha = { '{': '}', '[': ']', '(': ')' }[abre];
  let n = 0, aspas = null;
  for (let i = ini; i < s.length; i++) {
    const c = s[i];
    if (aspas) { if (c === '\\') { i++; continue; } if (c === aspas) aspas = null; continue; }
    if (c === '/' && s[i + 1] === '/') { i = s.indexOf('\n', i); if (i < 0) return s.length; continue; }
    if (c === '/' && s[i + 1] === '*') { i = s.indexOf('*/', i + 2) + 1; continue; }
    if (c === '"' || c === "'" || c === '`') { aspas = c; continue; }
    if (c === '/') { // expressão regular literal (ex.: /[&<>"']/g) — pula até a barra final
      let j = i - 1; while (j >= 0 && /\s/.test(s[j])) j--;
      if (j < 0 || '(,=:[!&|?{};+-*%<>~^'.includes(s[j]) || /\b(return|typeof|case)$/.test(s.slice(Math.max(0, j - 6), j + 1))) {
        let k = i + 1, classe = false;
        for (; k < s.length; k++) { const d = s[k]; if (d === '\\') { k++; continue; } if (d === '[') classe = true; else if (d === ']') classe = false; else if (d === '/' && !classe) break; else if (d === '\n') break; }
        if (s[k] === '/') { i = k; continue; }
      }
    }
    if (c === abre) n++;
    else if (c === fecha) { n--; if (n === 0) return i + 1; }
  }
  return s.length;
}

// Funções e variáveis declaradas no nível de cima (a última declaração vence, como no navegador).
const funcoes = new Map(), vars = new Map(), posVar = new Map(), apelido = new Map(); // posVar: ordem original das constantes
for (const m of fonte.matchAll(/(?:^|\n)(async\s+)?function\s+([A-Za-z_$][\w$]*)\s*\(/g)) {
  const ini = m.index + (m[0].startsWith('\n') ? 1 : 0);
  const corpo = fonte.indexOf('{', fonte.indexOf(')', fonte.indexOf('(', ini)));
  funcoes.set(m[2], fonte.slice(ini, fechar(fonte, corpo)));
}
// var, const e let no nível de cima (const/let viram var no módulo gerado — o escopo é a função instalar*)
for (const m of fonte.matchAll(/(?:^|\n)(?:var|const|let)\s+([A-Za-z_$][\w$]*)\s*=\s*/g)) {
  const ini = m.index + (m[0].startsWith('\n') ? 1 : 0), val = m.index + m[0].length;
  let fim;
  if ('{[('.includes(fonte[val])) fim = fechar(fonte, val);
  else { fim = val; let aspas = null; for (; fim < fonte.length; fim++) { const c = fonte[fim]; if (aspas) { if (c === '\\') { fim++; continue; } if (c === aspas) aspas = null; continue; } if (c === '"' || c === "'" || c === '`') { aspas = c; continue; } if (c === ';' || c === '\n') break; } }
  vars.set(m[1], fonte.slice(ini, fim).replace(/;?\s*$/, '').replace(/^(?:const|let)\s/, 'var ') + ';');
  posVar.set(m[1], ini);
  // mais de um nome na mesma linha (ex.: const A = 1, B = 2;): os outros nomes apontam para a mesma declaração
  if (!'{[('.includes(fonte[val])) {
    const resto = fonte.slice(val, fim).replace(/'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"/g, "''");
    for (const x of resto.matchAll(/,\s*([A-Za-z_$][\w$]*)\s*=/g)) apelido.set(x[1], m[1]);
  }
}

// Fornecidos pelo app novo (não copiar): conexão, idioma, avisos e o dicionário.
const DO_APP_NOVO = new Set(['t', 'sb', 'toast', 'laConfirm', 'laAlerta', '_idiomaAtual', 'LA_I18N', 'AN_I18N', 'SUPABASE_CONFIG', 'app', 'navBar', 'renderHome']);
const PARAR = new Set(['entrar','sair','criarConta','tentarAceitarConvite','auMsg','_resolverConvitePendente','_saudarLogin','_limparNavegacao','_renderBreadcrumb','_idiomaDropdownHtml','auTogglePwd','_auMaskCpf','_auMaskPix','_carregarPremiosAbertura','_obterMeuNomeCompleto']);
const PRESETS = {
  documentos: { raizes: ['abrirTermosCondicoes', 'abrirTermoConstituicao', 'abrirDossiePremio',
      // versões do organizador (painel do bolão): relatório, termo, termos, dossiê e dossiê com dados mascarados
      '_rbGerarRelatorioBolao', '_rbGerarTermoConstituicao', '_rbGerarTermosCondicoes', '_rbGerarDossiePremio'], vars: [], instalar: 'instalarDocumentos', janela: true, extra: "var _ultimoInfoBolao = null;", api: "definirInfo: function (info) { _ultimoInfoBolao = info; }" },
  // impressão dos volantes oficiais da Caixa e dos EUA (mesmas imagens e coordenadas do Desktop — conferido em 09/12:
  // as marcações saem nas mesmas posições nas 11 loterias)
  impressao: { raizes: ['_gjImprimirVolantes'], vars: [], instalar: 'instalarImpressao', janela: false,
    extra: '', api: "definirJogos: function (j) { _gjJogosGerados = j || []; }, definirTeimosinhaTipo: function (t) { _ijTeimTipoAtual = t || 'online'; }" },
  jogos: { raizes: ['_custoApostaPWA', '_calcCustoJogoPWA', '_bMoneyLot', '_validarDezenasPWA', '_teimosinhaOpcoes', '_concursoJaRealizadoPWA',
      '_concursoVigenteCachePWA', '_ijAvisoAcimaInfo', '_ijAvisoAcimaTexto', '_palpitesAtivos', 'bolinhaLoteria', 'bolinha', '_ssColsBolinhasHtml',
      '_mesTimeChipHtml', '_gjObterSorteadosCacheadoPWA', '_gjCalcFiltrosEstatCacheadoPWA', '_gjGerarEstatPWA', '_calcularScoreRankingPWA',
      '_topCombosPWA', '_gjHistoricoDoCachePWA', '_gerarComIAPWA', '_gjGerarUrna', '_gjSortearExtras', '_gjSortearTrevos', '_shuffleCryptoPWA',
      '_seedFromStringPWA', '_mulberry32PWA', '_shuffleSeededPWA', '_shuffleArr', 'loterianome', '_bMoney',
      '_ehMoedaUSDPWA', '_cambioUsdBrlPWA', '_custoEmReaisPWA',
      // Enviar bilhete (leitura por OCR + custo só com o bilhete + trava de saldo do bolão ativado)
      '_chaveJogoBilhete', '_unicosPorChave', '_rodadasDeItens', '_jogosDoBolaoPorChave', '_guardaSaldoBolao', '_ijUpsertCustoRodada',
      '_parseDezenasTexto', '_matchTimeCoracaoIdx', '_lerBilheteOcrPWA', '_redimensionarImagem',
      // Prêmio → Saldo (faixas: prévia do rateio, exemplos, aviso individual e aviso de faixas alteradas; quem grava é o servidor)
      '_fmtPctPWA', '_faixa1PorCotaEstimada', '_calcFaixasPremioPorCota', '_montarCorpoNotifPremio', '_paramsPremioIndividual',
      '_calcExemplosFaixasPWA', '_notificarFaixasAlteradas', '_parseMoedaBRL',
      // Gerar Jogos (motor completo do celular: fechamento proporcional, score de cada jogo, limite do gestor, concurso vigente)
      '_gjFechamentoProporcionalPWA', '_calcScoreJogoPWA', '_gerarJogoSimplesPWA', '_obterTetoJogosGeracaoPWA', '_concursoVigentePWA',
      // Resultados e Locais premiados (dados: normalização dos 2 formatos, prêmio atual, locais do banco ou direto da Caixa, filtros)
      '_normalizarResultadoBr', '_aliasResultadoPWA', '_buscarPremioAtual', '_locaisBuscarNaCaixa', '_locaisFiltrar', '_tituloCidade', '_fmtBRL', '_usd',
      // Atualizar resultados: portal da Caixa pelo aparelho do administrador (provisório) + status do relatório
      '_publicarResultadosDoPortal', '_algumaCaixaSorteiaHoje', '_statusRelatorioLinha'],
    vars: ['LOTERIA_CFG_PWA', 'LOTERIA_COR', 'TREVO_COR', 'BOLA_EXTRA_COR', 'MESES_PWA', 'LA_TIMEMANIA_TIMES', 'LOTERIA_TEIMOSINHA_IMP', '_LOCAL_US', '_DIAS_SORTEIO_US', 'LOTERIA_AMERICANA', 'LOTERIAS_HOME'],
    instalar: 'instalarJogos', janela: false, extra: '', api: '' },
  // Análises gráficas: o módulo inteiro do celular (/*LA_ANALISES_INI*/ … /*LA_ANALISES_FIM*/) — motor de cálculo e as 8
  // telas em SVG. Raízes e constantes = tudo o que o bloco declara; o app novo fornece a área da tela (app), a barra
  // (navBar, vazia) e o caminho "enviar como palpite" (renderInserirJogoOrganizador e os _ij* da tela de palpite).
  analises: { bloco: ['/*LA_ANALISES_INI*/', '/*LA_ANALISES_FIM*/'], instalar: 'instalarAnalises', janela: true, api: '',
    fornecidos: ['app', 'navBar', 'renderInserirJogoOrganizador', '_ijTrocarLoteria', '_ijSelSet', '_ijRenderGrade', '_ijAtualizarPreview'] }
};
const P = PRESETS[PRESET]; if (!P) throw new Error('preset desconhecido: ' + PRESET);
if (P.bloco) {
  const i0 = fonte.indexOf(P.bloco[0]), i1 = fonte.indexOf(P.bloco[1]);
  if (i0 < 0 || i1 < 0) throw new Error('bloco não achado');
  const bl = fonte.slice(i0, i1);
  P.raizes = [...bl.matchAll(/(?:^|\n)(?:async\s+)?function\s+([A-Za-z_$][\w$]*)\s*\(/g)].map(m => m[1]);
  P.vars = [...bl.matchAll(/(?:^|\n)var\s+([A-Za-z_$][\w$]*)\s*=/g)].map(m => m[1]).filter(v => !DO_APP_NOVO.has(v)); // AN_I18N: os textos já estão no dicionário do app novo
  // instruções soltas do bloco (não são função nem var): o <style> das análises e a última loteria/período usados
  const est = bl.search(/\(function \(\) \{\r?\n\s*var css/), estFim = bl.indexOf('})();', est) + 5;
  const pref = (bl.match(/\ntry \{ var _anS[^\n]*/) || [''])[0];
  P.extra = (P.fornecidos || []).map(n => 'var ' + n + ' = amb.' + n + ';').join(' ') + '\n' + (est >= 0 ? bl.slice(est, estFim) : '') + pref;
}
const RAIZES = P.raizes;
for (const n of (P.fornecidos || [])) DO_APP_NOVO.add(n);
const incluidas = new Set(), varsIncl = new Set(), fila = [...RAIZES];
// Inclui uma constante, as funções que ela chama ao ser criada e as outras constantes que ela usa.
function incluirVar(id) {
  if (!vars.has(id) || varsIncl.has(id) || DO_APP_NOVO.has(id)) return;
  varsIncl.add(id);
  const v = vars.get(id).replace(/'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"/g, "''");
  for (const m of v.matchAll(/(?<![\w$.])([A-Za-z_$][\w$]*)\s*\(/g)) if (funcoes.has(m[1]) && !DO_APP_NOVO.has(m[1]) && !PARAR.has(m[1])) fila.push(m[1]);
  for (const x of new Set(v.match(/[A-Za-z_$][\w$]*/g))) if (x !== id) incluirVar(apelido.get(x) || x);
}
// Constantes pedidas pelo preset (e as funções que elas chamam ao serem criadas).
for (const v of P.vars) {
  if (!vars.has(v)) throw new Error('constante não achada: ' + v);
  incluirVar(v);
}
for (const r of RAIZES) if (!funcoes.has(r)) throw new Error('função não achada: ' + r);
while (fila.length) {
  const nome = fila.shift();
  if (incluidas.has(nome) || DO_APP_NOVO.has(nome)) continue;
  const src = funcoes.get(nome); if (!src) continue;
  incluidas.add(nome);
  // Só segue chamadas reais de função (nome seguido de "("), fora de strings simples; telas (render*) e o fluxo de
  // entrada ficam de fora — o app novo tem os seus.
  const semTexto = src.replace(/'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"/g, "''");
  const chamadas = new Set([...semTexto.matchAll(/(?<![\w$.])([A-Za-z_$][\w$]*)\s*\(/g)].map(m => m[1]));
  // funções passadas como argumento, ex.: jogos.map(_gjParaFormatoVolantePWA)
  for (const m of semTexto.matchAll(/[(,]\s*([A-Za-z_$][\w$]*)\s*(?=[),])/g)) chamadas.add(m[1]);
  for (const id of new Set(semTexto.match(/[A-Za-z_$][\w$]*/g))) {
    if (DO_APP_NOVO.has(id) || PARAR.has(id) || (/^render[A-Z]/.test(id) && !['renderJogosAgrupados','renderJogo'].includes(id))) continue;
    if (funcoes.has(id) && !incluidas.has(id) && chamadas.has(id)) fila.push(id);
    incluirVar(apelido.get(id) || id);
  }
}

// O corpo roda em "modo solto" (new Function), como no app ativo, onde o código roda num <script> comum: um módulo
// ES é sempre estrito, e o código antigo tem atalhos que o modo estrito recusa (ex.: variável atribuída sem var,
// como `k=..., g=_VOL_TIME_GRADE` na Timemania — achado em 09/12). Assim o comportamento fica idêntico ao do ativo.
const corpo = `  var { t, sb, toast, laConfirm, laAlerta, _idiomaAtual, SUPABASE_CONFIG } = amb;
  ${P.extra}
${[...varsIncl].sort((x, y) => posVar.get(x) - posVar.get(y)).filter(v => v !== '_ultimoInfoBolao').map(v => v === 'APP_BUILD' ? '  var APP_BUILD = amb.versao; // versão do app novo nos documentos' : vars.get(v)).join('\n')}
${[...incluidas].map(f => funcoes.get(f)).join('\n')}
  var todas = { ${[...incluidas].join(', ')} };
${P.janela ? '  // Todas as funções ficam também na janela: os documentos gerados têm botões que as chamam pelo nome.\n  Object.keys(todas).forEach(function (k) { window[k] = todas[k]; });' : ''}
  return Object.assign({ ${P.api}${P.api && P.vars.length ? ', ' : ''}${P.vars.join(', ')} }, todas);
`;
// Documentos: nos bolões com a regra 2 o trecho da divisão do prêmio vem do app novo (amb.divisao()).
function comDivisao(s) {
  if (PRESET === 'impressao') return comEstilo(s);
  if (PRESET !== 'documentos') return s;
  let n = 0;
  s = s.replace(/('<p>'\+t\(info\.faixas_ativas===false\?'termos\.p_divisao_dos_premios_sem_faixas'[^\n]*?\+'<\/p>')\+(\s*)(\(info\.faixas_ativas===false\?'':_exemploFaixasHtmlEstatico\([^\n]*?info\.faixa1_percentual\)\))/g,
    (m, p, esp, ex) => { n++; return '(amb.divisao()||(' + p + '+' + esp + ex + '))'; });
  s = s.replace(/'<p>'\+t\(info\.faixas_ativas===false\?'termos\.p_8_sem_faixas'[^\n]*\+'<\/p>'/g, m => { n++; return '(amb.divisao()||(' + m + '))'; });
  if (n !== 4) throw new Error('trechos da divisão do prêmio: ' + n + ' de 4');
  return comEstilo(s);
}
// visual do app novo no documento aberto (amb.estilizar)
function comEstilo(s) {
  const abrir = 'doc.open(); doc.write(html); doc.close();';
  if (s.split(abrir).length !== 2) throw new Error('abertura do documento não encontrada');
  s = s.replace(abrir, abrir + ' if(amb.estilizar) amb.estilizar(doc);');
  return s;
}
// Correções feitas só no app novo (o app antigo não recebe mais mudanças): [trecho copiado, trecho corrigido].
const CORRECOES = [
  ["bolaExtraMax:25, bolaExtraNome:'Mega Ball'", "bolaExtraMax:24, bolaExtraNome:'Mega Ball'"], // Mega Millions: a Mega Ball vai de 1 a 24 desde abril/2025
  ["(L === 'powerball' ? 26 : 25)", "(L === 'powerball' ? 26 : 24)", 'analises'],
  ['if(!jogo||!jogo.length||!filtros) return 50;', 'if(!jogo||!jogo.length||!filtros||!filtros.freq) return 50;', 'jogos'], // modo IA com menos de 5 sorteios na base: nota neutra, em vez de erro
  // bases de sorteios: saem da lista completa guardada no aparelho (src/lib/base-sorteios.js); 3.000 = "Histórica", todos os concursos
  ["function _historicoBuscarLotePWA(loteria, qtd){\r\n", "function _historicoBuscarLotePWA(loteria, qtd){\r\n  var todos=await amb.todosOsSorteios(loteria); if(todos) return todos.slice(0, qtd>=3000 ? todos.length : qtd);\r\n", 'jogos'],
  // Lotomania (27/12/2026): no volante da Caixa os números vão de 01 a 00 e o 00 é o último. O app o guarda como 0 e o tratava como o primeiro.
  // Volante impresso: a 1ª casa é o 01; começar do 00 marcava todo número uma casa adiante (00 → 01, 05 → 06, 99 → 00).
  ["var n=d.start;\r\n      jg.rows.forEach(function(cy){\r\n        jg.cols.forEach(function(cx){\r\n          html+=_volanteMarcaDivPWA(cx,cy,w,h,'#000',marcados.has(n));",
    "var n=d.start||1;\r\n      jg.rows.forEach(function(cy){\r\n        jg.cols.forEach(function(cx){\r\n          html+=_volanteMarcaDivPWA(cx,cy,w,h,'#000',marcados.has(n%100));", 'impressao'],
  // Faixas dos padrões: 01–25, 26–50, 51–75 e 76–00, como nas linhas do volante (o 00 conta como 100).
  ['var q=cfg.universe/4, st=cfg.start;', 'var q=cfg.universe/4, st=cfg.start||1;', 'jogos'],
  ['return jogo.filter(function(n){ return n>=f.min&&n<=f.max; }).length;', 'return jogo.filter(function(n){ n=n||100; return n>=f.min&&n<=f.max; }).length;', 'jogos'],
  // Bilhete × jogo cadastrado: o bilhete traz o 00 no fim e o jogo criado no app, no começo. É o mesmo jogo nas duas ordens.
  ["+(numeros||[]).join(',')+", "+(loteria==='lotomania'?(numeros||[]).slice().sort(function(a,b){return a-b;}):(numeros||[])).join(',')+", 'jogos'],
  // Documentos jurídicos: data da revisão (29/12/2026: assinar é obrigatório e vem antes das cotas e do pagamento).
  ["LA_DOC_REVISAO='13/10/2026'", "LA_DOC_REVISAO='29/12/2026'", 'documentos'],
  // Documentos e relatório: jogos na ordem do volante.
  ['(j.numeros||[]).map(function(n){ return bolinhaLoteria(n,j.loteria,sorteadas?', 'amb.ordemVolante(j.loteria,j.numeros).map(function(n){ return bolinhaLoteria(n,j.loteria,sorteadas?', 'documentos'],
  ['(fam.numeros||[]).map(function(n){ return bolinhaLoteria(n,loteria,false); })', 'amb.ordemVolante(loteria,fam.numeros).map(function(n){ return bolinhaLoteria(n,loteria,false); })', 'documentos'],
  ['(j.numeros||[]).map(function(n){ return bolinhaLoteria(n,loteria, sorteadas ?', 'amb.ordemVolante(loteria,j.numeros).map(function(n){ return bolinhaLoteria(n,loteria, sorteadas ?', 'documentos'],
  ["_dossNums(j).map(function (n) { return String(n).padStart(2, '0'); })", "amb.ordemVolante(j.loteria,_dossNums(j)).map(function (n) { return String(n).padStart(2, '0'); })", 'documentos'],
  // Análises: o 00 entra como 100 (faixa, média por posição, ordem e gráficos saem certos) e aparece como 00; na soma continua valendo 0.
  ['lotomania:     { k: 20, u: 100, s: 0 }', 'lotomania:     { k: 20, u: 100, s: 1 }', 'analises'],
  ['var lista = (r.data || []).map(anNorm);', "var lista = (r.data || []).map(anNorm);\r\n  if (l === 'lotomania') lista.forEach(function (h) { h.n = h.n.map(function (n) { return n || 100; }); });", 'analises'],
  ["String(n).padStart(2, '0'); }", "String(cfg && cfg.u === 100 ? n % 100 : n).padStart(2, '0'); }", 'analises'],
  [".length };\r\n  return { soma: s.n.reduce(function (a, b) { return a + b; }, 0)", ".length };\r\n  return { soma: s.n.reduce(function (a, b) { return a + (cfg.u === 100 ? b % 100 : b); }, 0)", 'analises'],
  ['s.add(cfg.superSete ? c * 10 + n : n);', 's.add(cfg.superSete ? c * 10 + n : cfg.universe === 100 ? n % 100 : n);', 'analises'],
  ["(od.series[p][i] == null ? '—' : od.series[p][i])", "(od.series[p][i] == null ? '—' : od.series[p][i] === 100 ? '00' : od.series[p][i])", 'analises'],
  ["' + Math.max.apply(null, vs) + '</span></div>'", "' + (Math.max.apply(null, vs) === 100 ? '00' : Math.max.apply(null, vs)) + '</span></div>'", 'analises'],
  ["{ min: uni[0], max: uni[uni.length - 1], step: 15, id: 'an-i3',", "{ min: uni[0], max: uni[uni.length - 1], topo: cfg.u === 100 ? '00' : '', step: 15, id: 'an-i3',", 'analises'],
  ["' + Math.round(mx - (mx - mn) * f) + '</text>'; });\r\n  series.forEach(", "' + (o.topo && !f ? o.topo : Math.round(mx - (mx - mn) * f)) + '</text>'; });\r\n  series.forEach(", 'analises'],
  // Análises: no inglês dos Estados Unidos a data vem com o mês antes do dia, como no resto do app (30/12/2026).
  ["? p[2] + '/' + p[1] + '/' + p[0] : (iso || '')", "? (_idiomaAtual() === 'en-US' ? p[1] + '/' + p[2] : p[2] + '/' + p[1]) + '/' + p[0] : (iso || '')", 'analises'],
  ["? p[2] + '/' + p[1] : (iso || '')", "? (_idiomaAtual() === 'en-US' ? p[1] + '/' + p[2] : p[2] + '/' + p[1]) : (iso || '')", 'analises'],
  ['d: esc(px.d) })', "d: esc(_idiomaAtual() === 'en-US' ? String(px.d).replace(/^(\\d+)\\/(\\d+)\\//, '$2/$1/') : px.d) })", 'analises'],
  // Documentos em português (30/12/2026): porcentagem com vírgula e data do sorteio tirada do resultado oficial (a rodada nem sempre a tem gravada).
  ["\n  var pct=function(cotas){ return totalCotas>0?((cotas/totalCotas)*100).toFixed(2):'0,00'; };", "\n  var pct=function(cotas){ return totalCotas>0?((cotas/totalCotas)*100).toFixed(2).replace('.',','):'0,00'; };", "documentos"],
  ["   var pct=function(cotas){ return totalCotas>0?((cotas/totalCotas)*100).toFixed(2):'0,00'; };", "   var pct=function(cotas){ return totalCotas>0?((cotas/totalCotas)*100).toFixed(2).replace('.',','):'0,00'; };", "documentos"],
  ["pctAdminL.toFixed(2)+'%", "pctAdminL.toFixed(2).replace('.',',')+'%", "documentos"],
  ["pctAdminS.toFixed(2)+'%", "pctAdminS.toFixed(2).replace('.',',')+'%", "documentos"],
  ["><td style=\"text-align:center\">'+pctCotaP.toFixed(2)+'%</td><td style=\"text-align:right\"", "><td style=\"text-align:center\">'+pctCotaP.toFixed(2).replace('.',',')+'%</td><td style=\"text-align:right\"", "documentos"],
  ["><td style=\"text-align:center\">'+pctCotaP.toFixed(2)+'%</td><td style=\"text-align:right;", "><td style=\"text-align:center\">'+pctCotaP.toFixed(2).replace('.',',')+'%</td><td style=\"text-align:right;", "documentos"],
  ["var sorteioFmt=r.data?esc(r.data):'—';", "var jogoDoSorteio=todosJogos.find(function(j){ return j.loteria===r.loteria&&j.concurso===r.concurso&&j.dataSorteio; }), dataDoSorteio=(jogoDoSorteio&&jogoDoSorteio.dataSorteio)||r.data, sorteioFmt=dataDoSorteio?esc(dataDoSorteio):'—';", "documentos"],
];
function corrigir(s) {
  for (const [de, para, so] of CORRECOES) {
    if (so && so !== PRESET) continue;
    if (s.split(de).length !== 2) throw new Error('trecho a corrigir não encontrado: ' + de);
    s = s.replace(de, para);
  }
  return s;
}
const corpoFinal = corrigir(comDivisao(corpo));
new Function('amb', corpoFinal); // falha aqui (na extração) se o código copiado tiver erro de sintaxe
const saida = `// GERADO por scripts/extrair-legado.mjs ${PRESET} a partir do app ativo — NÃO editar à mão.
// ${incluidas.size} funções e ${varsIncl.size} constantes copiadas. O app novo fornece: ${[...DO_APP_NOVO].join(', ')}.
/* eslint-disable */
const CODIGO = ${JSON.stringify(corpoFinal)};
export function ${P.instalar}(amb) {
  return new Function('amb', CODIGO)(amb); // modo solto, como no app ativo
}
`;
const destino = path.resolve('src/legado/' + PRESET + '.js');
fs.mkdirSync(path.dirname(destino), { recursive: true });
fs.writeFileSync(destino, saida);
console.log('funções:', incluidas.size, '| constantes:', varsIncl.size, '| tamanho:', (saida.length / 1024).toFixed(0) + ' KB');
console.log([...incluidas].join(' '));
