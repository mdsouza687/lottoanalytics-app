// Último resultado de uma loteria a partir da linha da tabela `resultados` (o mesmo JSON que o banco já entrega em base()).
// Devolve o mesmo formato de painel.js › historico(): { c, d, n, n2, t, x, mt, mu }.
//
// Por que existe: o carrossel "Último resultado" da Página Inicial pedia 11× rpc_analise_historico(loteria, 1), e essa função
// do banco lê e ordena o histórico INTEIRO da loteria antes de cortar (de 0,8 s a 2,8 s cada uma). A tabela `resultados`
// tem 1 linha por loteria com o último resultado e já é lida por base() — então não precisa de nenhuma chamada a mais.
// As regras abaixo espelham a função do banco (listaDezenas ou dezenas, 2º sorteio, trevos, bola extra, mês/time, multiplicador,
// data dd/mm/aaaa); se a linha não tiver dezenas (resultado ainda sem números), devolve null e quem chamou cai no caminho antigo.
const inteiros = a => (Array.isArray(a) ? a.map(v => parseInt(v, 10)).filter(Number.isFinite) : null);
const isoDeBR = s => { const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(String(s || '').trim()); return m ? `${m[3]}-${m[2]}-${m[1]}` : null; };

export function ultimoDeResultados(dados) {
  if (!dados || typeof dados !== 'object') return null;
  const bruto = dados.listaDezenas ?? dados.dezenas; // coalesce(listaDezenas, dezenas), como no banco
  const n = inteiros(bruto);
  if (!n || !n.length) return null;
  const c = parseInt(dados.numero ?? dados.concurso, 10);
  if (!Number.isFinite(c)) return null;
  const n2 = inteiros(dados.listaDezenasSegundoSorteio);
  const t = inteiros(dados.trevosSorteados);
  const extra = String(dados.bolaExtra ?? '');
  const mult = String(dados.multiplier ?? '');
  const mesTime = String(dados.nomeTimeCoracaoMesSorte ?? '').trim();
  return {
    c, d: isoDeBR(dados.dataApuracao) || isoDeBR(dados.data) || null, n,
    n2: n2 && n2.length ? n2 : null,
    t: t && t.length ? t : null,
    x: /^\d+$/.test(extra) ? parseInt(extra, 10) : null,
    mu: /^\d+$/.test(mult) ? mult : null,
    mt: mesTime ? mesTime.replace(/\s*\/\s*/, '/').replace(/\s+/g, ' ').trim() : null,
  };
}
