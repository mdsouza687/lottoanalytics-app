import { createClient } from '@supabase/supabase-js';

// Mesmo banco dos apps atuais. Em "npm run dev" usa o projeto de desenvolvimento (.env.development).
export const AMBIENTE = import.meta.env.VITE_AMBIENTE || 'desenvolvimento';
export const sb = createClient(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_KEY, {
  auth: { persistSession: true, autoRefreshToken: true, storageKey: 'la7_auth' }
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
