import { html } from 'lit';
import { t } from '../lib/i18n.js';

// Dinheiro do bolão, igual em todas as telas: o saldo em destaque e, embaixo, a conta que leva a ele
// (arrecadado − custo). A barra mostra quanto do arrecadado já virou aposta.
export function resumoDinheiro({ arrec, custo, saldo, fmt, titulo = '', extra = '' }) {
  const falta = saldo < 0, gasto = arrec > 0 ? Math.min(100, custo / arrec * 100) : custo > 0 ? 100 : 0;
  return html`<section class="la-cartao rd ${falta ? 'falta' : ''}">
    ${titulo ? html`<h2>${titulo}</h2>` : ''}
    <div class="rd-saldo"><small>${t(falta ? 'geral.deficit' : 'boloes.saldo_disponivel_maiusc')}</small><b class="rd-valor num">${fmt(Math.abs(saldo))}</b></div>
    <div class="rd-barra" aria-hidden="true"><i style=${'width:' + gasto + '%'}></i></div>
    <dl class="rd-conta num">
      <div><dt><i class="rd-cor total"></i>${t('boloes.arrecadacao_total_maiusc')}</dt><dd>${fmt(arrec)}</dd></div>
      <div><dt><i class="rd-cor custo"></i>${t('boloes.custo_apostas_maiusc')}</dt><dd>− ${fmt(custo)}</dd></div>
      ${extra}
    </dl>
  </section>`;
}
