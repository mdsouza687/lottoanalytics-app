// Guia das loterias: a explicação de cada loteria na Página Inicial (aprovado em 27/12/2026).
// Fontes, conferidas em 27/12/2026: loterias.caixa.gov.br (páginas de cada loteria, "Receba seu prêmio" e "Regras dos
// Sorteios"), powerball.com e lottery.nd.gov (Mega Millions, regra de abril/2025). Mudou regra ou preço: ajustar aqui.
// Os números ficam em DADOS, iguais para todos os idiomas; as frases, em TEXTOS. O inglês britânico sai do americano.
import { idiomaAtual, moeda } from './i18n.js';
import { paraBritanico } from './britanico.js';

const comb = (n, k) => { let r = 1; for (let i = 1; i <= k; i++) r = r * (n - k + i) / i; return Math.round(r); };

// dias: tqd = terça, quinta e domingo · seg = segunda a sexta e domingo · sqs = segunda, quarta e sexta · qs = quarta e sexta
// tam: de quantos números parte a aposta, preço por quantidade e chance (1 em…) do prêmio principal em cada quantidade
// faixas: [acerto, chance de 1 em…, prêmio]; o acerto usa n = números, t = trevos (3 = 1 ou nenhum), c = colunas, b = bola extra
export const DADOS = {
  megasena: { dias: 'tqd', teim: [2, 3, 4, 6, 8, 9, 12], minima: 6, ex: { n: ['04', '15', '23', '38', '42', '57'] },
    tam: { de: 6, preco: n => comb(n, 6) * 6, chance: [50063860, 7151980, 1787995, 595998, 238399, 108363, 54182, 29175, 16671, 10003, 6252, 4045, 2697, 1845, 1292] },
    faixas: [[{ n: 6 }, 50063860, '40%'], [{ n: 5 }, 154518, '10%'], [{ n: 4 }, 2332, '10%']] },
  lotofacil: { dias: 'seg', teim: [2, 3, 4, 6, 8, 9, 12, 18, 24], minima: 3.5, ex: { n: ['01', '02', '04', '05', '07', '09', '10', '12', '13', '15', '17', '18', '20', '23', '25'] },
    tam: { de: 15, preco: n => comb(n, 15) * 3.5, chance: [3268760, 204298, 24035, 4006, 843, 211] },
    faixas: [[{ n: 15 }, 3268760, '62%'], [{ n: 14 }, 21792, '13%'], [{ n: 13 }, 692, 35], [{ n: 12 }, 60, 14], [{ n: 11 }, 11, 7]] },
  quina: { dias: 'seg', teim: [3, 6, 12, 18, 24], minima: 3, ex: { n: ['08', '19', '33', '54', '71'] },
    tam: { de: 5, preco: n => comb(n, 5) * 3, chance: [24040016, 4006669, 1144763, 429286, 190794, 95396, 52035, 30354, 18679, 12008, 8005] },
    faixas: [[{ n: 5 }, 24040016, '35%'], [{ n: 4 }, 64106, '15%'], [{ n: 3 }, 866, '10%'], [{ n: 2 }, 36, '10%']] },
  lotomania: { dias: 'sqs', teim: [2, 3, 4, 6, 8, 9, 12], minima: 3, unica: 3, ex: { n: ['01', '03', '07', '12', '18', '21', '26', '34', '39', '45'] },
    faixas: [[{ n: 20 }, 11372635, '45%'], [{ n: 19 }, 352551, '16%'], [{ n: 18 }, 24235, '10%'], [{ n: 17 }, 2776, '7%'], [{ n: 16 }, 472, '7%'], [{ n: 15 }, 112, '7%'], [{ n: 0 }, 11372635, '8%']] },
  duplasena: { dias: 'sqs', teim: [2, 3, 4, 6, 8, 9, 12], minima: 3, ex: { n: ['03', '14', '22', '31', '40', '49'] },
    tam: { de: 6, preco: n => comb(n, 6) * 3, chance: [15890700, 2270100, 567525, 189175, 75670, 34395, 17197, 9260, 5291, 3174] },
    faixas: [[{ n: 6 }, 15890700, '30%', '11%'], [{ n: 5 }, 60192, '10%', '9%'], [{ n: 4 }, 1120, '8%', '8%'], [{ n: 3 }, 60, '4%', '4%']] },
  diasorte: { dias: 'seg', teim: [3, 6, 9, 12, 18, 24], minima: 2.5, ex: { n: ['02', '07', '11', '16', '20', '25', '30'] },
    tam: { de: 7, preco: n => comb(n, 7) * 2.5, chance: [2629575, 328696, 73043, 21913, 7968, 3320, 1532, 766, 408] },
    faixas: [[{ n: 7 }, 2629575, '70%'], [{ n: 6 }, 15652, '30%'], [{ n: 5 }, 453, 25], [{ n: 4 }, 37, 5], ['mes', 12, 2.5]] },
  supersete: { dias: 'sqs', teim: [3, 6, 9, 12], minima: 3, ex: { n: ['4', '0', '7', '9', '2', '5', '1'], colunas: true },
    tam: { de: 7, preco: n => [3, 6, 12, 24, 48, 96, 192, 384, 576, 864, 1296, 1944, 2916, 4374, 6561][n - 7], chance: [10000000, 5000000, 2500000, 1250000, 625000, 312500, 156250, 78125, 52083, 34722, 23148, 15432, 10288, 6859, 4572] },
    faixas: [[{ c: 7 }, 10000000, '55%'], [{ c: 6 }, 158730, '15%'], [{ c: 5 }, 5879, '15%'], [{ c: 4 }, 392, '15%'], [{ c: 3 }, 43.5, 6]] },
  timemania: { dias: 'tqd', teim: [3, 6, 9, 12], minima: 3.5, unica: 3.5, ex: { n: ['05', '13', '21', '28', '36', '44', '52', '60', '67', '79'] },
    faixas: [[{ n: 7 }, 26472637, '50%'], [{ n: 6 }, 216103, '20%'], [{ n: 5 }, 5220, '20%'], [{ n: 4 }, 276, 10.5], [{ n: 3 }, 29, 3.5], ['time', 80, 8.5]] },
  maismilionaria: { dias: 'qs', teim: [2, 3, 4, 5], minima: 6, ex: { n: ['06', '14', '25', '33', '41', '48'], trevos: ['2', '5'] },
    grade: { numeros: [6, 7, 8, 9, 10, 11, 12], trevos: [2, 3, 4, 5, 6], preco: (n, t) => comb(n, 6) * comb(t, 2) * 6 },
    faixas: [[{ n: 6, t: 2 }, 238360500, '62%'], [{ n: 6, t: 3 }, 17025750, '10%'], [{ n: 5, t: 2 }, 902881, '8%'], [{ n: 5, t: 3 }, 64491, '8%'], [{ n: 4, t: 2 }, 16798, '6%'], [{ n: 4, t: 3 }, 1200, '6%'],
      [{ n: 3, t: 2 }, 900, 50], [{ n: 3, t: 1 }, 112, 24], [{ n: 2, t: 2 }, 117, 12], [{ n: 2, t: 1 }, 15, 6]] },
  powerball: { us: true, bola: 'Powerball', precos: [2, 3], ex: { n: ['07', '18', '29', '44', '63'], bola: '11' },
    faixas: [[{ n: 5, b: 1 }, 292201338, null], [{ n: 5 }, 11688054, [1e6]], [{ n: 4, b: 1 }, 913129, [50000]], [{ n: 4 }, 36525, [100]], [{ n: 3, b: 1 }, 14494, [100]], [{ n: 3 }, 580, [7]], [{ n: 2, b: 1 }, 701, [7]], [{ n: 1, b: 1 }, 92, [4]], [{ b: 1 }, 38, [4]]] },
  megamillions: { us: true, bola: 'Mega Ball', precos: [5], ex: { n: ['09', '22', '37', '51', '66'], bola: '17' },
    faixas: [[{ n: 5, b: 1 }, 290472336, null], [{ n: 5 }, 12629232, [2e6, 10e6]], [{ n: 4, b: 1 }, 893761, [20000, 100000]], [{ n: 4 }, 38859, [1000, 5000]], [{ n: 3, b: 1 }, 13965, [400, 2000]], [{ n: 3 }, 607, [20, 100]], [{ n: 2, b: 1 }, 665, [20, 100]], [{ n: 1, b: 1 }, 86, [14, 70]], [{ b: 1 }, 35, [10, 50]]] },
};

const TEXTOS = {
  'pt-BR': {
    como: 'Como jogar', precos: 'Preços', premios: 'Prêmios', exemplo: 'Exemplo de aposta', minima: 'Aposta mínima', sorteios: 'Sorteios', sorteiosBr: 'Sorteios', ou: ' ou ',
    dias: { tqd: ['Terça e quinta, às 21h', 'Domingo, às 11h'], seg: ['De segunda a sexta, às 21h', 'Domingo, às 11h'], sqs: ['Segunda, quarta e sexta, às 21h'], qs: ['Quarta e sexta, às 21h'] },
    teim: 'Teimosinha', teimTxt: 'Repete o jogo por {l} concursos seguidos.', surp: 'Surpresinha', surpTxt: 'O sistema escolhe os números para você.',
    numeros: 'Números', preco: 'Preço', chance: 'Chance', umEm: '1 em {n}', maisNumeros: 'Quanto mais números, maior a chance e maior o preço.', chanceDe: 'Chance de {a}.',
    gradeTxt: 'O preço depende de quantos números e trevos você marca.', emReais: 'Preços em reais.', trevos: 'Trevos',
    unicaTxt: 'A aposta tem um preço só. Com a Teimosinha, você paga todos os concursos de uma vez.', seguidos: 'Concursos seguidos', aposta: 'Aposta',
    acertos: 'Acertos e chance', premio: 'Prêmio', principal: 'Principal', notaBr: 'Chance com a aposta mínima. O percentual é a parte do total de prêmios, dividida entre quem acertou.', notaUs: 'Se houver mais de um ganhador, o prêmio principal é dividido entre eles.',
    ninguem: 'Se ninguém acertar', receber: 'Como receber', receberBr: 'Até {v} (valor bruto), em qualquer lotérica ou agência da Caixa. Acima disso, só nas agências, com o bilhete original e documento com CPF. O prazo é de 90 dias depois do sorteio.',
    receberUs: 'No estado onde o bilhete foi comprado. O prazo vai de 90 dias a 1 ano, conforme o estado.', pagoUs: ['Como o prêmio principal é pago', 'Quem ganha o prêmio principal escolhe: 30 parcelas ao longo de 29 anos ou um valor menor, à vista.'], acumulaUs: 'O prêmio principal cresce a cada sorteio, até alguém ganhar.',
    n: q => q === 0 ? 'Nenhum número' : q === 1 ? '1 número' : q + ' números', c: q => q + ' colunas', t: q => ['', '1 trevo', '2 trevos', '1 ou nenhum trevo'][q], e: ' e ', so: b => 'Só a ' + b, time: 'Time do Coração', mes: 'Mês de Sorte',
    ord: q => q + 'ª', milhao: ['milhão', 'milhões'], mil: 'mil', faixaUs: (a, b) => `US$ ${a} a ${b}`,
    megasena: { resumo: 'Escolha de 6 a 20 números, de 1 a 60. São sorteados 6, e ganha quem acerta 4, 5 ou 6.', minima: '{v}, com 6 números', alvo: 'acertar os 6 números',
      acumula: 'O valor passa para o concurso seguinte. Concursos com final 0 ou 5 têm prêmio reforçado por uma reserva dos anteriores.', especial: ['Mega da Virada', 'O sorteio de fim de ano não acumula: se ninguém acertar os 6 números, o prêmio vai para quem acertou 5, e assim por diante.'] },
    lotofacil: { resumo: 'Escolha de 15 a 20 números, de 1 a 25. São sorteados 15, e ganha quem acerta 11, 12, 13, 14 ou 15.', minima: '{v}, com 15 números', alvo: 'acertar os 15 números',
      acumula: 'O valor vai para a faixa de 15 números do concurso seguinte. Concursos com final 0 têm prêmio reforçado.', especial: ['Lotofácil da Independência', 'O sorteio especial de setembro não acumula.'] },
    quina: { resumo: 'Escolha de 5 a 15 números, de 1 a 80. São sorteados 5, e ganha quem acerta 2, 3, 4 ou 5.', minima: '{v}, com 5 números', alvo: 'acertar os 5 números',
      acumula: 'O valor passa para o concurso seguinte. Concursos com final 5 têm prêmio reforçado.', especial: ['Quina de São João', 'O sorteio especial de junho não acumula.'] },
    lotomania: { resumo: 'Escolha 50 números, de 01 a 00 (o 00 vem depois do 99). São sorteados 20, e ganha quem acerta de 15 a 20. Quem não acerta nenhum também ganha.', minima: '{v}, sempre com 50 números', mais: 'e mais 40 números, até completar 50',
      outro: ['Aposta-espelho', 'Uma segunda aposta, com os 50 números que você não marcou.'], acumula: 'O valor passa para a mesma faixa do concurso seguinte. O de quem não acerta nenhum vai para a faixa de 20 números.' },
    duplasena: { resumo: 'Escolha de 6 a 15 números, de 1 a 50. Cada concurso tem 2 sorteios de 6 números, e o mesmo bilhete vale para os dois. Ganha quem acerta 3, 4, 5 ou 6 em qualquer um.', minima: '{v}, com 6 números', alvo: 'acertar os 6 números, em cada sorteio', colunas: ['1º sorteio', '2º sorteio'],
      acumula: 'O valor vai para a faixa de 6 números do 1º sorteio do concurso seguinte.', especial: ['Dupla de Páscoa', 'No sábado antes da Páscoa, com prêmio reforçado por uma reserva dos outros concursos.'] },
    diasorte: { resumo: 'Escolha de 7 a 15 números, de 1 a 31, e 1 Mês de Sorte. São sorteados 7 números e 1 mês. Ganha quem acerta de 4 a 7 números ou o mês.', minima: '{v}, com 7 números e 1 mês', extra: ['Mês de Sorte', 'Março'], alvo: 'acertar os 7 números',
      acumula: 'O valor vai para a faixa de 7 números do concurso seguinte.', especial: ['Mês de Sorte', 'O prêmio do mês soma com o dos números acertados.'] },
    supersete: { resumo: 'O volante tem 7 colunas, com números de 0 a 9. Escolha de 7 a 21 números, com pelo menos 1 em cada coluna. Sai 1 número por coluna, e ganha quem acerta de 3 a 7 colunas.', minima: '{v}, com 7 números', alvo: 'acertar as 7 colunas',
      outro: ['Quantos por coluna', 'Até 14 números, marque 1 ou 2 por coluna. De 15 a 21, marque 2 ou 3.'], acumula: 'O valor vai para a faixa de 7 colunas do concurso seguinte.' },
    timemania: { resumo: 'Escolha 10 números, de 1 a 80, e 1 Time do Coração. São sorteados 7 números e 1 time. Ganha quem acerta de 3 a 7 números ou o time.', minima: '{v}, com 10 números e 1 time', extra: ['Time do Coração', 'à sua escolha'],
      acumula: 'Nas 3 primeiras faixas, o valor vai para a de 7 números do concurso seguinte. Concursos com final 0 ou 5 têm prêmio reforçado.' },
    maismilionaria: { resumo: 'Escolha de 6 a 12 números, de 1 a 50, e de 2 a 6 trevos, de 1 a 6. São sorteados 6 números e 2 trevos, com 10 faixas de prêmio.', minima: '{v}, com 6 números e 2 trevos',
      acumula: 'O prêmio principal passa para o concurso seguinte. Nas outras faixas, o valor passa para a faixa de baixo.', especial: ['Prêmio mínimo', 'A faixa principal paga pelo menos R$ 10 milhões.'] },
    powerball: { resumo: 'Escolha 5 números, de 1 a 69, e a Powerball, de 1 a 26. Ganha quem acerta pelo menos a Powerball ou 3 números.', minima: '{v}', dias: ['Segunda, quarta e sábado', 'Às 22h59, no horário de Nova York'], apostas: ['Um jogo', 'Um jogo com Power Play'],
      outro: ['Power Play', 'Por mais {v1}, os prêmios menores são multiplicados por 2, 3, 4, 5 ou 10.'], notaPreco: 'O multiplicador 10 só vale quando o prêmio principal é de até US$ 150 milhões. Com Power Play, acertar os 5 números sem a Powerball paga sempre US$ 2 milhões.' },
    megamillions: { resumo: 'Escolha 5 números, de 1 a 70, e a Mega Ball, de 1 a 24. Ganha quem acerta pelo menos a Mega Ball ou 3 números.', minima: '{v}, já com multiplicador', dias: ['Terça e sexta', 'Às 23h, no horário de Nova York'], apostas: ['Um jogo, com multiplicador'],
      outro: ['Multiplicador', 'Cada jogo recebe um, sorteado na compra: 2, 3, 4, 5 ou 10. Ele aumenta todos os prêmios, menos o principal.'], notaPreco: 'O multiplicador já está no preço. Ele define quanto você recebe dentro dos valores da aba Prêmios.' },
  },
  'en-US': {
    como: 'How to play', precos: 'Prices', premios: 'Prizes', exemplo: 'Sample bet', minima: 'Minimum bet', sorteios: 'Drawings', sorteiosBr: 'Drawings (Brasília time)', ou: ' or ',
    dias: { tqd: ['Tuesday and Thursday, 9\u00a0p.m.', 'Sunday, 11\u00a0a.m.'], seg: ['Monday to Friday, 9\u00a0p.m.', 'Sunday, 11\u00a0a.m.'], sqs: ['Monday, Wednesday and Friday, 9\u00a0p.m.'], qs: ['Wednesday and Friday, 9\u00a0p.m.'] },
    teim: 'Teimosinha (repeat play)', teimTxt: 'Repeats the same bet for {l} drawings in a row.', surp: 'Quick pick', surpTxt: 'The system picks the numbers for you.',
    numeros: 'Numbers', preco: 'Price', chance: 'Odds', umEm: '1 in {n}', maisNumeros: 'The more numbers you pick, the better the odds and the higher the price.', chanceDe: 'Odds of {a}.',
    gradeTxt: 'The price depends on how many numbers and clovers you pick.', emReais: 'Prices in Brazilian reais.', trevos: 'Clovers',
    unicaTxt: 'This bet has a single price. With Teimosinha, you pay for all the drawings at once.', seguidos: 'Drawings in a row', aposta: 'Bet',
    acertos: 'Matches and odds', premio: 'Prize', principal: 'Jackpot', notaBr: 'Odds for the minimum bet. The percentage is the share of the total prize money, split among the winners of that tier.', notaUs: 'If there is more than one winner, the jackpot is split among them.',
    ninguem: 'If no one matches', receber: 'How to claim', receberBr: 'Up to {v} (gross), at any lottery shop or Caixa branch. Above that, only at Caixa branches, with the original ticket and an ID that shows your CPF. The deadline is 90 days after the drawing.',
    receberUs: 'In the state where the ticket was bought. The deadline ranges from 90 days to 1 year, depending on the state.', pagoUs: ['How the jackpot is paid', 'The jackpot winner chooses: 30 payments over 29 years or a smaller amount in cash.'], acumulaUs: 'The jackpot grows with every drawing until someone wins.',
    n: q => q === 0 ? 'No numbers' : q === 1 ? '1 number' : q + ' numbers', c: q => q + ' columns', t: q => ['', '1 clover', '2 clovers', '1 or no clover'][q], e: ' and ', so: b => b + ' only', time: 'Favorite Team', mes: 'Lucky Month',
    ord: q => q + (['', 'st', 'nd', 'rd'][q] || 'th'), milhao: ['million', 'million'], mil: '', faixaUs: (a, b) => `US$ ${a} to ${b}`,
    megasena: { resumo: 'Pick 6 to 20 numbers from 1 to 60. Six are drawn, and you win by matching 4, 5 or 6.', minima: '{v}, with 6 numbers', alvo: 'matching all 6 numbers',
      acumula: 'The money goes to the next drawing. Drawings ending in 0 or 5 have a bigger prize, boosted by a reserve from the previous ones.', especial: ['Mega da Virada', 'The year-end drawing does not roll over: if no one matches all 6 numbers, the prize goes to those who matched 5, and so on.'] },
    lotofacil: { resumo: 'Pick 15 to 20 numbers from 1 to 25. Fifteen are drawn, and you win by matching 11, 12, 13, 14 or 15.', minima: '{v}, with 15 numbers', alvo: 'matching all 15 numbers',
      acumula: 'The money goes to the 15-number tier of the next drawing. Drawings ending in 0 have a bigger prize.', especial: ['Lotofácil da Independência', 'The special September drawing does not roll over.'] },
    quina: { resumo: 'Pick 5 to 15 numbers from 1 to 80. Five are drawn, and you win by matching 2, 3, 4 or 5.', minima: '{v}, with 5 numbers', alvo: 'matching all 5 numbers',
      acumula: 'The money goes to the next drawing. Drawings ending in 5 have a bigger prize.', especial: ['Quina de São João', 'The special June drawing does not roll over.'] },
    lotomania: { resumo: 'Pick 50 numbers from 01 to 00 (00 comes after 99). Twenty are drawn, and you win by matching 15 to 20. You also win if you match none.', minima: '{v}, always with 50 numbers', mais: 'and 40 more numbers, for a total of 50',
      outro: ['Mirror Bet', 'A second bet, with the 50 numbers you did not pick.'], acumula: 'The money goes to the same tier of the next drawing. The prize for matching none goes to the 20-number tier.' },
    duplasena: { resumo: 'Pick 6 to 15 numbers from 1 to 50. Each contest has 2 drawings of 6 numbers, and the same ticket is valid for both. You win by matching 3, 4, 5 or 6 in either one.', minima: '{v}, with 6 numbers', alvo: 'matching all 6 numbers, in each drawing', colunas: ['1st drawing', '2nd drawing'],
      acumula: 'The money goes to the 6-number tier of the 1st drawing of the next contest.', especial: ['Dupla de Páscoa', 'On the Saturday before Easter, with a bigger prize boosted by a reserve from the other contests.'] },
    diasorte: { resumo: 'Pick 7 to 15 numbers from 1 to 31, plus 1 Lucky Month. Seven numbers and 1 month are drawn. You win by matching 4 to 7 numbers or the month.', minima: '{v}, with 7 numbers and 1 month', extra: ['Lucky Month', 'March'], alvo: 'matching all 7 numbers',
      acumula: 'The money goes to the 7-number tier of the next drawing.', especial: ['Lucky Month', 'The month prize is added to the one for the numbers you matched.'] },
    supersete: { resumo: 'The slip has 7 columns, with numbers from 0 to 9. Pick 7 to 21 numbers, at least 1 in each column. One number is drawn per column, and you win by matching 3 to 7 columns.', minima: '{v}, with 7 numbers', alvo: 'matching all 7 columns',
      outro: ['How many per column', 'Up to 14 numbers, pick 1 or 2 per column. From 15 to 21, pick 2 or 3.'], acumula: 'The money goes to the 7-column tier of the next drawing.' },
    timemania: { resumo: 'Pick 10 numbers from 1 to 80, plus 1 Favorite Team. Seven numbers and 1 team are drawn. You win by matching 3 to 7 numbers or the team.', minima: '{v}, with 10 numbers and 1 team', extra: ['Favorite Team', 'your choice'],
      acumula: 'In the top 3 tiers, the money goes to the 7-number tier of the next drawing. Drawings ending in 0 or 5 have a bigger prize.' },
    maismilionaria: { resumo: 'Pick 6 to 12 numbers from 1 to 50 and 2 to 6 clovers from 1 to 6. Six numbers and 2 clovers are drawn, with 10 prize tiers.', minima: '{v}, with 6 numbers and 2 clovers',
      acumula: 'The top prize goes to the next drawing. In the other tiers, the money moves to the tier below.', especial: ['Minimum prize', 'The top tier pays at least R$10 million.'] },
    powerball: { resumo: 'Pick 5 numbers from 1 to 69 and the Powerball from 1 to 26. You win by matching at least the Powerball or 3 numbers.', minima: '{v}', dias: ['Monday, Wednesday and Saturday', '10:59 p.m., New York time'], apostas: ['One play', 'One play with Power Play'],
      outro: ['Power Play', 'For {v1} more, the smaller prizes are multiplied by 2, 3, 4, 5 or 10.'], notaPreco: 'The 10x multiplier is only available when the jackpot is US$ 150 million or less. With Power Play, matching the 5 numbers without the Powerball always pays US$ 2 million.' },
    megamillions: { resumo: 'Pick 5 numbers from 1 to 70 and the Mega Ball from 1 to 24. You win by matching at least the Mega Ball or 3 numbers.', minima: '{v}, multiplier included', dias: ['Tuesday and Friday', '11 p.m., New York time'], apostas: ['One play, with multiplier'],
      outro: ['Multiplier', 'Each play gets one at random when you buy it: 2, 3, 4, 5 or 10. It raises every prize except the jackpot.'], notaPreco: 'The multiplier is already in the price. It sets how much you get within the amounts on the Prizes tab.' },
  },
  'es-ES': {
    como: 'Cómo jugar', precos: 'Precios', premios: 'Premios', exemplo: 'Ejemplo de apuesta', minima: 'Apuesta mínima', sorteios: 'Sorteos', sorteiosBr: 'Sorteos (hora de Brasilia)', ou: ' o ',
    dias: { tqd: ['Martes y jueves, a las 21:00', 'Domingo, a las 11:00'], seg: ['De lunes a viernes, a las 21:00', 'Domingo, a las 11:00'], sqs: ['Lunes, miércoles y viernes, a las 21:00'], qs: ['Miércoles y viernes, a las 21:00'] },
    teim: 'Teimosinha', teimTxt: 'Repite la apuesta durante {l} sorteos seguidos.', surp: 'Sorpresa', surpTxt: 'El sistema elige los números por ti.',
    numeros: 'Números', preco: 'Precio', chance: 'Probabilidad', umEm: '1 en {n}', maisNumeros: 'Cuantos más números, mayor es la probabilidad y mayor el precio.', chanceDe: 'Probabilidad de {a}.',
    gradeTxt: 'El precio depende de cuántos números y tréboles marques.', emReais: 'Precios en reales.', trevos: 'Tréboles',
    unicaTxt: 'La apuesta tiene un solo precio. Con la Teimosinha, pagas todos los sorteos de una vez.', seguidos: 'Sorteos seguidos', aposta: 'Apuesta',
    acertos: 'Aciertos y probabilidad', premio: 'Premio', principal: 'Principal', notaBr: 'Probabilidad con la apuesta mínima. El porcentaje es la parte del total de premios, repartida entre quienes acertaron.', notaUs: 'Si hay más de un ganador, el premio principal se reparte entre ellos.',
    ninguem: 'Si nadie acierta', receber: 'Cómo cobrar', receberBr: 'Hasta {v} (importe bruto), en cualquier casa de lotería u oficina de la Caixa. Por encima de eso, solo en las oficinas, con el boleto original y un documento con CPF. El plazo es de 90 días después del sorteo.',
    receberUs: 'En el estado donde se compró el boleto. El plazo va de 90 días a 1 año, según el estado.', pagoUs: ['Cómo se paga el premio principal', 'Quien gana el premio principal elige: 30 pagos a lo largo de 29 años o un importe menor, al contado.'], acumulaUs: 'El premio principal crece en cada sorteo, hasta que alguien gana.',
    n: q => q === 0 ? 'Ningún número' : q === 1 ? '1 número' : q + ' números', c: q => q + ' columnas', t: q => ['', '1 trébol', '2 tréboles', '1 o ningún trébol'][q], e: ' y ', so: b => 'Solo la ' + b, time: 'Equipo del Corazón', mes: 'Mes de la Suerte',
    ord: q => q + '.ª', milhao: ['millón', 'millones'], mil: 'mil', faixaUs: (a, b) => `US$ ${a} a ${b}`,
    megasena: { resumo: 'Elige de 6 a 20 números, del 1 al 60. Se sortean 6, y gana quien acierta 4, 5 o 6.', minima: '{v}, con 6 números', alvo: 'acertar los 6 números',
      acumula: 'El importe pasa al sorteo siguiente. Los sorteos terminados en 0 o 5 tienen un premio mayor, reforzado por una reserva de los anteriores.', especial: ['Mega da Virada', 'El sorteo de fin de año no se acumula: si nadie acierta los 6 números, el premio va para quien acertó 5, y así sucesivamente.'] },
    lotofacil: { resumo: 'Elige de 15 a 20 números, del 1 al 25. Se sortean 15, y gana quien acierta 11, 12, 13, 14 o 15.', minima: '{v}, con 15 números', alvo: 'acertar los 15 números',
      acumula: 'El importe va a la categoría de 15 números del sorteo siguiente. Los sorteos terminados en 0 tienen un premio mayor.', especial: ['Lotofácil da Independência', 'El sorteo especial de septiembre no se acumula.'] },
    quina: { resumo: 'Elige de 5 a 15 números, del 1 al 80. Se sortean 5, y gana quien acierta 2, 3, 4 o 5.', minima: '{v}, con 5 números', alvo: 'acertar los 5 números',
      acumula: 'El importe pasa al sorteo siguiente. Los sorteos terminados en 5 tienen un premio mayor.', especial: ['Quina de São João', 'El sorteo especial de junio no se acumula.'] },
    lotomania: { resumo: 'Elige 50 números, del 01 al 00 (el 00 va después del 99). Se sortean 20, y gana quien acierta de 15 a 20. Quien no acierta ninguno también gana.', minima: '{v}, siempre con 50 números', mais: 'y 40 números más, hasta completar 50',
      outro: ['Apuesta espejo', 'Una segunda apuesta, con los 50 números que no marcaste.'], acumula: 'El importe pasa a la misma categoría del sorteo siguiente. El de quien no acierta ninguno va a la categoría de 20 números.' },
    duplasena: { resumo: 'Elige de 6 a 15 números, del 1 al 50. Cada concurso tiene 2 sorteos de 6 números, y el mismo boleto vale para los dos. Gana quien acierta 3, 4, 5 o 6 en cualquiera de ellos.', minima: '{v}, con 6 números', alvo: 'acertar los 6 números, en cada sorteo', colunas: ['1.er sorteo', '2.º sorteo'],
      acumula: 'El importe va a la categoría de 6 números del 1.er sorteo del concurso siguiente.', especial: ['Dupla de Páscoa', 'El sábado antes de Pascua, con un premio mayor, reforzado por una reserva de los otros concursos.'] },
    diasorte: { resumo: 'Elige de 7 a 15 números, del 1 al 31, y 1 Mes de la Suerte. Se sortean 7 números y 1 mes. Gana quien acierta de 4 a 7 números o el mes.', minima: '{v}, con 7 números y 1 mes', extra: ['Mes de la Suerte', 'Marzo'], alvo: 'acertar los 7 números',
      acumula: 'El importe va a la categoría de 7 números del sorteo siguiente.', especial: ['Mes de la Suerte', 'El premio del mes se suma al de los números acertados.'] },
    supersete: { resumo: 'El boleto tiene 7 columnas, con números del 0 al 9. Elige de 7 a 21 números, con al menos 1 en cada columna. Sale 1 número por columna, y gana quien acierta de 3 a 7 columnas.', minima: '{v}, con 7 números', alvo: 'acertar las 7 columnas',
      outro: ['Cuántos por columna', 'Hasta 14 números, marca 1 o 2 por columna. De 15 a 21, marca 2 o 3.'], acumula: 'El importe va a la categoría de 7 columnas del sorteo siguiente.' },
    timemania: { resumo: 'Elige 10 números, del 1 al 80, y 1 Equipo del Corazón. Se sortean 7 números y 1 equipo. Gana quien acierta de 3 a 7 números o el equipo.', minima: '{v}, con 10 números y 1 equipo', extra: ['Equipo del Corazón', 'el que tú elijas'],
      acumula: 'En las 3 primeras categorías, el importe va a la de 7 números del sorteo siguiente. Los sorteos terminados en 0 o 5 tienen un premio mayor.' },
    maismilionaria: { resumo: 'Elige de 6 a 12 números, del 1 al 50, y de 2 a 6 tréboles, del 1 al 6. Se sortean 6 números y 2 tréboles, con 10 categorías de premio.', minima: '{v}, con 6 números y 2 tréboles',
      acumula: 'El premio principal pasa al sorteo siguiente. En las otras categorías, el importe pasa a la de abajo.', especial: ['Premio mínimo', 'La categoría principal paga al menos 10 millones de reales.'] },
    powerball: { resumo: 'Elige 5 números, del 1 al 69, y la Powerball, del 1 al 26. Gana quien acierta al menos la Powerball o 3 números.', minima: '{v}', dias: ['Lunes, miércoles y sábado', 'A las 22:59, hora de Nueva York'], apostas: ['Una apuesta', 'Una apuesta con Power Play'],
      outro: ['Power Play', 'Por {v1} más, los premios menores se multiplican por 2, 3, 4, 5 o 10.'], notaPreco: 'El multiplicador 10 solo vale cuando el premio principal es de hasta US$ 150 millones. Con Power Play, acertar los 5 números sin la Powerball paga siempre US$ 2 millones.' },
    megamillions: { resumo: 'Elige 5 números, del 1 al 70, y la Mega Ball, del 1 al 24. Gana quien acierta al menos la Mega Ball o 3 números.', minima: '{v}, con multiplicador incluido', dias: ['Martes y viernes', 'A las 23:00, hora de Nueva York'], apostas: ['Una apuesta, con multiplicador'],
      outro: ['Multiplicador', 'Cada apuesta recibe uno, sorteado al comprar: 2, 3, 4, 5 o 10. Aumenta todos los premios, menos el principal.'], notaPreco: 'El multiplicador ya está en el precio. Define cuánto recibes dentro de los importes de la pestaña Premios.' },
  },
  'it-IT': {
    como: 'Come si gioca', precos: 'Prezzi', premios: 'Premi', exemplo: 'Esempio di giocata', minima: 'Giocata minima', sorteios: 'Estrazioni', sorteiosBr: 'Estrazioni (ora di Brasilia)', ou: ' o ',
    dias: { tqd: ['Martedì e giovedì, alle 21:00', 'Domenica, alle 11:00'], seg: ['Dal lunedì al venerdì, alle 21:00', 'Domenica, alle 11:00'], sqs: ['Lunedì, mercoledì e venerdì, alle 21:00'], qs: ['Mercoledì e venerdì, alle 21:00'] },
    teim: 'Teimosinha', teimTxt: 'Ripete la giocata per {l} estrazioni di fila.', surp: 'Giocata casuale', surpTxt: 'Il sistema sceglie i numeri per te.',
    numeros: 'Numeri', preco: 'Prezzo', chance: 'Probabilità', umEm: '1 su {n}', maisNumeros: 'Più numeri giochi, più alti sono la probabilità e il prezzo.', chanceDe: 'Probabilità di {a}.',
    gradeTxt: 'Il prezzo dipende da quanti numeri e quadrifogli scegli.', emReais: 'Prezzi in real.', trevos: 'Quadrifogli',
    unicaTxt: 'La giocata ha un solo prezzo. Con la Teimosinha paghi tutte le estrazioni in una volta.', seguidos: 'Estrazioni di fila', aposta: 'Giocata',
    acertos: 'Punti e probabilità', premio: 'Premio', principal: 'Principale', notaBr: 'Probabilità con la giocata minima. La percentuale è la parte del montepremi, divisa tra chi ha indovinato.', notaUs: 'Se c’è più di un vincitore, il premio principale viene diviso tra loro.',
    ninguem: 'Se nessuno indovina', receber: 'Come riscuotere', receberBr: 'Fino a {v} (importo lordo), in qualsiasi ricevitoria o filiale della Caixa. Oltre questa cifra, solo nelle filiali, con il biglietto originale e un documento con il CPF. Il termine è di 90 giorni dopo l’estrazione.',
    receberUs: 'Nello stato in cui è stato comprato il biglietto. Il termine va da 90 giorni a 1 anno, a seconda dello stato.', pagoUs: ['Come viene pagato il premio principale', 'Chi vince il premio principale sceglie: 30 rate in 29 anni o un importo minore, in un’unica soluzione.'], acumulaUs: 'Il premio principale cresce a ogni estrazione, finché qualcuno vince.',
    n: q => q === 0 ? 'Nessun numero' : q === 1 ? '1 numero' : q + ' numeri', c: q => q + ' colonne', t: q => ['', '1 quadrifoglio', '2 quadrifogli', '1 o nessun quadrifoglio'][q], e: ' e ', so: b => 'Solo la ' + b, time: 'Squadra del Cuore', mes: 'Mese Fortunato',
    ord: q => q + 'ª', milhao: ['milione', 'milioni'], mil: '', faixaUs: (a, b) => `US$ ${a}-${b}`,
    megasena: { resumo: 'Scegli da 6 a 20 numeri, da 1 a 60. Se ne estraggono 6, e vince chi ne indovina 4, 5 o 6.', minima: '{v}, con 6 numeri', alvo: 'indovinare i 6 numeri',
      acumula: 'L’importo passa all’estrazione successiva. Le estrazioni che finiscono con 0 o 5 hanno un premio più alto, grazie a una riserva di quelle precedenti.', especial: ['Mega da Virada', 'L’estrazione di fine anno non si accumula: se nessuno indovina i 6 numeri, il premio va a chi ne ha indovinati 5, e così via.'] },
    lotofacil: { resumo: 'Scegli da 15 a 20 numeri, da 1 a 25. Se ne estraggono 15, e vince chi ne indovina 11, 12, 13, 14 o 15.', minima: '{v}, con 15 numeri', alvo: 'indovinare i 15 numeri',
      acumula: 'L’importo va alla fascia dei 15 numeri dell’estrazione successiva. Le estrazioni che finiscono con 0 hanno un premio più alto.', especial: ['Lotofácil da Independência', 'L’estrazione speciale di settembre non si accumula.'] },
    quina: { resumo: 'Scegli da 5 a 15 numeri, da 1 a 80. Se ne estraggono 5, e vince chi ne indovina 2, 3, 4 o 5.', minima: '{v}, con 5 numeri', alvo: 'indovinare i 5 numeri',
      acumula: 'L’importo passa all’estrazione successiva. Le estrazioni che finiscono con 5 hanno un premio più alto.', especial: ['Quina de São João', 'L’estrazione speciale di giugno non si accumula.'] },
    lotomania: { resumo: 'Scegli 50 numeri, da 01 a 00 (lo 00 viene dopo il 99). Se ne estraggono 20, e vince chi ne indovina da 15 a 20. Vince anche chi non ne indovina nessuno.', minima: '{v}, sempre con 50 numeri', mais: 'e altri 40 numeri, fino ad arrivare a 50',
      outro: ['Giocata speculare', 'Una seconda giocata, con i 50 numeri che non hai scelto.'], acumula: 'L’importo passa alla stessa fascia dell’estrazione successiva. Quello di chi non indovina nessun numero va alla fascia dei 20 numeri.' },
    duplasena: { resumo: 'Scegli da 6 a 15 numeri, da 1 a 50. Ogni concorso ha 2 estrazioni di 6 numeri, e lo stesso biglietto vale per entrambe. Vince chi indovina 3, 4, 5 o 6 numeri in una delle due.', minima: '{v}, con 6 numeri', alvo: 'indovinare i 6 numeri, in ogni estrazione', colunas: ['1ª estrazione', '2ª estrazione'],
      acumula: 'L’importo va alla fascia dei 6 numeri della 1ª estrazione del concorso successivo.', especial: ['Dupla de Páscoa', 'Il sabato prima di Pasqua, con un premio più alto grazie a una riserva degli altri concorsi.'] },
    diasorte: { resumo: 'Scegli da 7 a 15 numeri, da 1 a 31, e 1 Mese Fortunato. Si estraggono 7 numeri e 1 mese. Vince chi indovina da 4 a 7 numeri o il mese.', minima: '{v}, con 7 numeri e 1 mese', extra: ['Mese Fortunato', 'Marzo'], alvo: 'indovinare i 7 numeri',
      acumula: 'L’importo va alla fascia dei 7 numeri dell’estrazione successiva.', especial: ['Mese Fortunato', 'Il premio del mese si somma a quello dei numeri indovinati.'] },
    supersete: { resumo: 'La schedina ha 7 colonne, con numeri da 0 a 9. Scegli da 7 a 21 numeri, con almeno 1 in ogni colonna. Si estrae 1 numero per colonna, e vince chi indovina da 3 a 7 colonne.', minima: '{v}, con 7 numeri', alvo: 'indovinare le 7 colonne',
      outro: ['Quanti per colonna', 'Fino a 14 numeri, scegline 1 o 2 per colonna. Da 15 a 21, scegline 2 o 3.'], acumula: 'L’importo va alla fascia delle 7 colonne dell’estrazione successiva.' },
    timemania: { resumo: 'Scegli 10 numeri, da 1 a 80, e 1 Squadra del Cuore. Si estraggono 7 numeri e 1 squadra. Vince chi indovina da 3 a 7 numeri o la squadra.', minima: '{v}, con 10 numeri e 1 squadra', extra: ['Squadra del Cuore', 'a tua scelta'],
      acumula: 'Nelle prime 3 fasce, l’importo va a quella dei 7 numeri dell’estrazione successiva. Le estrazioni che finiscono con 0 o 5 hanno un premio più alto.' },
    maismilionaria: { resumo: 'Scegli da 6 a 12 numeri, da 1 a 50, e da 2 a 6 quadrifogli, da 1 a 6. Si estraggono 6 numeri e 2 quadrifogli, con 10 fasce di premio.', minima: '{v}, con 6 numeri e 2 quadrifogli',
      acumula: 'Il premio principale passa all’estrazione successiva. Nelle altre fasce, l’importo passa a quella inferiore.', especial: ['Premio minimo', 'La fascia principale paga almeno 10 milioni di real.'] },
    powerball: { resumo: 'Scegli 5 numeri, da 1 a 69, e la Powerball, da 1 a 26. Vince chi indovina almeno la Powerball o 3 numeri.', minima: '{v}', dias: ['Lunedì, mercoledì e sabato', 'Alle 22:59, ora di New York'], apostas: ['Una giocata', 'Una giocata con Power Play'],
      outro: ['Power Play', 'Con {v1} in più, i premi minori vengono moltiplicati per 2, 3, 4, 5 o 10.'], notaPreco: 'Il moltiplicatore 10 vale solo quando il premio principale non supera US$ 150 milioni. Con Power Play, indovinare i 5 numeri senza la Powerball paga sempre US$ 2 milioni.' },
    megamillions: { resumo: 'Scegli 5 numeri, da 1 a 70, e la Mega Ball, da 1 a 24. Vince chi indovina almeno la Mega Ball o 3 numeri.', minima: '{v}, moltiplicatore incluso', dias: ['Martedì e venerdì', 'Alle 23:00, ora di New York'], apostas: ['Una giocata, con moltiplicatore'],
      outro: ['Moltiplicatore', 'Ogni giocata ne riceve uno, estratto all’acquisto: 2, 3, 4, 5 o 10. Aumenta tutti i premi, tranne quello principale.'], notaPreco: 'Il moltiplicatore è già nel prezzo. Stabilisce quanto ricevi entro gli importi della scheda Premi.' },
  },
};

const BRUTO_LOTERICA = 2428.8; // acima deste valor bruto, o prêmio só é pago nas agências da Caixa
const gb = x => typeof x === 'string' ? paraBritanico(x) : typeof x === 'function' ? (...a) => gb(x(...a)) : Array.isArray(x) ? x.map(gb) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, gb(v)])) : x;

/** Tudo o que a explicação de uma loteria mostra, já no idioma do app. */
export function guiaDaLoteria(l) {
  const lang = idiomaAtual(), T = lang === 'en-GB' ? gb(TEXTOS['en-US']) : (TEXTOS[lang] || TEXTOS['pt-BR']), d = DADOS[l], x = T[l];
  const num = v => Number(v).toLocaleString(lang), com = (s, v) => String(s).replace(/\{(\w+)\}/g, (m, k) => v[k] ?? m);
  const usd = (v, dec = 0) => 'US$ ' + Number(v).toLocaleString(lang, { minimumFractionDigits: dec, maximumFractionDigits: dec });
  // valores em dólar da tabela: 100 · 50.000 · 1 milhão · 2 a 10 milhões · 20 mil a 100 mil
  const faixaUs = ([a, b]) => {
    const milhoes = v => num(v / 1e6) + ' ' + T.milhao[v === 1e6 ? 0 : 1], mil = v => T.mil && v >= 20000 ? num(v / 1000) + ' ' + T.mil : num(v);
    return b == null ? 'US$ ' + (a >= 1e6 ? milhoes(a) : num(a)) : a >= 1e6 ? T.faixaUs(num(a / 1e6), milhoes(b)) : T.faixaUs(mil(a), mil(b));
  };
  const premio = v => v === null ? T.principal : Array.isArray(v) ? faixaUs(v) : typeof v === 'number' ? moeda(v) : v;
  const bola = d.bola && d.bola.replace(' ', '\u00a0'); // "Mega Ball" não se separa na quebra de linha
  const acerto = a => typeof a === 'string' ? T[a] : a.c ? T.c(a.c) : a.n === undefined ? T.so(bola) : T.n(a.n) + (a.t ? T.e + T.t(a.t) : '') + (a.b ? T.e + bola : '');
  const lista = a => a.slice(0, -1).map(num).join(', ') + T.ou + num(a[a.length - 1]);
  const umEm = v => com(T.umEm, { n: num(v) });
  return {
    abas: [T.como, T.precos, T.premios], resumo: x.resumo,
    exemplo: { titulo: T.exemplo, n: d.ex.n, colunas: d.ex.colunas && d.ex.n.map((_, i) => T.ord(i + 1)), trevos: d.ex.trevos && [T.trevos, d.ex.trevos], bola: d.ex.bola && [d.bola, d.ex.bola], extra: x.extra, mais: x.mais },
    fatos: [
      ['confirmation_number', T.minima, [com(x.minima, { v: d.us ? usd(d.precos[0], 2) : moeda(d.minima) })]],
      ['event', d.us ? T.sorteios : T.sorteiosBr, x.dias || T.dias[d.dias]],
      d.teim && ['sync', T.teim, [com(T.teimTxt, { l: lista(d.teim) })]],
      !d.us && ['casino', T.surp, [T.surpTxt]],
      x.outro && [{ lotomania: 'flip', supersete: 'tune' }[l] || 'star', x.outro[0], [com(x.outro[1], { v1: usd(1, 2) })]],
    ].filter(Boolean),
    precos: d.tam ? { intro: T.maisNumeros, cab: [T.numeros, T.preco, T.chance], linhas: d.tam.chance.map((c, i) => [num(d.tam.de + i), moeda(d.tam.preco(d.tam.de + i)), umEm(c)]), nota: com(T.chanceDe, { a: x.alvo }) }
      : d.grade ? { grade: T.trevos, intro: T.gradeTxt, cab: [T.numeros, ...d.grade.trevos], linhas: d.grade.numeros.map(n => [num(n), ...d.grade.trevos.map(tr => num(d.grade.preco(n, tr)))]), nota: T.emReais }
      : d.us ? { cab: [T.aposta, T.preco], linhas: x.apostas.map((a, i) => [a, usd(d.precos[i], 2)]), nota: x.notaPreco }
      : { intro: T.unicaTxt, cab: [T.seguidos, T.preco], linhas: [1, ...d.teim].map(n => [num(n), moeda(d.unica * n)]) },
    premios: { cab: [T.acertos, ...(x.colunas || [T.premio])], linhas: d.faixas.map(([a, c, ...v]) => [acerto(a), umEm(c), ...v.map(premio)]), nota: d.us ? T.notaUs : T.notaBr },
    blocos: [['local_fire_department', T.ninguem, d.us ? T.acumulaUs : x.acumula], (d.us || x.especial) && ['star', ...(d.us ? T.pagoUs : x.especial)],
      ['savings', T.receber, d.us ? T.receberUs : com(T.receberBr, { v: moeda(BRUTO_LOTERICA) })]].filter(Boolean),
  };
}
