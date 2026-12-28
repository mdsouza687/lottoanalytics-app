// Nomes das loterias e ícones dos bolões, iguais aos do app ativo (loterianome, ICONES_BOLAO).
export const NOME_LOTERIA = {
  megasena: 'Mega-Sena', lotofacil: 'Lotofácil', quina: 'Quina', lotomania: 'Lotomania', duplasena: 'Dupla Sena',
  diasorte: 'Dia de Sorte', supersete: 'Super Sete', timemania: 'Timemania', maismilionaria: '+Milionária',
  powerball: 'Powerball', megamillions: 'Mega Millions'
};
export const nomeLoteria = l => NOME_LOTERIA[l] || l || '—';

// Lotomania: no volante e no bilhete da Caixa os números vão de 01 a 00 — o 00 é o último, depois do 99. No banco ele é o número 0 e
// os jogos ficam em ordem crescente (0 primeiro); aqui só muda a ORDEM em que aparecem. Nas outras loterias, nada muda.
export const ordemVolante = (loteria, nums) => {
  const a = Array.from(nums || []);
  return loteria === 'lotomania' ? [...a.filter(n => Number(n) !== 0), ...a.filter(n => Number(n) === 0)] : a;
};
// A ordem do banco para um jogo de Lotomania lido do bilhete (o 00 vem no fim): a mesma dos jogos criados no app, para um reconhecer o outro.
export const ordemGravada = (loteria, nums) => loteria === 'lotomania' ? Array.from(nums || []).sort((a, b) => a - b) : (nums || []);

// Ícone escolhido pelo organizador (catálogo do app ativo) → ícone Material equivalente.
export const ICONE_BOLAO = {
  estrela: 'star', trofeu: 'trophy', trevo: 'eco', casa: 'home', bandeira: 'flag', presente: 'redeem', alvo: 'target',
  coracao: 'favorite', coroa: 'crown', diamante: 'diamond', foguete: 'rocket_launch', maleta: 'work', grupo: 'groups',
  escudo: 'shield', raio: 'bolt', ancora: 'anchor'
};
export const iconeBolao = nome => ICONE_BOLAO[nome] || 'trophy';
