// "Mudamos de endereço": só aparece em quem abre o app pelo endereço antigo (Netlify). No domínio novo e no app do Windows não aparece.
// Quem tem o app instalado vê este aviso quando a atualização chega. "Continuar aqui por enquanto" some até a próxima abertura.
// Ao ir para o endereço novo, a assinatura de notificações DESTE endereço é cancelada: sem isso o aparelho receberia cada
// aviso em dobro (uma assinatura por endereço). Sessão, app instalado e biometria são por endereço: a pessoa entra de novo lá.
import { t } from './i18n.js';
import { SITE_PRINCIPAL, ENDERECO_ANTIGO } from './site.js';
import { desativarPush, pushSuportado } from './push.js';

let mostrado = false;
export function avisarMudancaEndereco() {
  if (!ENDERECO_ANTIGO || mostrado) return;
  try { if (sessionStorage.getItem('la_mudanca_adiada')) return; } catch (e) {}
  mostrado = true;
  const site = SITE_PRINCIPAL.replace(/^https:\/\//, '');
  const d = document.createElement('m3e-dialog');
  const h = document.createElement('span'); h.slot = 'header'; h.textContent = t('v7.mud.titulo'); d.appendChild(h);
  const p = document.createElement('p');
  p.style.cssText = 'margin:0;font-size:15px;line-height:22px;white-space:pre-line';
  p.textContent = t('v7.mud.texto', { site });
  const acoes = document.createElement('div');
  acoes.slot = 'actions'; acoes.style.cssText = 'display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap';
  const botao = (texto, valor, variante) => {
    const b = document.createElement('m3e-button'); b.setAttribute('variant', variante);
    const a = document.createElement('m3e-dialog-action'); a.setAttribute('return-value', valor); a.textContent = texto;
    b.appendChild(a); return b;
  };
  acoes.append(botao(t('v7.mud.depois'), 'depois', 'text'), botao(t('v7.mud.abrir', { site }), 'abrir', 'filled'));
  d.append(p, acoes);
  (document.querySelector('m3e-theme') || document.body).appendChild(d);
  d.addEventListener('closed', async () => {
    const escolha = d.returnValue; d.remove();
    if (escolha !== 'abrir') { try { sessionStorage.setItem('la_mudanca_adiada', '1'); } catch (e) {} return; }
    try { if (pushSuportado()) await Promise.race([desativarPush(), new Promise(r => setTimeout(r, 4000))]); } catch (e) {}
    if (!window.open(SITE_PRINCIPAL + '/', '_blank')) location.href = SITE_PRINCIPAL + '/';
  });
  requestAnimationFrame(() => d.show());
}
