// Abrir o WhatsApp direto com a mensagem pronta (como o 6.2.1: convite com o link para instalar/entrar no app).
// O contato precisa estar no WhatsApp de quem envia. A aba é aberta ANTES de qualquer espera (navegadores bloqueiam
// janelas abertas depois de uma consulta ao servidor); no app do Windows o link já vai direto para o navegador/WhatsApp.
const ehWindows = () => /Electron/.test(navigator.userAgent);

/** Número no formato do wa.me: só dígitos, com 55 quando é celular brasileiro sem código do país. */
export function numeroWhatsapp(w) {
  const s = String(w || '').trim();
  const d = s.replace(/\D/g, '');
  return s.charAt(0) === '+' ? d : (d.length <= 11 ? '55' + d : d);
}

/** Abre uma aba vazia já no toque (antes das consultas); devolve { enviar(numero, msg), cancelar() }. */
export function prepararWhatsapp() {
  const aba = ehWindows() ? null : window.open('', '_blank');
  return {
    enviar(numero, msg) {
      const url = 'https://wa.me/' + numeroWhatsapp(numero) + '?text=' + encodeURIComponent(msg);
      if (aba && !aba.closed) aba.location.href = url; else window.open(url, '_blank', 'noopener');
    },
    cancelar() { try { if (aba && !aba.closed) aba.close(); } catch (e) { /* ok */ } },
  };
}

/** Mensagem para um grupo: sem número, o WhatsApp mostra a lista e a pessoa escolhe o grupo (o link não aceita um grupo já marcado). */
export const abrirGrupoWhatsapp = msg => window.open('https://wa.me/?text=' + encodeURIComponent(msg), '_blank', 'noopener');
