// Brilho do botão "Jogos Premiados", igual ao app ativo (_atualizarNovidadePremios):
// olha os jogos dos bolões já ativados (função "ao vivo" que confere com os resultados) e acende
// quando existe jogo premiado que a pessoa ainda não viu. Abrir a tela de premiados marca tudo como visto.
import { sb } from './supabase.js';

const CHAVE = 'la_premiados_vistos';
const URL_AO_VIVO = import.meta.env.VITE_SUPABASE_URL + '/functions/v1/publicar-resultados-automatico?forceFunctionRegion=us-west-2';

const lerVistos = () => { try { const r = localStorage.getItem(CHAVE); return r == null ? null : JSON.parse(r); } catch (e) { return null; } };
const gravarVistos = ids => { try { localStorage.setItem(CHAVE, JSON.stringify(ids)); } catch (e) {} };

/** Dados "ao vivo" do bolão (jogos conferidos, bilhetes e rodadas) — mesma fonte do app ativo. */
export async function dadosAoVivo(bolaoId) {
  const { data } = await sb.auth.getSession();
  const token = data && data.session && data.session.access_token;
  if (!token) return null;
  const r = await fetch(URL_AO_VIVO, { method: 'POST', headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' }, body: JSON.stringify({ bolao_id: bolaoId }) });
  if (!r.ok) return null;
  const j = await r.json();
  return { jogos: j.jogos || null, bilhetes: j.bilhetes || [], rodadas: j.rodadas || null };
}

/** Jogos do bolão com o campo `premiado`. */
export async function jogosAoVivo(bolaoId) { const d = await dadosAoVivo(bolaoId); return d ? d.jogos : null; }

/** true se há jogo premiado novo. Na primeira vez em que roda, só memoriza (não acende). */
export async function temNovidadePremios(meusBoloes) {
  const elegiveis = (meusBoloes || []).filter(b => b.convite_status !== 'pendente' && b.ativado_em);
  if (!elegiveis.length) return false;
  const porBolao = await Promise.all(elegiveis.map(b => jogosAoVivo(b.bolao_id).catch(() => null)));
  const atuais = [];
  porBolao.forEach(jogos => (jogos || []).forEach(j => { if (j.premiado && j.id != null) atuais.push(String(j.id)); }));
  const vistos = lerVistos();
  if (vistos === null) { gravarVistos(atuais); return false; }
  const set = new Set(vistos);
  return atuais.some(id => !set.has(id));
}

/** Chamado pela tela de Jogos Premiados: marca os premiados atuais como vistos (apaga o brilho). */
export function marcarPremiadosVistos(ids) { gravarVistos(ids.map(String)); }
