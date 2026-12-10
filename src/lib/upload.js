// Envio de arquivo com a porcentagem real (_uploadComProgresso + _toastProgresso do celular 6.2.1): o supabase-js não
// informa o progresso, então o envio vai por XHR direto à Storage API, e um aviso fixo mostra "Enviando… N%" até acabar.
// Útil no celular com arquivo grande e internet lenta — sem isso parecia que o botão não tinha feito nada.
import { sb } from './supabase.js';
import { t } from './i18n.js';

let caixa = null;
function mostrar(texto, pct) {
  if (!caixa) {
    caixa = document.createElement('div'); caixa.className = 'aviso-progresso'; caixa.setAttribute('role', 'status');
    caixa.innerHTML = '<span></span><i><b></b></i>';
    (document.querySelector('m3e-theme') || document.body).appendChild(caixa);
  }
  caixa.querySelector('span').textContent = texto;
  caixa.querySelector('b').style.width = Math.max(0, Math.min(100, pct)) + '%';
}
function esconder() { if (caixa) { caixa.remove(); caixa = null; } }

/** Envia `blob` para bucket/caminho mostrando o progresso com o texto da chave `chaveTexto` ({pct}). */
export async function enviarComProgresso(bucket, caminho, blob, contentType, chaveTexto) {
  const { data } = await sb.auth.getSession();
  const token = data && data.session && data.session.access_token;
  if (!token) throw new Error(t('geral.sessao_expirada'));
  mostrar(t(chaveTexto, { pct: 0 }), 0);
  try {
    await new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open('POST', import.meta.env.VITE_SUPABASE_URL + '/storage/v1/object/' + bucket + '/' + caminho, true);
      xhr.setRequestHeader('Authorization', 'Bearer ' + token);
      xhr.setRequestHeader('apikey', import.meta.env.VITE_SUPABASE_KEY);
      xhr.setRequestHeader('Content-Type', contentType);
      if (xhr.upload) xhr.upload.onprogress = e => { if (e.lengthComputable) { const p = Math.round(e.loaded / e.total * 100); mostrar(t(chaveTexto, { pct: p }), p); } };
      xhr.onload = () => xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new Error(t('geral.falha_upload_http', { status: xhr.status })));
      xhr.onerror = () => reject(new Error(t('geral.falha_rede_upload')));
      xhr.send(blob);
    });
  } finally { esconder(); }
}
