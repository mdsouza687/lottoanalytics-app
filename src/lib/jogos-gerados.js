// Jogos gerados na sessão (como o jogosGerados do Desktop): a tela Gerar Jogos guarda aqui a última geração para as
// ferramentas que trabalham sobre ela (Conferir, Estatísticas, Padrões...). Só na memória, como no Desktop.
export const ultimosGerados = { loteria: null, itens: [] };
export function guardarGerados(loteria, itens) { ultimosGerados.loteria = loteria; ultimosGerados.itens = itens || []; }
