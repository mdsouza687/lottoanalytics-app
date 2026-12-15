// Endereço do site (documentos, manuais e links compartilhados). Em navegador/PWA (https) vale o próprio endereço de onde o app
// foi aberto; no app do Windows (arquivo local) vale o site abaixo. NA MIGRAÇÃO PARA O DOMÍNIO, troque SO esta constante.
export const SITE_PRINCIPAL = 'https://lottoanalytics-participante.netlify.app';
export const SITE = /^https:/.test(location.origin) ? location.origin : SITE_PRINCIPAL;
