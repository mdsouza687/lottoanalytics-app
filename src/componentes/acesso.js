import { html } from 'lit';
import { t } from '../lib/i18n.js';
import { EMAIL_SUPORTE } from '../lib/site.js';
import '../componentes/seletor-idioma.js';
import '../styles/acesso.css';

// Peças comuns das telas de acesso do Figma (Criar conta, Esqueci a senha, Nova senha, Desbloqueio):
// topo com a marca, o idioma e (opcional) o link Entrar; rodapé "Precisa de ajuda?" com o e-mail do suporte.
export const MARCA = (aoClicar) => html`<a class="ac-marca" href="#" aria-label="LottoAnalytics" @click=${e => { e.preventDefault(); aoClicar && aoClicar(); }}>
  <img src="./icons/icon-192.png" alt="" width="40" height="40"><span class="ac-marca-txt"><b>LOTTO</b><b>ANALYTICS</b></span></a>`;

export const topoAcesso = ({ aoMarca, aoEntrar } = {}) => html`<header class="ac-topo">
  ${MARCA(aoMarca)}
  <div class="ac-topo-dir"><la-seletor-idioma></la-seletor-idioma>
    ${aoEntrar ? html`<button type="button" class="la-link" @click=${aoEntrar}>${t('auth.entrar')}</button>` : ''}</div>
</header>`;

export const rodapeAcesso = () => html`<footer class="ac-rodape">${t('v7.ac.precisa_ajuda')} <a href="mailto:${EMAIL_SUPORTE}">${EMAIL_SUPORTE}</a></footer>`;

/** Cartão centralizado das telas curtas (senha e biometria): selo de ícone, título, texto e o conteúdo. */
export const cartaoAcesso = (icone, titulo, sub, corpo) => html`<main class="ac-corpo">
  <section class="la-cartao ac-cartao pequeno">
    <span class="ac-selo"><m3e-icon name=${icone} aria-hidden="true"></m3e-icon></span>
    <h1>${titulo}</h1>${sub ? html`<p class="ac-sub">${sub}</p>` : ''}
    ${corpo}
  </section>
</main>`;
