// Instalador do Windows: endereço, versão e tamanho (página de apresentação e Página Inicial).
// O instalador desta versão tem endereço previsível, então o botão já nasce com ele; a consulta ao release mais recente no GitHub
// (repositório público) só acrescenta o tamanho e corrige o endereço se mudar. Sem rede ou no limite de consultas, fica o previsível.
import { rodandoInstalado } from './pwa.js';
const API_RELEASE = 'https://api.github.com/repos/mdsouza687/lottoanalytics-app/releases/latest';
const CHAVE_WIN = 'la7_win_release';

/** Avisa `ao({ v, mb, url })` uma vez com o endereço previsível e outra com os dados do release. */
export async function instaladorWindows(ao) {
  ao({ v: __VERSAO__, mb: null, url: `https://github.com/mdsouza687/lottoanalytics-app/releases/download/v${__VERSAO__}/LottoAnalytics-Setup-${__VERSAO__}.exe` });
  try { const c = sessionStorage.getItem(CHAVE_WIN); if (c) { ao(JSON.parse(c)); return; } } catch (e) { /* ok */ }
  try {
    const r = await fetch(API_RELEASE, { headers: { Accept: 'application/vnd.github+json' } });
    if (!r.ok) throw new Error('release ' + r.status);
    const j = await r.json(), a = (j.assets || []).find(x => /\.exe$/i.test(x.name));
    if (!a) throw new Error('sem instalador');
    const win = { v: String(j.tag_name || '').replace(/^v/, ''), mb: Math.round(a.size / 1048576), url: a.browser_download_url };
    ao(win);
    try { sessionStorage.setItem(CHAVE_WIN, JSON.stringify(win)); } catch (e) { /* ok */ }
  } catch (e) { /* fica o endereço previsível */ }
}

/** O convite para baixar só faz sentido no navegador de um computador com Windows (não no celular nem com o app já instalado). */
export const podeBaixarWindows = () => !rodandoInstalado() && /Windows NT/.test(navigator.userAgent);
