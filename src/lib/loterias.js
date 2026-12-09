// Nomes das loterias e ícones dos bolões, iguais aos do app ativo (loterianome, ICONES_BOLAO).
export const NOME_LOTERIA = {
  megasena: 'Mega-Sena', lotofacil: 'Lotofácil', quina: 'Quina', lotomania: 'Lotomania', duplasena: 'Dupla Sena',
  diasorte: 'Dia de Sorte', supersete: 'Super Sete', timemania: 'Timemania', maismilionaria: '+Milionária',
  powerball: 'Powerball', megamillions: 'Mega Millions'
};
export const nomeLoteria = l => NOME_LOTERIA[l] || l || '—';

// Ícone escolhido pelo organizador (catálogo do app ativo) → ícone Material equivalente.
export const ICONE_BOLAO = {
  estrela: 'star', trofeu: 'trophy', trevo: 'eco', casa: 'home', bandeira: 'flag', presente: 'redeem', alvo: 'target',
  coracao: 'favorite', coroa: 'crown', diamante: 'diamond', foguete: 'rocket_launch', maleta: 'work', grupo: 'groups',
  escudo: 'shield', raio: 'bolt', ancora: 'anchor'
};
export const iconeBolao = nome => ICONE_BOLAO[nome] || 'trophy';
