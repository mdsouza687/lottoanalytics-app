// Última geração da tela Gerar Jogos (como o jogosGerados do Desktop): usada pelo Conferir e pelas ferramentas
// de qualidade (Painel de Qualidade, Comparar Motores, Validar Histórico).
export const ultimosGerados = { loteria: null, itens: [], filtros: null, numDez: 0, modo: 'normal', base: '24' };
export function guardarGerados(loteria, itens, extra) {
  Object.assign(ultimosGerados, { loteria, itens: itens || [], filtros: null, numDez: 0, modo: 'normal', base: '24' }, extra || {});
}
