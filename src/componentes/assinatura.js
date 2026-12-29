// Quadro de assinatura, igual ao do app ativo (abrirAssinaturaPad): mostra a assinatura salva para reusar,
// ou deixa desenhar uma nova (limpar, "salvar para uso futuro"). Resolve com a imagem PNG (data URL) ou null.
import { t } from '../lib/i18n.js';
import { rpc } from '../lib/supabase.js';

/** `vale`: confere, depois de buscar a assinatura salva, se a tela que pediu ainda está aberta (sem isso o quadro abriria em outra tela). */
export async function pedirAssinatura(titulo, subtitulo, vale = () => true) {
  let salva = null;
  try { salva = await rpc('rpc_participante_obter_assinatura'); } catch (e) {}
  if (!vale()) return null;
  return new Promise(resolve => {
    const d = document.createElement('m3e-dialog');
    d.className = 'dialogo-assinatura';
    d.innerHTML = `
      <span slot="header">${titulo}</span>
      <p class="meta" style="margin:0 0 12px">${subtitulo}</p>
      ${salva ? `<div class="sig-salva"><img alt="${t('assinatura.assinatura_salva')}"><m3e-button variant="tonal" data-acao="usar">${t('assinatura.usar_esta')}</m3e-button></div>
        <p class="meta" style="text-align:center;margin:8px 0">${t('assinatura.ou_desenhe_nova')}</p>` : ''}
      <canvas class="sig-canvas" aria-label="${titulo}"></canvas>
      <div class="sig-linha"><m3e-button variant="text" data-acao="limpar">${t('geral.limpar')}</m3e-button>
        <label class="sig-salvar"><input type="checkbox" checked> ${t('assinatura.salvar_para_uso_futuro')}</label></div>
      <p class="sig-msg" role="alert"></p>
      <div slot="actions" style="display:flex;gap:8px;justify-content:flex-end">
        <m3e-button variant="text" data-acao="cancelar">${t('geral.cancelar')}</m3e-button>
        <m3e-button variant="filled" data-acao="confirmar">${t('geral.confirmar')}</m3e-button>
      </div>`;
    if (salva) d.querySelector('.sig-salva img').src = salva;
    (document.querySelector('m3e-theme') || document.body).appendChild(d);
    let resultado = null, desenhou = false, ctx = null, desenhando = false;
    const canvas = d.querySelector('canvas');
    const pos = e => { const r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    const preparar = () => {
      const dpr = window.devicePixelRatio || 1, r = canvas.getBoundingClientRect();
      canvas.width = r.width * dpr; canvas.height = r.height * dpr;
      ctx = canvas.getContext('2d'); ctx.scale(dpr, dpr);
      ctx.strokeStyle = '#1434A4'; ctx.lineWidth = 2.5; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    };
    canvas.addEventListener('pointerdown', e => { e.preventDefault(); desenhando = true; const p = pos(e); ctx.beginPath(); ctx.moveTo(p.x, p.y); canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointermove', e => { if (!desenhando) return; e.preventDefault(); const p = pos(e); ctx.lineTo(p.x, p.y); ctx.stroke(); desenhou = true; });
    canvas.addEventListener('pointerup', () => { desenhando = false; });
    const fechar = v => { resultado = v; d.hide(); };
    d.addEventListener('click', async e => {
      const b = e.target.closest('[data-acao]'); if (!b) return;
      const acao = b.dataset.acao;
      if (acao === 'limpar') { const dpr = window.devicePixelRatio || 1; ctx.clearRect(0, 0, canvas.width / dpr, canvas.height / dpr); desenhou = false; }
      else if (acao === 'cancelar') fechar(null);
      else if (acao === 'usar') fechar(salva);
      else if (acao === 'confirmar') {
        if (!desenhou) { d.querySelector('.sig-msg').textContent = t('assinatura.desenhe_antes_confirmar'); return; }
        const png = canvas.toDataURL('image/png');
        if (d.querySelector('.sig-salvar input').checked) { try { await rpc('rpc_participante_salvar_assinatura', { p_assinatura_png: png }); } catch (er) {} }
        fechar(png);
      }
    });
    d.addEventListener('opened', preparar);
    d.addEventListener('closed', () => { d.remove(); resolve(resultado); });
    requestAnimationFrame(() => d.show());
  });
}
