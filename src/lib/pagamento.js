// Comprovante do PIX e cotas, com as mesmas regras do app ativo (_enviarComprovantePix, _salvarCotasEscolhidas):
// envia a foto (reduzida a 1600 px) ou o PDF para o armazenamento "comprovantes", registra em bolao_comprovantes_pix,
// pede à função validar-comprovante-pix a leitura do valor e trata cada resposta (pago, repetido, incompleto,
// outra quantidade de cotas → pergunta se ajusta, valor que não confere, não lido → organizador confere).
import { sb, rpc } from './supabase.js';
import { t, traduzirValor } from './i18n.js';
import { aviso, confirmar, alertar } from './avisos.js';
import { enviarComProgresso } from './upload.js';

const fmt = x => traduzirValor(Number(x || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }));

function reduzirImagem(file, maxLado) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      let w = img.width, h = img.height;
      if (w > h && w > maxLado) { h = Math.round(h * maxLado / w); w = maxLado; }
      else if (h >= w && h > maxLado) { w = Math.round(w * maxLado / h); h = maxLado; }
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      c.getContext('2d').drawImage(img, 0, 0, w, h);
      c.toBlob(b => b ? resolve(b) : reject(new Error(t('geral.falha_processar_imagem'))), 'image/jpeg', 0.85);
    };
    img.onerror = () => reject(new Error(t('geral.arquivo_nao_imagem_valida')));
    img.src = URL.createObjectURL(file);
  });
}

export async function listarComprovantes(bpId) {
  if (!bpId) return [];
  const { data } = await sb.from('bolao_comprovantes_pix').select('id,foto_url,created_at').eq('bolao_participante_id', bpId).order('created_at', { ascending: false });
  return data || [];
}

const validar = async (id, acao) => { try { const r = await sb.functions.invoke('validar-comprovante-pix', { body: acao ? { comprovante_id: id, acao } : { comprovante_id: id } }); return r && r.data; } catch (e) { return null; } };

/** Envia o comprovante. Devolve quando terminou (a tela recarrega depois). */
export async function enviarComprovante(bpId, bolaoId, file) {
  aviso(t('boloes.enviando_comprovante'));
  try {
    const pdf = file.type === 'application/pdf';
    const blob = pdf ? file : await reduzirImagem(file, 1600);
    const { data: { user } } = await sb.auth.getUser();
    if (!user) { aviso(t('geral.sessao_expirada')); return; }
    const caminho = user.id + '/' + bolaoId + '/' + Date.now() + '-' + Math.random().toString(36).slice(2, 8) + '.' + (pdf ? 'pdf' : 'jpg');
    await enviarComProgresso('comprovantes', caminho, blob, pdf ? 'application/pdf' : 'image/jpeg', 'boloes.enviando_comprovante_pct');
    const url = sb.storage.from('comprovantes').getPublicUrl(caminho).data.publicUrl + '?v=' + Date.now();
    const { data: ins, error } = await sb.from('bolao_comprovantes_pix').insert({ bolao_id: bolaoId, bolao_participante_id: bpId, participante_user_id: user.id, foto_url: url }).select('id').single();
    if (error) throw error;
    aviso(t('boloes.verificando_comprovante'));
    let conf = await validar(ins.id);
    let ajustadas = 0;
    if (conf && (conf.resultado === 'duplicado' || conf.resultado === 'incompleto')) {
      aviso(t(conf.resultado === 'duplicado' ? 'boloes.comprovante_duplicado' : 'boloes.comprovante_incompleto_' + (conf.faltou === 'valor' ? 'valor' : conf.faltou === 'data' ? 'data' : 'ambos')));
      return;
    }
    if (conf && conf.resultado === 'cotas_diferentes') {
      const k = conf.cotas_pagas, n = conf.cotas_atuais;
      const txt = conf.transferido > 0
        ? t('boloes.comprovante_cotas_transf', { pago: fmt(conf.valor_pago), transf: fmt(conf.transferido), total: fmt(Number(conf.valor_pago || 0) + Number(conf.transferido || 0)), k, n })
        : t(k < n ? 'boloes.comprovante_cotas_menor' : 'boloes.comprovante_cotas_maior', { pago: fmt(conf.valor_pago), k, n, esperado: fmt(conf.esperado), dif: fmt(Math.abs(conf.valor_pago - conf.esperado)) });
      if (!(await confirmar(txt.replace(/<[^>]+>/g, ''), t('boloes.ajustar_para_cotas', { k })))) {
        await validar(ins.id, 'descartar');
        aviso(t('boloes.comprovante_descartado'));
        return;
      }
      await rpc('rpc_participante_definir_cotas', { p_bolao_participante_id: bpId, p_cotas: k });
      ajustadas = k;
      aviso(t('boloes.verificando_comprovante'));
      conf = await validar(ins.id);
    }
    if (conf && conf.resultado === 'valor_diferente') { aviso(t('boloes.comprovante_valor_nao_confere', { valor: fmt(conf.esperado) })); return; }
    try { await rpc('rpc_participante_notificar_comprovante', { p_bolao_participante_id: bpId }); } catch (e) {}
    const confirmado = conf && conf.resultado === 'confirmado';
    aviso(ajustadas && confirmado ? t('boloes.cotas_ajustadas_toast', { k: ajustadas })
      : t(confirmado ? 'boloes.comprovante_pago_toast' : conf && (conf.resultado === 'nao_encontrado' || conf.resultado === 'falha_leitura') ? 'boloes.comprovante_enviado_conferir' : 'boloes.comprovante_enviado_toast'));
  } catch (e) { aviso(t('boloes.erro_enviar_comprovante', { msg: e.message })); }
}

/** Mínimo de cotas quando há saldo transferido ou pagamento anterior (mesma regra do ativo). */
export function cotasMinimas(preco, credito) { return credito > 0 && preco > 0 ? Math.max(1, Math.ceil((credito - 0.005) / preco)) : 1; }

/** Salva as cotas escolhidas e avisa o valor exato do PIX quando há saldo (mesmas mensagens do ativo). */
export async function salvarCotas(bpId, cotas, { pago, atual, preco, credito }) {
  if (cotas < 1) { aviso(t('boloes.cotas_qtd_invalida')); return false; }
  let data;
  try { data = await rpc('rpc_participante_definir_cotas', { p_bolao_participante_id: bpId, p_cotas: cotas }); }
  catch (e) { aviso(t('boloes.erro_salvar_cotas', { msg: e.message })); return false; }
  const alerta = m => alertar(String(m).replace(/<[^>]+>/g, ''));
  if (pago) { if (cotas !== atual) await alerta(t('boloes.cotas_aumentadas_saldo', { n: cotas })); }
  else if (credito > 0 && preco > 0) {
    const final = (data && data.cotas) || cotas;
    const valPix = Math.round((final * preco - credito) * 100) / 100;
    const chave = final !== cotas ? (valPix > 0 ? 'boloes.cotas_adaptadas_pix' : 'boloes.cotas_adaptadas_cobre') : (valPix > 0 ? 'boloes.pix_valor_exato' : 'boloes.pix_saldo_cobre');
    await alerta(t(chave, { n: final, pedidas: cotas, total: fmt(final * preco), transferido: fmt(credito), valor: fmt(Math.max(0, valPix)) }));
  }
  return true;
}

let ipCache = null;
async function meuIp() {
  if (ipCache) return ipCache;
  try { ipCache = (await (await fetch('https://api.ipify.org?format=json')).json()).ip || null; } catch (e) { ipCache = null; }
  return ipCache;
}

/** Aceita os termos com a assinatura (mesma RPC e dados do ativo: imagem, IP e navegador). */
export async function aceitarTermos(bpId, png) {
  const ip = await meuIp();
  return rpc('rpc_participante_aceitar_termos', { p_bolao_participante_id: bpId, p_assinatura_png: png, p_ip_address: ip, p_user_agent: navigator.userAgent });
}

/** Organizador envia o comprovante de PIX em nome do participante (cópia de _orgEnviarComprovantePix): sem a conferência
 *  automática que roda quando o próprio participante envia; fica marcado como enviado pelo organizador. */
export async function enviarComprovanteOrganizador(bpId, participanteUserId, bolaoId, file, nome = '') {
  aviso(t('boloes.enviando_comprovante'));
  const pdf = file.type === 'application/pdf';
  const blob = pdf ? file : await reduzirImagem(file, 1600);
  const { data: { user } } = await sb.auth.getUser();
  if (!user) { aviso(t('geral.sessao_expirada')); return false; }
  const caminho = user.id + '/' + bolaoId + '/' + Date.now() + '-' + Math.random().toString(36).slice(2, 8) + '.' + (pdf ? 'pdf' : 'jpg');
  await enviarComProgresso('comprovantes', caminho, blob, pdf ? 'application/pdf' : 'image/jpeg', 'boloes.enviando_comprovante_pct');
  const url = sb.storage.from('comprovantes').getPublicUrl(caminho).data.publicUrl + '?v=' + Date.now();
  const { error } = await sb.from('bolao_comprovantes_pix').insert({ bolao_id: bolaoId, bolao_participante_id: bpId, participante_user_id: participanteUserId, foto_url: url, enviado_pelo_organizador: true });
  if (error) throw error;
  aviso(nome ? t('v7.org.comp_em_nome', { nome }) : t('boloes.comprovante_enviado_toast'));
  return true;
}
