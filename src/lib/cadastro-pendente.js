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
      // País, documento do país (só os 4 últimos), estado e data de nascimento (16/12/2026); o servidor recusa menor de 18 anos
      if (m.pais) await rpc('rpc_participante_salvar_perfil_pais', { p_pais: m.pais, p_doc_tipo: m.doc_tipo || '', p_doc_ultimos: m.doc_ultimos || '', p_doc_estado_emissor: '',
        p_estado_residencia: m.estado_residencia || '', p_data_nascimento: m.data_nascimento || null, p_pag_tipo: '', p_pag_valor: '' });
      if (m.quer_teste) await rpc('rpc_solicitar_teste_organizador');
      await sb.auth.updateUser({ data: { cadastro_pendente: null, quer_teste: null, cpf: null, pix: null, pix_tipo: null, pais: null, doc_tipo: null, doc_ultimos: null, estado_residencia: null, data_nascimento: null } });
      return true;
    } catch (e) { console.warn('[cadastro pendente]', e && e.message); return false; } // tenta de novo na próxima abertura
    finally { corrente = null; }
  })();
  return corrente;
}
