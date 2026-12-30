// Vídeos explicativos (YouTube), iguais aos do app ativo: um por documento e idioma, abertos numa janela
// com o vídeo embutido, "Abrir no YouTube" e "Fechar".
import { t, idiomaAtual } from './i18n.js';

// Copiado de LA_VIDEOS_DOC do app ativo (6.2.1).
export const VIDEOS_DOC = {
  'doc-termos': { 'pt-BR': 'https://youtu.be/C5AZy7ieeGo', 'en-US': 'https://youtu.be/hVvv1a15Hug', 'en-GB': 'https://youtu.be/XEJacxQPJbk', 'es-ES': 'https://youtu.be/-BOx4A3xsfo', 'it-IT': 'https://youtu.be/VjIX7hW9Amw' },
  'doc-termo': { 'pt-BR': 'https://youtu.be/BeP8f0ymhzg', 'en-US': 'https://youtu.be/1XpAXl81MAc', 'en-GB': 'https://youtu.be/wQGgIgm8g9A', 'es-ES': 'https://youtu.be/mqjrAdaZZGA', 'it-IT': 'https://youtu.be/13SaOn6U9BA' },
  'doc-dossie': { 'pt-BR': 'https://youtu.be/5tOub7xpcu8', 'en-US': 'https://youtu.be/JMi37ZojT-U', 'es-ES': 'https://youtu.be/2WyM1PPo6aY', 'it-IT': 'https://youtu.be/IYUbXSZvJ-0', 'en-GB': 'https://youtu.be/dhvRWTeyO38' },
  'doc-regras': { 'pt-BR': 'https://youtu.be/lsyNjKXUCJE', 'en-US': 'https://youtu.be/1BaLhp1QsoA', 'en-GB': 'https://youtu.be/eTS9sfrOKLg', 'es-ES': 'https://youtu.be/FoXC3vS6iP4', 'it-IT': 'https://youtu.be/Q6SusIF3mps' },
  'doc-itcmd': { 'pt-BR': 'https://youtu.be/d9JJJqQEQN0', 'en-US': 'https://youtu.be/fziFSem4mzw', 'en-GB': 'https://youtu.be/d1aDbsS984g', 'es-ES': 'https://youtu.be/8bZNNj_a3Ug', 'it-IT': 'https://youtu.be/6NNKPRqjdlE' }
};

/** URL do vídeo do documento no idioma atual (en-GB → en-US → pt-BR), ou null. */
export function videoDoc(slug) {
  const l = idiomaAtual(), m = VIDEOS_DOC[slug] || {};
  return m[l] || (l === 'en-GB' && m['en-US']) || m['pt-BR'] || null;
}

/** Abre a janela do vídeo (mesmo comportamento de _cfAbrir do app ativo). */
export function abrirVideo(url) {
  if (!url) return;
  const id = (/youtu\.be\/([\w-]{11})/.exec(url) || /[?&]v=([\w-]{11})/.exec(url) || [])[1];
  const ini = (/[?&]t=(\d+)/.exec(url) || [])[1] || 0;
  const fundo = document.createElement('div');
  fundo.className = 'video-modal';
  fundo.setAttribute('role', 'dialog');
  fundo.setAttribute('aria-modal', 'true');
  fundo.setAttribute('aria-label', t('doc.assistir_video'));
  const fechar = () => { fundo.remove(); document.removeEventListener('keydown', esc); };
  const esc = e => { if (e.key === 'Escape') fechar(); };
  fundo.addEventListener('click', e => { if (e.target === fundo) fechar(); });
  document.addEventListener('keydown', esc);
  const caixa = document.createElement('div');
  caixa.className = 'video-caixa';
  if (id) {
    const area = document.createElement('div');
    area.className = 'video-area';
    const f = document.createElement('iframe');
    f.src = 'https://www.youtube-nocookie.com/embed/' + id + '?start=' + ini + '&autoplay=1&mute=0&rel=0&playsinline=1';
    f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    f.allowFullscreen = true;
    f.referrerPolicy = 'strict-origin-when-cross-origin';
    area.appendChild(f);
    caixa.appendChild(area);
  }
  const botoes = document.createElement('div');
  botoes.className = 'video-botoes';
  const link = document.createElement('a');
  link.href = url; link.target = '_blank'; link.rel = 'noopener';
  link.textContent = t('cf.abrir_youtube');
  const bt = document.createElement('m3e-button');
  bt.setAttribute('variant', 'filled');
  bt.textContent = t('cf.fechar');
  bt.addEventListener('click', fechar);
  botoes.append(link, bt);
  caixa.appendChild(botoes);
  fundo.appendChild(caixa);
  (document.querySelector('m3e-theme') || document.body).appendChild(fundo);
  bt.focus();
}

// ── Botão "Como fazer" (LA_CF_TELAS + LA_VIDEO_GERAL do app ativo) ──────────────────────────────
// Nas telas listadas, um botão redondo ▶ com o texto em arco abre o vídeo de visão geral do idioma.
// Liga/desliga no Perfil (mesma chave do ativo: la_cf_off = '1' desliga).
export const VIDEO_GERAL = { 'pt-BR': 'https://youtu.be/QS54CkiH-yU', 'es-ES': 'https://youtu.be/rzgc2GbRRIs', 'en-GB': 'https://youtu.be/8v3wnvK-rAM', 'en-US': 'https://youtu.be/a9dAAj9EnFI', 'it-IT': 'https://youtu.be/bR1uHlbenoQ' };

// Rotas do app novo que correspondem às telas de LA_CF_TELAS (participante). Telas do organizador entram aqui
// quando forem portadas (painel, criar/editar bolão, participantes, jogos, bilhete, palpites, prêmio→saldo, transferir…).
export const TELAS_COMO_FAZER = new Set(['boloes', 'bolao', 'premiados', 'avisos', 'relatorios', 'historico', 'perfil', 'organizador']);

const ouvintesCf = new Set();
export function comoFazerLigado() { try { return localStorage.getItem('la_cf_off') !== '1'; } catch (e) { return true; } }
export function alternarComoFazer() {
  try { localStorage.setItem('la_cf_off', comoFazerLigado() ? '1' : '0'); } catch (e) {}
  ouvintesCf.forEach(f => f());
}
export function aoMudarComoFazer(f) { ouvintesCf.add(f); return () => ouvintesCf.delete(f); }
export function temVideoGeral() { const l = idiomaAtual(); return !!(VIDEO_GERAL[l] || (l === 'en-GB' && VIDEO_GERAL['en-US'])); }
/** URL do vídeo "Como fazer" para a seção da rota, ou null (tela sem vídeo, desligado ou idioma sem vídeo). */
export function videoComoFazer(secao) {
  if (!TELAS_COMO_FAZER.has(secao) || !comoFazerLigado()) return null;
  const l = idiomaAtual(); return VIDEO_GERAL[l] || (l === 'en-GB' && VIDEO_GERAL['en-US']) || null;
}
