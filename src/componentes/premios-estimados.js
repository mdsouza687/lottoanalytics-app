import { LitElement, html } from 'lit';
import { t } from '../lib/i18n.js';
import { ir } from '../lib/rotas.js';
import { puro } from '../lib/texto.js';
import { regras, estiloLot } from '../lib/jogos.js';

// Prêmios estimados (_secaoPremiosEstimadosHtml / _premioAtualHtml do app ativo, embaixo de Meus Bolões): um cartão por
// loteria com o prêmio estimado (Cash nas americanas); tocar abre o resultado do último concurso (#/resultado/<loteria>).
const sem = s => puro(String(s || '').replace(/<[^>]+>/g, '')).trim();

class LaPremiosEstimados extends LitElement {
  static properties = { _itens: { state: true } };
  createRenderRoot() { return this; }
  async connectedCallback() {
    super.connectedCallback();
    const L = await regras();
    const itens = await Promise.all(L.LOTERIAS_HOME.map(l => L._buscarPremioAtual(l).then(p => ({ l, p }), () => ({ l, p: null }))));
    this._itens = itens.map(x => ({ ...x, nome: L.loterianome(x.l) }));
  }
  render() {
    if (!this._itens) return '';
    return html`<section class="premios-est">
      <h2>${sem(t('geral.premio_estimado'))}</h2>
      <div class="pe-grade">${this._itens.map(({ l, p, nome }) => html`
        <button type="button" class="pe-card" style=${estiloLot(l)} title=${sem(t('geral.ver_resultado_ultimo'))} @click=${() => ir('/resultado/' + l)}>
          <span class="pe-nome"><span class="p-ponto"></span>${nome}</span>
          <b class="num">${(p && p.estimativa) || '—'}</b>
          ${p && p.cash ? html`<small class="meta">Cash ${p.cash}</small>` : ''}
        </button>`)}</div>
    </section>`;
  }
}
customElements.define('la-premios-estimados', LaPremiosEstimados);
