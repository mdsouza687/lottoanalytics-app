// "Loterias" na Página Inicial (aprovado em 27/12/2026): o ícone de cada loteria com um "?" que abre a explicação dela
// (como jogar, preços e prêmios). A explicação fica em guia-loteria.js e só é carregada no primeiro toque.
import { html } from 'lit';
import { t } from '../lib/i18n.js';
import { nomeLoteria } from '../lib/loterias.js';
import { aviso } from '../lib/avisos.js';
import '../styles/guia.css';

const ORDEM = ['megasena', 'lotofacil', 'quina', 'lotomania', 'duplasena', 'diasorte', 'supersete', 'timemania', 'maismilionaria', 'powerball', 'megamillions'];
// cores das marcas, tiradas das faixas oficiais em public/loterias: fundo, canto, folhas cheias e folhas claras do trevo
const COR = {
  megasena: ['#008C3A', '#00973F', '#fff', '#8EC899'], lotofacil: ['#A8348B', '#A8348B', '#fff', '#E3B9DA'], quina: ['#2E247A', '#312783', '#fff', '#9184BA'],
  lotomania: ['#E18700', '#F39200', '#fff', '#FCCD8F'], duplasena: ['#9A2131', '#A52235', '#fff', '#CE928B'], diasorte: ['#AD9318', '#D9B71D', '#fff', '#D8C88B'],
  supersete: ['#B0CA09', '#C8D300', '#fff', '#E6EA9B'], timemania: ['#FFF59B', '#FFED00', '#02973E', '#8CC89B'], maismilionaria: ['#206F8B', '#206F8B', '#fff', '#7A82CC'],
};
const TREVO = ['M48 48V18A15 15 0 0 0 18 18A15 15 0 0 0 18 48Z', 'M52 48V18A15 15 0 0 1 82 18A15 15 0 0 1 82 48Z', 'M48 52V82A15 15 0 0 1 18 82A15 15 0 0 1 18 52Z', 'M52 52V82A15 15 0 0 0 82 82A15 15 0 0 0 82 52Z'];

/** Ícone quadrado da loteria: o trevo nas cores da marca; nas americanas, a marca oficial (recorte da faixa). */
export function iconeLoteria(l) {
  const c = COR[l];
  if (!c) return html`<span class="lot-ic marca ${l}"><img src="./loterias/${l}-icone.webp" alt="" decoding="async"></span>`;
  const mais = l === 'maismilionaria'; // a marca tem um "+" ao lado do trevo
  return html`<span class="lot-ic" style="background:linear-gradient(135deg, ${c[0]} 80%, ${c[1]} 80%)"><svg viewBox="0 0 100 100" aria-hidden="true">
    <g transform=${mais ? 'translate(7 31) scale(.62)' : 'translate(15 15) scale(.7)'}><path fill=${c[2]} d=${TREVO[0]}></path><path fill=${c[3]} d=${TREVO[1]}></path><path fill=${c[3]} d=${TREVO[2]}></path><path fill=${c[2]} d=${TREVO[3]}></path></g>
    <path fill="#fff" d=${mais ? 'M59 9h7v8h8v7h-8v8h-7v-8h-8v-7h8z' : ''}></path></svg></span>`;
}

const abrir = l => import('./guia-loteria.js').then(m => m.abrirGuia(l)).catch(() => aviso(t('v7.erro_carregar')));

/** Cartão da Página Inicial. */
export const cartaoLoterias = () => html`<section class="la-cartao ini-lots">
  <div class="la-secao-cab"><h2>${t('v7.land.nav_loterias')}</h2><span class="ini-lots-dica">${t('v7.guia.dica')}</span></div>
  <div class="lots">${ORDEM.map(l => html`<button type="button" class="lot" aria-haspopup="dialog" aria-label=${t('v7.guia.abrir', { nome: nomeLoteria(l) })} @click=${() => abrir(l)}>
    <span class="lot-fig">${iconeLoteria(l)}<i class="lot-q" aria-hidden="true">?</i></span><span class="lot-nome">${nomeLoteria(l)}</span></button>`)}</div>
</section>`;
