// Resultados: atualização manual (botão Atualizar) e a leitura automática do portal da Caixa no aparelho do
// administrador — as duas iguais ao app ativo (_atualizarResultadosManual e _publicarResultadosDoPortal).
import { t } from './i18n.js';
import { sb } from './supabase.js';
import { regras } from './jogos.js';
import { usuarioAtual } from './sessao.js';

/** Portal da Caixa pelo aparelho do ADMINISTRADOR: o servidor não alcança a Caixa (bloqueio de IP de datacenter); o
 *  aparelho lê o portal e publica o resultado PROVISÓRIO (rpc_publicar_resultado_provisorio: só administrador, só o
 *  próximo concurso, nunca regride; o oficial completo substitui depois). Ao abrir, ao voltar ao app e a cada 90 s com
 *  o app visível (o intervalo mínimo de 60 s vale por dentro); quem não é administrador sai na hora. */
export function instalarPortalAdministrador() {
  const rodar = async () => {
    if (!usuarioAtual()) return;
    try { const L = await regras(); await L._publicarResultadosDoPortal(false); } catch (e) { /* silencioso, como no ativo */ }
  };
  setTimeout(rodar, 2500);
  setInterval(() => { if (document.visibilityState === 'visible') rodar(); }, 90000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') rodar(); });
}

let atualizando = false;
/** Botão Atualizar: portal (administrador) + função atualizar-resultados com forcar:true. Devolve o relatório
 *  { rel, porLoteria, duracao, houveNovidade, semSorteioHoje } ou null se já estiver atualizando. */
export async function atualizarResultados() {
  if (atualizando) return null;
  atualizando = true;
  const inicio = Date.now();
  try {
    const L = await regras();
    await L._publicarResultadosDoPortal(true);
    const url = import.meta.env.VITE_SUPABASE_URL, key = import.meta.env.VITE_SUPABASE_KEY;
    const r = await fetch(url + '/functions/v1/atualizar-resultados', {
      method: 'POST', headers: { Authorization: 'Bearer ' + key, apikey: key, 'Content-Type': 'application/json' }, body: JSON.stringify({ forcar: true })
    });
    const rel = await r.json().catch(() => ({}));
    const { data: linhas } = await sb.from('resultados').select('loteria,dados');
    const porLoteria = {}; (linhas || []).forEach(l => { porLoteria[l.loteria] = l.dados; });
    const houveNovidade = L.LOTERIAS_HOME.some(k => rel && typeof rel[k] === 'string' && rel[k].indexOf('ok - ') === 0);
    return { rel, porLoteria, duracao: ((Date.now() - inicio) / 1000).toFixed(1), houveNovidade, semSorteioHoje: !L._algumaCaixaSorteiaHoje() };
  } finally { atualizando = false; }
}
export const textoSemNovidade = semSorteioHoje => t(semSorteioHoje ? 'geral.hoje_sem_sorteio_caixa' : 'geral.caixa_nao_liberou');
