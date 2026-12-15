// Sorteios especiais, iguais ao Desktop 6.2.1 (CONCURSOS_ESPECIAIS / _DATA / _PREMIO e _sorteioParaLoteria).
// ATUALIZAR junto com o Desktop sempre que a Caixa divulgar o número, a data ou o prêmio de uma nova edição:
// sem o número da edição futura aqui, o bolão especial cai no próximo concurso comum da loteria.
export const SORTEIOS_ESPECIAIS = [
  { valor: 'megavirada', loteria: 'megasena' },
  { valor: 'lotofacilindep', loteria: 'lotofacil' },
  { valor: 'quinasaojoao', loteria: 'quina' },
  { valor: 'duplapascoa', loteria: 'duplasena' }
];
export const LOTERIA_DO_SORTEIO = Object.fromEntries(SORTEIOS_ESPECIAIS.map(s => [s.valor, s.loteria]));

// Números dos concursos especiais (Mega da Virada 31/12; Quina de São João ~24/06; Lotofácil da Independência ~07/09;
// Dupla Sena de Páscoa).
export const CONCURSOS_ESPECIAIS = {
  // 3100 = Mega da Virada 2026, sorteio em 01/01/2027 (comunicado oficial da Caixa, conferido em 09/12/2026).
  megasena: new Set([1560, 1665, 1775, 1890, 2000, 2110, 2220, 2330, 2440, 2550, 2670, 2810, 2955, 3100]),
  quina: new Set([2627, 2925, 3221, 3517, 3814, 4114, 4412, 4706, 5002, 5299, 5590, 5881, 6172, 6462, 6760, 7051]),
  lotofacil: new Set([801, 952, 1102, 1255, 1408, 1557, 1708, 1861, 2030, 2320, 2610, 2900, 3190, 3480, 3780]),
  duplasena: new Set([1630, 1771, 1925, 2070, 2212, 2355, 2499, 2643, 2797])
};
// Data confirmada do sorteio (só das edições futuras cadastradas).
export const CONCURSOS_ESPECIAIS_DATA = { lotofacil: { 3780: '15/09/2026' }, megasena: { 3100: '01/01/2027' } };
// Início das VENDAS de cada edição especial (anúncio da Caixa; o sistema da Caixa que o app consulta não informa).
// O cartão do especial aparece a partir desta data; sem data cadastrada, aparece desde que a edição está cadastrada acima.
// Decisão de 15/12/2026: data cadastrada por edição, junto com o número e a data do sorteio.
export const CONCURSOS_ESPECIAIS_INICIO_VENDAS = { megasena: { 3100: '03/11/2026' } };
// Dupla Sena de Páscoa 2027: a Caixa ainda não divulga a edição no portal (15/12/2026: próximo concurso aparece como comum).
// Cadastrar número, data, prêmio e início das vendas no PRIMEIRO dia em que aparecer no site da Caixa.
// Prêmio oficial divulgado da edição especial.
// Mega da Virada 2026: R$ 1 bilhão estimado pela Caixa (apostas até 31/12/2026 às 22h).
export const CONCURSOS_ESPECIAIS_PREMIO = { lotofacil: { 3780: 300000000 }, megasena: { 3100: 1000000000 } };

/** Próxima edição especial conhecida depois do último concurso realizado (cópia de _proximoEspecialConhecido). */
export function proximoEspecialConhecido(loteria, ultimoConcurso) {
  const set = CONCURSOS_ESPECIAIS[loteria]; if (!set) return null;
  const futuros = [...set].filter(n => n > (ultimoConcurso || 0)).sort((a, b) => a - b);
  return futuros.length ? futuros[0] : null;
}
