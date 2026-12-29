// A assinatura dos termos é obrigatória e vem antes das cotas, do comprovante e da ativação (regra do bolão, 29/12/2026):
// aceitar o convite → assinar → pagar → ativar. Sem ela o bolão não abre, e o aplicativo pede assim que é aberto, na Página Inicial,
// em Bolões, no Perfil e na tela do bolão, até a pessoa assinar. O servidor aplica a mesma regra (assinatura_antes_de_pagar.sql).
import { html } from 'lit';
import { t } from './i18n.js';
import { sb, rpc } from './supabase.js';
import { ir } from './rotas.js';
import { aviso, confirmar } from './avisos.js';
import { usuarioAtual } from './sessao.js';
import { aceitarTermos } from './pagamento.js';
import { nomesCurtos } from './sem-app.js';
import { pedirAssinatura } from '../componentes/assinatura.js';

/** Bolões de que a conta participa (rpc_participante_meus_boloes): convite aceito e sem assinatura, também depois de ativado. */
export const faltaAssinar = b => b.convite_status === 'aceito' && !b.termos_aceitos_em;

let perguntando = false;
/** Pergunta "Falta a sua assinatura": ao abrir o aplicativo, em qualquer tela, e cada vez que a Página Inicial abre, até a pessoa assinar.
 *  `lista`: os bolões sem assinatura, quando a tela já os tem; sem ela, busca. */
export async function cobrarAssinatura(lista) {
  if (perguntando) return;
  perguntando = true;
  try {
    const l = lista || ((await rpc('rpc_participante_meus_boloes', undefined, 8000).catch(() => null)) || []).filter(faltaAssinar);
    if (!l.length) return;
    const outro = document.querySelector('m3e-dialog[open]');
    if (outro) await new Promise(r => outro.addEventListener('closed', r, { once: true })); // espera a janela de novidades ou de prêmio fechar
    while (document.getElementById('doc-print-overlay')) await new Promise(r => setTimeout(r, 400)); // nem cobre um documento aberto
    if (!usuarioAtual() || /^#\/bolao\/[^/]+$/.test(location.hash)) return; // saiu da conta, ou já está num bolão, que pede sozinho
    const sim = await confirmar(t(l.length === 1 ? 'v7.as.pedir' : 'v7.as.pedir_n', { nome: l[0].nome, nomes: l.map(b => b.nome).join(', ') }),
      t('v7.as.agora'), false, { titulo: t('v7.as.titulo'), cancelar: t('v7.as.depois') });
    if (sim) ir('/bolao/' + l[0].bolao_id);
  } finally { perguntando = false; }
}

/** Inscrições de um bolão, na visão de quem organiza: participante ativo que ainda não assinou. */
export const semAssinar = p => !p.termos_aceitos_em && (p.status || 'ativo') !== 'inativo';

/** Abre o quadro de assinatura (com a assinatura guardada, para reutilizar) e grava. Devolve a inscrição atualizada, ou null se a pessoa não assinou. */
export async function assinarTermos(bpId, vale) {
  const png = await pedirAssinatura(t('boloes.assinar_termos_titulo'), t('boloes.assinar_termos_desc'), vale);
  if (!png) return null;
  try { return (await aceitarTermos(bpId, png)) || {}; }
  catch (e) { aviso(t('boloes.erro_assinar', { msg: e.message })); return null; }
}

/** Quem organiza e também participa: assina e já pode marcar a própria parte como paga (o PIX é dele mesmo). */
export async function assinarMinhaParte(p, vale) {
  const r = await assinarTermos(p.id, vale);
  if (!r) return false;
  if ((r.status_pag || p.status_pag) !== 'pago' && await confirmar(t('v7.as.minha_paga'), t('v7.as.marcar_paga'), false, { cancelar: t('v7.as.ainda_nao') })) {
    const { error } = await sb.from('bolao_participantes').update({ status_pag: 'pago' }).eq('id', p.id);
    if (error) aviso(t('organizador.erro_salvar_participante', { msg: error.message }));
  }
  return true;
}

/** Faixas de quem organiza: a própria assinatura, com o botão, e os nomes de quem falta. Quem ainda não tem conta aparece em avisoSemApp. */
export function faixasAssinatura(lista, ativado, recarregar) {
  const eu = (usuarioAtual() || {}).id, faltam = (lista || []).filter(p => p.participante_user_id && semAssinar(p));
  const minha = faltam.find(p => p.participante_user_id === eu), outros = faltam.filter(p => p !== minha).map(p => p.nome);
  return html`
    ${minha ? html`<div class="faixa warn"><m3e-icon name="edit"></m3e-icon><span>${t('v7.as.titulo')}. ${t('v7.as.obrigatoria')}</span>
      <button type="button" class="la-btn ouro" @click=${async () => { if (await assinarMinhaParte(minha)) recarregar(); }}>${t('v7.as.agora')}</button></div>` : ''}
    ${outros.length ? html`<div class="faixa warn"><m3e-icon name="edit"></m3e-icon><span>${t((ativado ? 'v7.as.org_ativado' : 'v7.as.org') + (outros.length === 1 ? '' : '_n'), { nomes: nomesCurtos(outros) })}</span></div>` : ''}`;
}
