// Endereço do site (documentos, manuais e links compartilhados). Em navegador/PWA (https) vale o próprio endereço de onde o app
// foi aberto; no app do Windows (arquivo local) vale o site abaixo. Endereço principal: o domínio (desde 15/12/2026).
export const SITE_PRINCIPAL = 'https://lottoanalytics.com.br';
export const SITE = /^https:/.test(location.origin) ? location.origin : SITE_PRINCIPAL;
// Endereços antigos (Netlify): quem abre o app por aqui vê o aviso "Mudamos de endereço" (lib/mudanca-endereco.js).
export const ENDERECO_ANTIGO = /(^|\.)netlify\.app$/.test(location.hostname);
// Página institucional (manual, Regras, ITCMD) já aberta no idioma do app.
export const noIdioma = (url, idioma) => url + '?lang=' + idioma;
// E-mail de suporte (dúvidas, cadastro e senha). Aparece no Perfil, na tela de entrada e nos manuais.
export const EMAIL_SUPORTE = 'suporte@lottoanalytics.com.br';
