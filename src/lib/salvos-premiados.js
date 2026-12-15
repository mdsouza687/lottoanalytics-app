import { t } from './i18n.js';
import { sb } from './supabase.js';
import { regras } from './jogos.js';
import { calcPremioJogo, resultadoParaPremio } from './premio-jogo.js';
import { alertar } from './avisos.js';

// conferirJogosSalvos + exibirAlertaPremiacao do Desktop: ao abrir o app, confere os Jogos Salvos com o último resultado
// de cada loteria (SÓ os feitos para esse concurso: concurso salvo igual ao do resultado) e, se algum ganhou, mostra
// "Parabéns! Jogos Premiados". Avisa uma vez por loteria e concurso (la_premios_avisados).
// Jogo salvo SEM concurso (ex.: "Manual multi-loteria" guardado semanas antes) é só uma ideia guardada: não foi apostado para
// nenhum sorteio, então nunca é conferido aqui (corrigido em 15/12/2026: gerava "jogo premiado" sem nenhum bilhete premiado).
let feito = false;
export async function avisarSalvosPremiados() {
  if (feito) return; feito = true;
  try {
    const { data: jogos } = await sb.from('jogos').select('loteria,numeros,trevos,extras,concurso_ref').eq('destino', 'salvo').is('deleted_at', null);
    if (!jogos || !jogos.length) return;
    const L = await regras(), porLot = {};
    jogos.forEach(j => { (porLot[j.loteria] = porLot[j.loteria] || []).push(j); });
    let avisados = {}; try { avisados = JSON.parse(localStorage.getItem('la_premios_avisados') || '{}'); } catch (e) {}
    const premios = [];
    await Promise.all(Object.keys(porLot).map(async l => {
      const { data } = await sb.from('resultados').select('dados').eq('loteria', l).maybeSingle();
      const res = data && resultadoParaPremio(L, l, data.dados); if (!res || !res.dezenas || !res.dezenas.length) return;
      const conc = String(res.concurso); if (avisados[l] === conc) return;
      let melhor = 0, valor = 0, qtd = 0;
      porLot[l].filter(j => j.concurso_ref != null && String(j.concurso_ref) === conc).forEach(j => {
        const p = calcPremioJogo(l, j, res, L.LA_TIMEMANIA_TIMES); if (!p) return;
        if (p.acertos > melhor) melhor = p.acertos;
        if (p.valor > 0) { qtd++; valor += p.valor; }
      });
      if (valor > 0) { premios.push({ l, conc, melhor, valor, qtd }); avisados[l] = conc; }
    }));
    if (!premios.length) return;
    try { localStorage.setItem('la_premios_avisados', JSON.stringify(avisados)); } catch (e) {}
    const moeda = (l, v) => L.LOTERIA_AMERICANA[l] ? 'US$ ' + Number(v).toLocaleString('en-US', { minimumFractionDigits: 2 }) : L._fmtBRL(v);
    const linhas = premios.map(p => L.loterianome(p.l) + ' · ' + t('v7.fx.concurso_n', { n: p.conc }) + '\n' +
      t('v7.fx.voce_fez') + ' ' + t(p.melhor === 1 ? 'v7.fx.n_acerto_sing' : 'v7.fx.n_acertos_pl', { n: p.melhor }) + ' — ' + moeda(p.l, p.valor) +
      ' (' + t('v7.fx.n_jogos_premiados', { n: p.qtd, s: p.qtd === 1 ? '' : 's' }) + ')');
    const topo = premios.length > 1 ? t('v7.fx.jogos_premiados_em_n_loterias', { n: premios.length }) : t('v7.fx.jogo_premiado_singular');
    await alertar(topo + '\n' + t('v7.fx.jogos_conferidos_auto') + '\n\n' + linhas.join('\n\n'), t('v7.fx.parabens_jogos_premiados').replace(/^\W+\s*/, ''));
  } catch (e) { console.warn('[jogos salvos premiados]', e && e.message); }
}
