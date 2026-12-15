// Dados da conta usados pela moldura e pela Página Inicial: nome, papel (admin/organizador) e avisos não lidos.
// Mesmas regras do app atual (_calcularSouOrganizador, _temAcessoOrganizadorTrial, contador de não lidas).
import { sb, rpc } from './supabase.js';

const estado = { nome: '', admin: false, organizador: false, naoLidas: 0, carregado: false };
const ouvintes = new Set();
export const conta = () => estado;
export function aoMudarConta(f) { ouvintes.add(f); return () => ouvintes.delete(f); }
const avisar = () => ouvintes.forEach(f => f(estado));

function acessoOrganizador(p) {
  if (!p || p.bloqueio_organizador) return false;
  if (p.permanente) return true;
  return !!(p.acesso_expira_em && new Date(p.acesso_expira_em) > new Date());
}

// Duas partes do app pediam a conta ao mesmo tempo (a casca ao entrar e a Página Inicial): a segunda chamada agora
// reaproveita a que já está em andamento, em vez de repetir as 4 consultas (auditoria de 15/12/2026).
let _emAndamento = null;
export function carregarConta() {
  return _emAndamento || (_emAndamento = _carregarConta().finally(() => { _emAndamento = null; }));
}
async function _carregarConta() {
  const { data } = await sb.auth.getUser();
  const u = data && data.user;
  if (!u) return estado;
  const [perfil, proprios, notifs, foto] = await Promise.all([
    sb.from('perfis').select('nome_completo,permanente,acesso_expira_em,is_admin,super_admin,bloqueio_organizador').eq('id', u.id).maybeSingle().then(r => r.data).catch(() => null),
    sb.from('boloes').select('id', { count: 'exact', head: true }).eq('user_id', u.id).is('deleted_at', null).then(r => r.count || 0).catch(() => 0),
    rpc('rpc_participante_minhas_notificacoes').catch(() => []),
    rpc('rpc_participante_obter_foto').catch(() => null)
  ]);
  estado.nome = ((u.user_metadata && u.user_metadata.nome_completo) || (perfil && perfil.nome_completo) || '').trim();
  estado.admin = !!(perfil && (perfil.is_admin || perfil.super_admin));
  estado.superAdmin = !!(perfil && perfil.super_admin);
  estado.organizador = !(perfil && perfil.bloqueio_organizador) && (proprios > 0 || acessoOrganizador(perfil));
  estado.naoLidas = (notifs || []).filter(n => !n.lido_em).length;
  // Menu do avatar (como o celular): foto, Gestor × Administrador do Sistema e o selo PRO (ativo / teste até <data>).
  estado.foto = typeof foto === 'string' ? foto : null;
  estado.gestor = !!(perfil && perfil.is_admin && !perfil.super_admin);
  const bloq = !!(perfil && perfil.bloqueio_organizador);
  estado.pro = !bloq && (proprios > 0 || !!(perfil && perfil.permanente)) ? { tipo: 'ativo' }
    : !bloq && perfil && perfil.acesso_expira_em && new Date(perfil.acesso_expira_em) > new Date() ? { tipo: 'teste', ate: perfil.acesso_expira_em } : null;
  estado.carregado = true;
  avisar();
  return estado;
}

export function limparConta() { Object.assign(estado, { nome: '', admin: false, organizador: false, naoLidas: 0, carregado: false }); avisar(); }
