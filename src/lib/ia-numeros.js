// "Fixos com IA" e "Excluir com IA" do Desktop 6.2.1 (selecionarNumerosIA + buildIaQtySelects), copiados fielmente:
// frequência + atraso do histórico; fixos = números quentes/equilibrados, excluir = frios/atrasados; seleção ponderada
// por sorteio (muda a cada clique, tenta não repetir a combinação anterior); fixos não pegam excluídos e vice-versa.
// Super Sete fica de fora (no Desktop é por coluna; o volante da v7 não tem Super Sete).
import { R } from './jogos.js';

// Faixas por loteria: [fixos de, fixos até, excluir de, excluir até] (CFG[x].iaRange do Desktop).
const IA_RANGE = { megasena: [1, 4, 5, 25], lotofacil: [5, 12, 1, 7], quina: [1, 4, 10, 30], lotomania: [1, 7, 10, 40], timemania: [1, 6, 10, 30],
  duplasena: [1, 4, 5, 20], diasorte: [1, 4, 1, 4], supersete: [1, 7, 1, 3], maismilionaria: [1, 4, 5, 20], powerball: [1, 4, 5, 20], megamillions: [1, 4, 5, 20] };

/** Opções e o padrão do seletor de quantidade (buildIaQtySelects). */
export function opcoesIa(loteria, alvo) {
  const r = IA_RANGE[loteria] || [5, 12, 1, 7], [lo, hi] = alvo === 'fixos' ? [r[0], r[1]] : [r[2], r[3]];
  const padrao = Math.min(Math.max(lo, alvo === 'fixos' ? Math.min(7, hi) : Math.min(3, hi)), hi), ops = [];
  for (let v = lo; v <= hi; v++) ops.push(v);
  return { ops, padrao };
}

const ultimaSel = {};

/** Escolhe `qtd` números. base = '6'…'96' ou 'historica'. Devolve a lista (já sem os do outro grupo). */
export async function selecionarNumerosIA(loteria, alvo, qtd, base, fixosAtuais, excluidosAtuais) {
  const L = R(), d = L.LOTERIA_CFG_PWA[loteria];
  const qtdHist = base === 'historica' || base === '0' ? 3000 : parseInt(base, 10) || 12;
  const historico = await L._historicoBuscarLotePWA(loteria, qtdHist);
  if (!historico.length) return null;
  const universe = [];
  if (d.universe === 100) for (let i = 0; i < 100; i++) universe.push(i);
  else for (let i = d.start; i <= d.start + d.universe - 1; i++) universe.push(i);
  const N = historico.length;
  const histOrd = [...historico].sort((a, b) => parseInt(b.concurso || 0) - parseInt(a.concurso || 0));
  const freq = {}; universe.forEach(n => { freq[n] = 0; });
  historico.forEach(({ dezenas }) => dezenas.forEach(n => { if (freq[n] !== undefined) freq[n]++; }));
  const atraso = {}; universe.forEach(n => { atraso[n] = N; });
  histOrd.forEach(({ dezenas }, pos) => dezenas.forEach(n => { if (atraso[n] === N) atraso[n] = pos; }));
  const mf = N / universe.length;
  // Peso de cada número: quentes para fixos, frios para excluir
  const peso = n => {
    const fNorm = (freq[n] || 0) / mf, at = atraso[n];
    const b = alvo === 'excluir'
      ? (at / N) * 2.5 + (1 - fNorm) * 1.5 + 0.2
      : fNorm * 2.0 + Math.max(0, 1 - at / 12) * 0.8 + (1 - Math.abs(fNorm - 1)) * 0.4 + 0.2;
    return Math.max(b, 0.05);
  };
  const escolher = () => {
    const pool = [...universe], out = [], lim = Math.min(qtd, universe.length);
    while (out.length < lim && pool.length) {
      const ps = pool.map(peso), tot = ps.reduce((a, b) => a + b, 0);
      let r = Math.random() * tot, idx = 0;
      for (; idx < pool.length - 1; idx++) { r -= ps[idx]; if (r <= 0) break; }
      out.push(pool[idx]); pool.splice(idx, 1);
    }
    return out.sort((a, b) => a - b);
  };
  const chave = loteria + '-' + alvo;
  let esc = escolher(), tent = 0;
  while (tent < 8 && ultimaSel[chave] === esc.join(',')) { esc = escolher(); tent++; }
  ultimaSel[chave] = esc.join(',');
  const outro = new Set(alvo === 'fixos' ? excluidosAtuais : fixosAtuais);
  return esc.filter(n => !outro.has(n));
}
