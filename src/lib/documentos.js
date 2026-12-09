// Documentos do bolão (Termos e Condições, Termo de Constituição, Dossiê do Prêmio): usa os geradores copiados
// do app ativo (src/legado/documentos.js, gerado por scripts/extrair-legado.mjs documentos), carregados só quando
// alguém abre um documento. O texto jurídico é exatamente o do app ativo.
import { t, idiomaAtual } from './i18n.js';
import { sb } from './supabase.js';
import { aviso, confirmar, alertar } from './avisos.js';

let geradores = null;
async function carregar() {
  if (geradores) return geradores;
  const { instalarDocumentos } = await import('../legado/documentos.js');
  geradores = instalarDocumentos({
    t, sb, toast: m => aviso(String(m).replace(/<[^>]+>/g, '')), laConfirm: confirmar, laAlerta: alertar, _idiomaAtual: idiomaAtual,
    SUPABASE_CONFIG: { url: import.meta.env.VITE_SUPABASE_URL, key: import.meta.env.VITE_SUPABASE_KEY }, versao: __VERSAO__
  });
  return geradores;
}

/** tipo: 'termos' | 'constituicao' | 'dossie'. info = linha de rpc_participante_status_pagamento (+ faixas_ativas). */
export async function abrirDocumento(tipo, bolaoId, info) {
  try {
    const g = await carregar();
    g.definirInfo(info);
    if (tipo === 'termos') return g.abrirTermosCondicoes();
    if (tipo === 'constituicao') return g.abrirTermoConstituicao(bolaoId);
    if (tipo === 'dossie') return g.abrirDossiePremio(bolaoId);
  } catch (e) { aviso(t('geral.erro_enviar', { msg: e.message })); }
}

/** Documentos do organizador, como no painel do bolão do app ativo (_rbGerar*):
 *  'relatorio' | 'constituicao' | 'termos' | 'dossie' | 'dossie-mascarado'. */
export async function abrirDocumentoOrganizador(tipo, bolaoId) {
  try {
    const g = await carregar();
    if (tipo === 'relatorio') return g._rbGerarRelatorioBolao(bolaoId);
    if (tipo === 'constituicao') return g._rbGerarTermoConstituicao(bolaoId);
    if (tipo === 'termos') return g._rbGerarTermosCondicoes(bolaoId);
    if (tipo === 'dossie') return g._rbGerarDossiePremio(bolaoId);
    if (tipo === 'dossie-mascarado') return g._rbGerarDossiePremio(bolaoId, true);
  } catch (e) { aviso(t('geral.erro_enviar', { msg: e.message })); }
}
