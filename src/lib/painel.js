// Dados dos cartões da Página Inicial larga (o painel do Desktop), com números reais:
// histórico de sorteios (rpc_analise_historico), desvio de pausas calculado sobre esse histórico,
// e a previsão com os motores da Surpresinha (lib/jogos.js).
import { rpc } from './supabase.js';
import { regras, R, gerarSurpresinha, MOTORES } from './jogos.js';

const cacheHist = new Map(); // loteria → { em, lista }
/** Últimos sorteios da loteria, do mais novo para o mais antigo: [{ c, d, n:[int], n2, t, x, mt, mu }] (mu = multiplicador das loterias dos EUA). */
export async function historico(loteria, limite = 300) {
  const c = cacheHist.get(loteria);
  // Só reaproveita se a busca guardada pediu pelo menos a mesma quantidade (a tela de entrada pede 1; sem isso a
  // Página Inicial ficava com 1 sorteio no histórico e sem Desvio — achado no app instalado, 10/12).
  if (c && Date.now() - c.em < 300000 && c.limite >= limite) return c.lista.slice(0, limite);
  const r = await rpc('rpc_analise_historico', { p_loteria: loteria, p_limite: limite }, 15000);
  const lista = (Array.isArray(r) ? r : []).map(h => ({
    c: parseInt(h.c, 10), d: h.d, n: (h.n || []).map(v => parseInt(v, 10)),
    n2: h.n2 ? h.n2.map(v => parseInt(v, 10)) : null, mu: h.mu ? String(h.mu) : null, t: h.t ? h.t.map(v => parseInt(v, 10)) : null, x: h.x != null ? parseInt(h.x, 10) : null,
    // Mês da Sorte / Time do Coração: o banco (rpc_analise_historico) devolve no campo 'm' — sem isso a Página Inicial
    // ficava sem o mês da Dia de Sorte e o time da Timemania (achado em produção, 10/12). Junta os espaços do nome do time.
    mt: (h.m || h.mt) ? String(h.m || h.mt).replace(/\s*\/\s*/, '/').replace(/\s+/g, ' ').trim() : null
  })).filter(h => h.n.length).sort((a, b) => b.c - a.c);
  cacheHist.set(loteria, { em: Date.now(), lista, limite });
  return lista;
}

// Super Sete: cada sorteio traz um dígito por coluna; o "número" é coluna*10+dígito (como no volante).
const valores = (loteria, h) => loteria === 'supersete' ? h.n.map((d, i) => i * 10 + d) : h.n;

/**
 * Desvio de frequência de pausas: para cada número, quantos sorteios está sem sair (atraso) e a pausa média
 * entre as aparições no histórico. Devolve os `qtd` com maior atraso ÷ média.
 */
export function desvioPausas(loteria, hist, qtd = 6) {
  if (!hist || hist.length < 5) return null;
  const pos = new Map(); // número → índices (0 = mais novo) em que saiu
  hist.forEach((h, i) => valores(loteria, h).forEach(v => { if (!pos.has(v)) pos.set(v, []); pos.get(v).push(i); }));
  const itens = [];
  for (const [v, idx] of pos) {
    if (idx.length < 2) continue;
    const gaps = []; for (let k = 1; k < idx.length; k++) gaps.push(idx[k] - idx[k - 1]);
    const media = gaps.reduce((a, b) => a + b, 0) / gaps.length;
    const atraso = idx[0];
    if (media <= 0) continue;
    itens.push({ v, atraso, media, mult: atraso / media, idx });
  }
  itens.sort((a, b) => b.mult - a.mult || b.atraso - a.atraso);
  return { top: itens.slice(0, qtd) };
}

/** Rótulo do número (Super Sete mostra coluna e dígito). */
export const rotuloNumero = (loteria, v) => loteria === 'supersete' ? (Math.floor(v / 10) + 1) + 'ª·' + (v % 10) : String(v).padStart(2, '0');

/** Previsão: um jogo (quantidade mínima) de 3 motores da Surpresinha (Lotomania, de 50 números, só 2). */
export async function previsao(loteria) {
  await regras();
  const cfg = R().LOTERIA_CFG_PWA[loteria];
  const max = loteria === 'lotomania' ? 2 : 3;
  const motores = ['normal', 'ia', 'urna'].filter(m => MOTORES.includes(m)).slice(0, max);
  const out = [];
  for (const m of motores) {
    try { const r = await gerarSurpresinha(loteria, cfg.min, 1, m, ''); if (r.jogos[0]) out.push({ motor: m, jogo: r.jogos[0] }); } catch (e) { /* motor sem dados */ }
  }
  return out;
}
