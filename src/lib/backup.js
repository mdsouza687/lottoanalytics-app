// Cópia de segurança, igual ao Desktop 6.2.1 (exportarBackup / importarBackup / verificarAvisoBackup /
// verificarBackupAutomaticoDiario):
//  • Exportar: arquivo .json com os bolões, participantes, concursos e jogos que a pessoa enxerga no servidor (mesmas
//    tabelas e filtros do Desktop) + as preferências deste aparelho (localStorage). Mesmo formato (_versao 3), então
//    um arquivo da v7 e um do Desktop são lidos pelos dois.
//  • Restaurar: volta as preferências do aparelho. Os bolões e jogos continuam no servidor (como no Desktop, que só
//    devolve ao aparelho o que fica guardado nele — na v7 não há cache local de resultados para restaurar).
//  • No app do Windows (como o Desktop): cópia automática uma vez por dia e lembrete depois de 3 dias sem cópia.
import { t } from './i18n.js';
import { sb } from './supabase.js';
import { aviso } from './avisos.js';

const CHAVE = 'lotto_ultimo_backup'; // mesma chave do Desktop
const sem = s => String(s || '').replace(/[\p{Extended_Pictographic}️]/gu, '').trim();

export async function exportarBackup() {
  try {
    const dump = { _app: 'LottoAnalytics (Supabase)', _versao: 3, _exportadoEm: new Date().toISOString(), stores: { resultados: [], historico: [], bolao_grupos: [] } };
    const [b, p, c, j] = await Promise.all([
      sb.from('boloes').select('*').is('deleted_at', null),
      sb.from('bolao_participantes').select('*').is('deleted_at', null),
      sb.from('bolao_concursos').select('*'),
      sb.from('jogos').select('*').is('deleted_at', null)
    ]);
    const erro = [b, p, c, j].find(r => r.error);
    if (erro) throw erro.error;
    dump.stores.boloes = b.data || []; dump.stores.bolao_participantes = p.data || [];
    dump.stores.bolao_concursos = c.data || []; dump.stores.jogos = j.data || [];
    const total = dump.stores.boloes.length + dump.stores.bolao_participantes.length + dump.stores.bolao_concursos.length + dump.stores.jogos.length;
    try { dump.localStorage = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (!/^sb-|auth-token/.test(k)) dump.localStorage[k] = localStorage.getItem(k); } } catch (e) { /* sem acesso */ }
    const url = URL.createObjectURL(new Blob([JSON.stringify(dump)], { type: 'application/json' }));
    const dt = new Date(), z = n => ('0' + n).slice(-2);
    const a = document.createElement('a');
    a.href = url; a.download = 'LottoAnalytics_Supabase_backup_' + dt.getFullYear() + z(dt.getMonth() + 1) + z(dt.getDate()) + '_' + z(dt.getHours()) + z(dt.getMinutes()) + '.json';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    try { localStorage.setItem(CHAVE, String(Date.now())); } catch (e) { /* ok */ }
    aviso(sem(t('v7.fx.exportado_toast', { n: total })));
    return total;
  } catch (e) { aviso(sem(t('v7.fx.erro_exportar', { msg: e.message }))); return -1; }
}

export async function importarBackup(file) {
  if (!file) return;
  try {
    const dump = JSON.parse(await file.text());
    if (!dump || !dump.stores) { aviso(sem(t('v7.fx.arquivo_invalido'))); return; }
    let n = 0;
    // Não restaura a sessão de login (as chaves do Supabase), só as preferências.
    if (dump.localStorage) { for (const k in dump.localStorage) { if (/^sb-|auth-token/.test(k)) continue; try { localStorage.setItem(k, dump.localStorage[k]); n++; } catch (e) { /* ok */ } } }
    aviso(sem(t('v7.fx.importado_toast', { n })));
    setTimeout(() => location.reload(), 1200);
  } catch (e) { aviso(sem(t('v7.fx.erro_importar', { msg: e.message }))); }
}

async function temJogos() {
  try { const r = await sb.from('jogos').select('id', { count: 'exact', head: true }).is('deleted_at', null); return r.count || 0; } catch (e) { return 0; }
}

/** Só no app do Windows (window.lottoPrint vem do preload), como o Desktop: cópia diária e lembrete de 3 dias. */
export function instalarBackupWindows() {
  if (!window.lottoPrint) return;
  setTimeout(async () => {
    try {
      const { data: { session } } = await sb.auth.getSession(); if (!session) return;
      const ultimo = parseInt(localStorage.getItem(CHAVE) || '0', 10);
      if (ultimo && Date.now() - ultimo > 3 * 864e5) aviso(sem(t('v7.fx.ja_faz_dias')));
      if (new Date(ultimo || 0).toDateString() !== new Date().toDateString() && await temJogos() > 0) exportarBackup();
    } catch (e) { /* sem rede: tenta na próxima abertura */ }
  }, 8000);
}
