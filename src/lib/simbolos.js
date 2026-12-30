// Os dois símbolos que a Caixa usa no Loterias Online para identificar cada jogo (pedido de 30/12/2026): Surpresinha (a Caixa escolheu
// as dezenas) e Teimosinha (a mesma aposta em mais de um concurso). São os desenhos "celebration" e "currency_exchange" da família de
// ícones do aplicativo (Material Symbols Outlined, peso 500), em SVG para os dois terem o mesmo traço no tamanho pequeno.
import { html } from 'lit';
import { t } from './i18n.js';

const desenho = d => html`<svg class="simb" viewBox="0 0 960 960" aria-hidden="true"><path d=${d}></path></svg>`;
const SURPRESINHA = desenho('M87 874L292 295L667 669ZM223 738L515 634L327 446ZM581 490L544 452L760 235Q789 206 831 206Q873 206 903 235L938 269L900 308L866 273Q852 259 832 259Q811 259 797 273ZM437 346L399 309L432 276Q446 262 446 243Q446 223 432 209L398 174L435 136L469 170Q498 201 498 242Q498 283 469 314ZM510 418L471 380L587 264Q601 250 601 230Q601 210 587 196L519 129L557 92L625 160Q655 190 655 232Q655 273 625 303ZM652 561L614 524L698 440Q728 412 770 411Q812 411 841 440L909 508L871 546L803 478Q789 464 769 464Q749 464 735 478ZM223 738L223 738L223 738Z');
export const TEIMOSINHA = desenho('M480 919Q367 919 272 868Q178 816 119 730L119 847L40 847L40 596L291 596L291 676L178 676Q226 750 305 795Q384 840 480 840Q554 840 619 812Q685 784 733 736Q782 687 811 622Q840 557 840 482L919 482Q919 574 884 653Q849 733 789 792Q730 851 650 885Q570 919 480 919ZM445 744L445 697Q425 693 387 670Q348 647 331 583L397 555Q399 562 416 599Q434 635 486 635Q512 635 536 621Q559 607 559 576Q559 550 539 534Q520 518 478 503Q444 491 395 466Q347 441 347 375Q347 372 359 326Q372 279 446 263L446 216L516 216L516 262Q569 271 591 302Q612 333 616 348L554 375Q551 364 534 344Q518 324 482 324Q464 324 440 335Q417 345 417 373Q417 399 441 413Q465 427 516 444Q583 467 606 501Q629 535 629 576Q629 614 614 637Q599 660 579 674Q560 688 541 693Q523 697 515 698L515 744ZM41 478Q41 387 75 308Q110 228 169 169Q229 110 309 75Q389 41 480 41Q593 41 688 92Q782 144 841 230L841 113L920 113L920 364L669 364L669 284L782 284Q734 209 654 165Q574 120 480 120Q406 120 340 148Q275 176 226 224Q178 273 149 338Q120 403 120 478Z');

const ehSurpresinha = j => !!(j && j.extras && j.extras.surpresinha);
const ehTeimosinha = j => !!(j && j.extras && (j.extras.teimosinhaConcursos || []).length > 1);

/** Os símbolos de um jogo, com o nome para leitores de tela e para quem passa o mouse; vazio quando ele não tem nenhum. */
export function simbolosJogo(j) {
  const s = [ehSurpresinha(j) && [SURPRESINHA, t('ij.surpresinha')], ehTeimosinha(j) && [TEIMOSINHA, t('jogo.teimosinha')]].filter(Boolean);
  return s.length ? html`<span class="jogo-simb">${s.map(([icone, nome]) => html`<span role="img" aria-label=${nome} title=${nome}>${icone}</span>`)}</span>` : '';
}

/** Legenda dos símbolos: só os que aparecem nos jogos à mostra. */
export const legendaSimbolos = jogos => html`${jogos.some(ehSurpresinha) ? html`<span class="leg-simb">${SURPRESINHA}${t('ij.surpresinha')}</span>` : ''}
  ${jogos.some(ehTeimosinha) ? html`<span class="leg-simb">${TEIMOSINHA}${t('jogo.teimosinha')}</span>` : ''}`;
