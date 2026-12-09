// Convites, igual ao app atual:
//  - link do organizador: ?convite=TOKEN (&tipo=avulso). O token fica guardado até a pessoa entrar ou criar conta.
//  - bolão em que o organizador adicionou a pessoa: aparece como pendente (convite_status = 'pendente').
// Os dois aparecem na Página Inicial com Aceitar e Recusar.
import { rpc, sb } from './supabase.js';

const CHAVE = 'la_convite_pendente', CHAVE_TIPO = 'la_convite_tipo_pendente';
let token = null, tipo = null;

(function lerDaUrl() {
  const p = new URLSearchParams(location.search);
  token = p.get('convite');
  tipo = p.get('tipo');
  try {
    if (token) { localStorage.setItem(CHAVE, token); if (tipo) localStorage.setItem(CHAVE_TIPO, tipo); else localStorage.removeItem(CHAVE_TIPO); }
    else { token = localStorage.getItem(CHAVE); tipo = localStorage.getItem(CHAVE_TIPO); }
  } catch (e) {}
})();

function limpar() {
  token = null; tipo = null;
  try { localStorage.removeItem(CHAVE); localStorage.removeItem(CHAVE_TIPO); } catch (e) {}
}

export function temConviteLink() { return !!token; }

/** Aceita o convite do link. Devolve o id do bolão aceito (ou null). */
export async function aceitarConviteLink() {
  if (!token) return null;
  const avulso = tipo === 'avulso';
  try {
    const data = await rpc(avulso ? 'rpc_aceitar_convite_avulso' : 'rpc_aceitar_convite', { p_token: token });
    return avulso ? null : (data && data.bolao_id) || null;
  } finally { limpar(); }
}

export async function recusarConviteLink() {
  if (!token) return;
  try { await rpc('rpc_recusar_convite', { p_token: token }); } finally { limpar(); }
}

/**
 * Depois de entrar: decide o que fazer com o convite do link.
 * Avulso ou já respondido → aceita direto. Senão → fica pendente na Página Inicial (devolve o preview).
 */
export async function resolverConviteLink() {
  if (!token) return null;
  if (tipo === 'avulso') { await aceitarConviteLink(); return null; }
  const data = await rpc('rpc_convite_preview', { p_token: token }).catch(() => null);
  if (!data || !data.length) { limpar(); return null; }
  const p = data[0];
  if (p.ja_respondido) { await aceitarConviteLink(); return null; }
  return p; // { bolao_nome, ... }
}

/** Bolões em que o organizador adicionou a pessoa e que ela ainda não respondeu. */
export async function boloesPendentes() {
  const lista = (await rpc('rpc_participante_meus_boloes', undefined, 8000)) || [];
  return lista.filter(b => b.convite_status === 'pendente');
}

export async function responderBolao(participanteId, aceitar) {
  return rpc('rpc_participante_responder_bolao', { p_bolao_participante_id: participanteId, p_aceitar: aceitar });
}

export { sb };
