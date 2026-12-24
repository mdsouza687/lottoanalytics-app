// Um toque por vez: enquanto a tela grava, o segundo toque no botão não faz nada. Sem isso, dois toques rápidos em
// "Continuar" criavam dois cadastros da mesma pessoa, e o segundo podia ficar sem WhatsApp e e-mail (24/12/2026).
// O botão usa ?disabled=${this.ocupada}.
export async function umaVez(tela, gravar) {
  if (tela.ocupada) return;
  tela.ocupada = true; tela.requestUpdate();
  try { await gravar(); } finally { tela.ocupada = false; tela.requestUpdate(); }
}
