// Prêmio de UM jogo contra um resultado — cópia de _calcPremioJogo do Desktop 6.2.1, com as regras de cada loteria:
//  • Super Sete: acerto por coluna;
//  • +Milionária: dezenas E trevos juntos escolhem a faixa (10 faixas);
//  • Dupla Sena: os dois sorteios são independentes e os prêmios se somam (terno já paga);
//  • Powerball / Mega Millions: faixa "N + bola extra" quando a bola extra bate;
//  • Lotomania: premia 0 e 15–20 acertos (nunca 1–14);
//  • Timemania (Time do Coração) e Dia de Sorte (Mês da Sorte): faixa própria, somada à das dezenas;
//  • mínimo premiável por loteria (MIN_PREMIAVEL_POR_LOTERIA).
// jogo = { numeros, trevos, extras: { extra, mes, time }, ssCols }; res = { dezenas, dezenas2, trevos, bolaExtra, mes, time,
// faixas: [{ descricao, valorPremio }] }. Devolve { premiado, acertos, valor, dezenasAcertadas, trevosAcertados,
// bolaExtraAcertou, mesAcertou, timeAcertou, porSorteio (Dupla) }.
const MIN_PREMIAVEL = { megasena: 4, lotofacil: 11, quina: 2, timemania: 3, duplasena: 3, diasorte: 4, supersete: 3, maismilionaria: 2, powerball: 3, megamillions: 3 };
const EXTRA_NOME = { powerball: 'PowerBall', megamillions: 'Mega Ball' };
const MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
const norm = s => String(s || '').replace(/\s*\/\s*/g, '/').replace(/\s+/g, ' ').trim().toLowerCase();
const faixaN = (faixas, n) => (faixas || []).find(p => new RegExp('(^|\\s)' + n + '\\s*acerto', 'i').test(p.descricao || ''));
const MILIONARIA = [
  { dez: 6, tMin: 2, tMax: 2, re: /6[^0-9]*2\s*trevo/i }, { dez: 6, tMin: 0, tMax: 1, re: /6[^0-9]*(1\s*ou\s*(nenhum|0)|0\s*ou\s*1|1\s*trevo)/i },
  { dez: 5, tMin: 2, tMax: 2, re: /5[^0-9]*2\s*trevo/i }, { dez: 5, tMin: 0, tMax: 1, re: /5[^0-9]*(1\s*ou\s*(nenhum|0)|0\s*ou\s*1|1\s*trevo)/i },
  { dez: 4, tMin: 2, tMax: 2, re: /4[^0-9]*2\s*trevo/i }, { dez: 4, tMin: 0, tMax: 1, re: /4[^0-9]*(1\s*ou\s*(nenhum|0)|0\s*ou\s*1|1\s*trevo)/i },
  { dez: 3, tMin: 2, tMax: 2, re: /3[^0-9]*2\s*trevo/i }, { dez: 3, tMin: 1, tMax: 1, re: /3[^0-9]*1\s*trevo/i },
  { dez: 2, tMin: 2, tMax: 2, re: /2[^0-9]*2\s*trevo/i }, { dez: 2, tMin: 1, tMax: 1, re: /2[^0-9]*1\s*trevo/i }
];

function calcPremioJogoCheio(loteria, jogo, res, nomesTimes) {
  if (!loteria || !jogo || !res || !res.dezenas || !res.dezenas.length) return null;
  const nums = (jogo.numeros || []).map(Number), ex = jogo.extras || {}, faixas = res.faixas || [];
  // Super Sete: posicional, um dígito por coluna
  if (loteria === 'supersete' || jogo.ssCols) {
    const sort = res.dezenas.map(x => String(parseInt(x, 10)));
    const cols = jogo.ssCols && jogo.ssCols.length ? jogo.ssCols : nums.length % 7 === 0 ? Array.from({ length: 7 }, (_, i) => nums.slice(i * nums.length / 7, (i + 1) * nums.length / 7)) : [nums];
    const acertadas = []; cols.forEach((c, i) => { if ((c || []).some(d => String(parseInt(d, 10)) === sort[i])) acertadas.push(i); });
    const ac = acertadas.length, f = faixaN(faixas, ac), v = f ? Number(f.valorPremio) || 0 : 0;
    return { premiado: ac >= MIN_PREMIAVEL.supersete && v > 0, acertos: ac, valor: ac >= MIN_PREMIAVEL.supersete && v > 0 ? v : 0, colsAcertadas: acertadas };
  }
  // +Milionária: dezenas e trevos juntos
  if (loteria === 'maismilionaria') {
    const s = new Set(res.dezenas.map(Number)), ac = nums.filter(n => s.has(n)).length;
    const st = new Set((res.trevos || []).map(Number)), tr = (jogo.trevos || []).map(Number).filter(n => st.has(n));
    const fx = MILIONARIA.find(f => f.dez === ac && tr.length >= f.tMin && tr.length <= f.tMax);
    const p = fx ? faixas.find(x => fx.re.test(x.descricao || '')) : null, v = p ? Number(p.valorPremio) || 0 : 0;
    return { premiado: v > 0, acertos: ac, valor: v > 0 ? v : 0, dezenasAcertadas: new Set(nums.filter(n => s.has(n))), trevosAcertados: new Set(tr) };
  }
  // Dupla Sena: dois sorteios independentes, prêmios somados
  if (loteria === 'duplasena' && res.dezenas2 && res.dezenas2.length) {
    // Cada sorteio tem a sua tabela de valores (ex.: 4 acertos = R$ 117,42 no 1º e R$ 108,66 no 2º, concurso 3042):
    // o 2º usa res.faixas2 quando existe (o Desktop usava a tabela do 1º para os dois).
    const conf = (arr, tab) => { const s = new Set(arr.map(Number)), ac = nums.filter(n => s.has(n)).length, f = faixaN(tab, ac), v = f ? Number(f.valorPremio) || 0 : 0; return { acertos: ac, valor: ac >= MIN_PREMIAVEL.duplasena ? v : 0, acertadas: nums.filter(n => s.has(n)) }; };
    const r1 = conf(res.dezenas, faixas), r2 = conf(res.dezenas2, res.faixas2 && res.faixas2.length ? res.faixas2 : faixas), soma = r1.valor + r2.valor;
    return { premiado: soma > 0, acertos: Math.max(r1.acertos, r2.acertos), valor: soma, dezenasAcertadas: new Set([...r1.acertadas, ...r2.acertadas]), porSorteio: [r1, r2] };
  }
  // Powerball / Mega Millions: faixa "N + bola extra"
  if (EXTRA_NOME[loteria]) {
    const s = new Set(res.dezenas.map(Number)), ac = nums.filter(n => s.has(n)).length;
    const bateu = res.bolaExtra != null && ex.extra != null && Number(res.bolaExtra) === Number(ex.extra);
    const nome = EXTRA_NOME[loteria].replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    let f = bateu ? faixas.find(p => new RegExp('(^|\\s)' + ac + '[^0-9]*\\+[^0-9]*' + nome, 'i').test(p.descricao || '')) : null;
    if (!f) f = faixaN(faixas, ac);
    const v = f ? Number(f.valorPremio) || 0 : 0;
    return { premiado: v > 0, acertos: ac, valor: v > 0 ? v : 0, dezenasAcertadas: new Set(nums.filter(n => s.has(n))), bolaExtraAcertou: bateu };
  }
  const s = new Set(res.dezenas.map(Number)), ac = nums.filter(n => s.has(n)).length;
  const elegivel = loteria === 'lotomania' ? (ac === 0 || ac >= 15) : true;
  const minimo = loteria === 'lotomania' ? 0 : (MIN_PREMIAVEL[loteria] != null ? MIN_PREMIAVEL[loteria] : 0);
  const f = faixaN(faixas, ac);
  let valor = f && ac >= minimo && elegivel ? Number(f.valorPremio) || 0 : 0;
  let timeAcertou = false, mesAcertou = false;
  if (loteria === 'timemania' && ex.time != null && ex.time !== '' && res.time && nomesTimes) {
    const nome = nomesTimes[Number(ex.time)] || '';
    if (nome && norm(nome) === norm(res.time)) { timeAcertou = true; const ft = faixas.find(p => /time/i.test(p.descricao || '')); if (ft && ft.valorPremio) valor += Number(ft.valorPremio); }
  }
  if (loteria === 'diasorte' && ex.mes != null && ex.mes !== '' && res.mes) {
    const nome = MESES[Number(ex.mes) - 1] || '';
    if (nome && norm(nome) === norm(res.mes)) { mesAcertou = true; const fm = faixas.find(p => /m[eê]s/i.test(p.descricao || '')); if (fm && fm.valorPremio) valor += Number(fm.valorPremio); }
  }
  return { premiado: valor > 0, acertos: ac, valor: valor > 0 ? valor : 0, dezenasAcertadas: new Set(nums.filter(n => s.has(n))), timeAcertou, mesAcertou };
}

/** Fração do prêmio de um jogo que é cota de bolão da Caixa (bilhete "BOLÃO CAIXA": "1 cota do total de 25").
 *  Vem de jogo.extras.cotas = { minhas, total }; null quando o jogo é inteiro (não é cota). */
export function fracaoCotas(jogo) {
  const c = jogo && jogo.extras && jogo.extras.cotas;
  const minhas = c ? Number(c.minhas) : 0, total = c ? Number(c.total) : 0;
  return minhas >= 1 && total > 1 && minhas <= total ? { minhas, total } : null;
}

// Valor em reais da minha parte: minhas ÷ total do valor pago pela Caixa, arredondado PARA BAIXO ao centavo
// (não mostra mais do que vai cair no bolso). Mantém o valor cheio em valorCheio e a fração em fracao.
function _minhaParte(valor, f) { return Math.floor(valor * f.minhas / f.total * 100 + 1e-9) / 100; }

export function calcPremioJogo(loteria, jogo, res, nomesTimes) {
  const p = calcPremioJogoCheio(loteria, jogo, res, nomesTimes);
  const f = p && fracaoCotas(jogo);
  if (!f || !(p.valor > 0)) return p;
  const out = { ...p, valorCheio: p.valor, fracao: f, valor: _minhaParte(p.valor, f) };
  if (Array.isArray(p.porSorteio)) out.porSorteio = p.porSorteio.map(r => ({ ...r, valorCheio: r.valor, valor: _minhaParte(r.valor, f) }));
  return out;
}

/** Resultado (dados do banco) no formato que calcPremioJogo usa — o mesmo do Conferir. */
export function resultadoParaPremio(L, l, dd) {
  if (!dd) return null;
  if (L.LOTERIA_AMERICANA[l]) return { concurso: dd.concurso, data: dd.data, dezenas: dd.dezenas || [], bolaExtra: dd.bolaExtra, faixas: (dd.faixas || []).map(f => ({ descricao: f.descricao, valorPremio: f.valorPremio })) };
  const r = L._normalizarResultadoBr(dd); if (!r) return null;
  return { concurso: r.concurso, data: r.data, dezenas: r.dezenas || [], dezenas2: r.dezenas2, trevos: r.trevos, mes: l === 'diasorte' ? r.mes : null, time: l === 'timemania' ? r.time : null, faixas: r.faixas || [], faixas2: r.faixas2 || [] };
}
