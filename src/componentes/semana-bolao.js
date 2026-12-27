import { html } from 'lit';
import { t, moeda } from '../lib/i18n.js';
import { dataTela, periodoTela } from '../lib/datas.js';
import { semanasFixas, indiceSemana, dataContabil } from '../lib/semanas.js';

// "Prêmios da Semana" e "Gastos Diários (Semanal)" da aba Financeiro, com as regras do app ativo
// (_secaoPremiosDaSemanaHtml / _secaoGastosDiariosHtml). Só para bolões semanais/mensais com rodadas.
export function premiosDaSemana(rodadas, jogos, modalidade, ini, fim) {
  if ((modalidade !== 'semanal' && modalidade !== 'mensal') || !rodadas || !rodadas.length) return '';
  const soma = (b, r) => (jogos || []).forEach(j => { if (j.loteria === r.loteria && j.concurso === r.concurso) b.premio += Number(j.valor || 0); });
  let linhas;
  if (modalidade === 'mensal' && ini) {
    const sems = semanasFixas(ini, 4);
    const por = sems.map(s => ({ label: periodoTela(s.inicio, s.fim), custo: 0, premio: 0 }));
    const fora = { label: t('boloes.sem_data_definida'), custo: 0, premio: 0 };
    let temFora = false;
    rodadas.forEach(r => {
      const i = r.vinculadoEm ? indiceSemana(sems, r.vinculadoEm) : -1;
      const b = i >= 0 ? por[i] : (temFora = true, fora);
      b.custo += Number(r.custo || 0); soma(b, r);
    });
    linhas = temFora ? por.concat([fora]) : por;
  } else {
    const tot = { label: ini && fim ? periodoTela(ini, fim) : t('boloes.sem_data_definida'), custo: 0, premio: 0 };
    rodadas.forEach(r => { tot.custo += Number(r.custo || 0); soma(tot, r); });
    linhas = [tot];
  }
  return html`
    <section class="painel"><h2><m3e-icon name="trophy"></m3e-icon>${t('boloes.premios_da_semana')}</h2>
      ${linhas.map(s => html`<div class="semana-linha"><b>${s.label}</b>
        <span><span class="tag ok num"><m3e-icon name="trophy"></m3e-icon>${moeda(s.premio)}</span> <span class="tag neutra num">${moeda(s.custo)}</span></span></div>`)}
    </section>`;
}

export function gastosDiarios(rodadas, modalidade, ini) {
  if (modalidade !== 'mensal' || !ini || !rodadas || !rodadas.length) return '';
  const sems = semanasFixas(ini, 4);
  const por = {}, ordem = [];
  rodadas.forEach(r => {
    if (!r.vinculadoEm) return;
    const i = indiceSemana(sems, r.vinculadoEm); if (i < 0) return;
    const dia = dataContabil(r.vinculadoEm, sems[0] && sems[0].inicio, sems[sems.length - 1] && sems[sems.length - 1].fim).toLocaleDateString('pt-BR');
    if (!por[dia]) { por[dia] = { total: 0, semana: i }; ordem.push(dia); }
    por[dia].total += Number(r.custo || 0);
  });
  const chave = d => { const p = d.split('/'); return p.length === 3 ? p[2] + p[1] + p[0] : d; };
  ordem.sort((a, b) => chave(b).localeCompare(chave(a)));
  return html`
    <details class="painel"><summary class="resumo-det"><m3e-icon name="calendar_month"></m3e-icon>${t('boloes.gastos_diarios_semanal')}${ordem.length ? ` (${ordem.length})` : ''}</summary>
      ${ordem.length ? ordem.map(d => html`<div class="semana-linha"><span><span class="tag neutra">${por[d].semana + 1}ª</span> ${dataTela(d)}</span><b class="num ok">${moeda(por[d].total)}</b></div>`)
        : html`<p class="meta">${t('boloes.nenhum_gasto')}</p>`}
    </details>`;
}
