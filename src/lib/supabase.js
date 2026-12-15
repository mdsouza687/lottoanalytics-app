import { createClient } from '@supabase/supabase-js';

// Link que chega do e-mail (troca de senha ou confirmação): o Supabase deixa o resultado no endereço (#...) e o apaga logo ao
// lê-lo; por isso o que importa é guardado aqui, no carregamento do arquivo, antes de o cliente abaixo nascer.
const HASH_INICIAL = location.hash || '';
export const EM_RECUPERACAO = /[#&]type=recovery(&|$)/.test(HASH_INICIAL);
export const ERRO_LINK = (/[#&]error_code=([a-z_]+)/.exec(HASH_INICIAL) || [])[1] || '';

// Mesmo banco dos apps atuais. Em "npm run dev" usa o projeto de desenvolvimento (.env.development).
export const AMBIENTE = import.meta.env.VITE_AMBIENTE || 'desenvolvimento';
export const sb = createClient(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_KEY, {
  // Chave padrão do Supabase (sb-<projeto>-auth-token), a MESMA dos dois apps atuais: na troca para a 6.2.2 quem já
  // está logado continua logado (com uma chave própria todo mundo teria de entrar de novo — achado no teste de 10/12).
  auth: { persistSession: true, autoRefreshToken: true }
});

/** Chama uma RPC e devolve os dados, ou lança um erro com a mensagem do banco. Corta em `ms` milissegundos. */
export async function rpc(nome, params, ms = 15000) {
  let timer;
  const limite = new Promise((_, rej) => { timer = setTimeout(() => rej(new Error('tempo')), ms); });
  try {
    const { data, error } = await Promise.race([sb.rpc(nome, params), limite]);
    if (error) throw error;
    return data;
  } finally { clearTimeout(timer); }
}
