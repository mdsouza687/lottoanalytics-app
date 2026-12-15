// Cadastro com confirmação de e-mail: ao criar a conta, CPF, PIX e o pedido do teste de 30 dias ficam guardados nos dados da
// conta (cadastro_pendente). Sem confirmação não há sessão para gravar na hora; quando a pessoa clica no link do e-mail e entra,
// isto grava o que faltava e apaga os dados temporários. Pode rodar mais de uma vez sem efeito duplo (as funções do banco são
// idempotentes). Duas chamadas ao mesmo tempo dividem a mesma execução.
import { sb, rpc } from './supabase.js';

let corrente = null;
export function concluirCadastroPendente(user) {
  const m = user && user.user_metadata;
  if (!m || !m.cadastro_pendente) return Promise.resolve(false);
  if (corrente) return corrente;
  corrente = (async () => {
    try {
      await rpc('rpc_participante_salvar_perfil_inicial', { p_cpf: m.cpf || '', p_pix: m.pix || '', p_pix_tipo: m.pix_tipo || 'cpf' });
      if (m.quer_teste) await rpc('rpc_solicitar_teste_organizador');
      await sb.auth.updateUser({ data: { cadastro_pendente: null, quer_teste: null, cpf: null, pix: null, pix_tipo: null } });
      return true;
    } catch (e) { console.warn('[cadastro pendente]', e && e.message); return false; } // tenta de novo na próxima abertura
    finally { corrente = null; }
  })();
  return corrente;
}
