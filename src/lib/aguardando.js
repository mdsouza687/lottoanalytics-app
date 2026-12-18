// "Aguardando resultado" no cartão do último resultado (Página Inicial): vale só durante a janela do sorteio, enquanto o
// resultado do dia ainda não chegou. Assim que o resultado rápido entra na tabela `resultados`, a data dele passa a ser a de
// hoje e o cartão volta ao normal sozinho.
//
// Quando é "dia de sorteio" (hoje):
//  · Caixa: a data OFICIAL do próximo concurso (resultados.dataProximoConcurso) é hoje — assim feriados, eleições e
//    concursos especiais não precisam de regra própria; sem essa data, vale o calendário da loteria (dias da semana, sem feriado);
//  · EUA: o dia da semana do sorteio, no relógio de Nova York.
// Janela: Caixa a partir das 21h de Brasília (domingo, das 11h), EUA a partir das 23h de Nova York, por 2h30 (Caixa) ou 3h
// (EUA). Passou da janela sem resultado: volta a mostrar o último resultado (a data dele aparece no cartão), em vez de ficar
// "aguardando" para sempre num sorteio adiado.
const SEMANA = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
const JANELA_BR_MIN = 150, JANELA_EUA_MIN = 180;

// Relógio de parede de um fuso: { y, m, d, h, mi, wd } (wd 0 = domingo) e os minutos corridos como se fosse UTC (para somar/subtrair).
function parede(agora, fuso) {
  const f = new Intl.DateTimeFormat('en-US', { timeZone: fuso, hourCycle: 'h23', weekday: 'short', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
  const p = {}; f.formatToParts(agora).forEach(x => { p[x.type] = x.value; });
  const o = { y: +p.year, m: +p.month, d: +p.day, h: +p.hour % 24, mi: +p.minute, wd: SEMANA[p.weekday] };
  o.ms = Date.UTC(o.y, o.m - 1, o.d, o.h, o.mi);
  return o;
}
const iso = (y, m, d) => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

/**
 * @param {{ americana:boolean, dias:number[], proxData:?Date, ultISO:?string, feriado:?function }} c
 *   americana · dias (0=domingo…6) da loteria · proxData = data oficial do próximo concurso (Date local) · ultISO = data (aaaa-mm-dd)
 *   do último resultado já gravado · feriado(Date) = é feriado nacional (só vale sem proxData)
 * @param {Date} [agora]
 * @returns {{ aguardando:boolean, dataSorteio:?string }}
 */
export function aguardandoResultado(c, agora = new Date()) {
  const nao = { aguardando: false, dataSorteio: null };
  if (c.americana) {
    const ny = parede(agora, 'America/New_York');
    // o sorteio das 23h de Nova York pode ser "ontem" depois da meia-noite: olha hoje e ontem
    for (const volta of [0, 1]) {
      const dt = new Date(Date.UTC(ny.y, ny.m - 1, ny.d - volta));
      const wd = dt.getUTCDay(), dia = iso(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
      if (!c.dias.includes(wd)) continue;
      const decorrido = (ny.ms - Date.UTC(dt.getUTCFullYear(), dt.getUTCMonth(), dt.getUTCDate(), 23, 0)) / 60000;
      if (decorrido >= 0 && decorrido < JANELA_EUA_MIN) return (!c.ultISO || c.ultISO < dia) ? { aguardando: true, dataSorteio: dia } : nao;
    }
    return nao;
  }
  const br = parede(agora, 'America/Sao_Paulo');
  const hoje = iso(br.y, br.m, br.d);
  const haSorteio = c.proxData instanceof Date && !isNaN(c.proxData)
    ? (c.proxData.getFullYear() === br.y && c.proxData.getMonth() + 1 === br.m && c.proxData.getDate() === br.d)
    : (c.dias.includes(br.wd) && !(c.feriado && c.feriado(new Date(br.y, br.m - 1, br.d))));
  if (!haSorteio) return nao;
  const inicio = br.wd === 0 ? 11 * 60 : 21 * 60, minutos = br.h * 60 + br.mi;
  if (minutos < inicio || minutos >= inicio + JANELA_BR_MIN) return nao;
  return (!c.ultISO || c.ultISO < hoje) ? { aguardando: true, dataSorteio: hoje } : nao;
}
