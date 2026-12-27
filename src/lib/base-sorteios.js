// Base de sorteios de cada loteria (gerador, estatísticas e qualidade). A lista completa, desde o concurso 1, fica no banco do
// servidor, que acrescenta cada resultado novo. O aparelho guarda uma cópia no banco de dados do navegador (IndexedDB): baixa a
// lista inteira uma vez e, depois, pede só os concursos novos e reconfere os 10 últimos, porque um resultado provisório pode
// ser trocado pelo oficial. Uma vez por mês baixa tudo de novo, para pegar correções mais antigas.
import { sb } from './supabase.js';

const BLOCO = 1000;               // o servidor devolve no máximo 1.000 sorteios por pedido
const RECONFERE = 10, NOVOS = 50; // a Quina e a Lotofácil, as mais frequentes, têm cerca de 26 sorteios por mês
const NA_MEMORIA = 10 * 60 * 1000, VALIDADE = 30 * 24 * 60 * 60 * 1000;
const ESPERA_BANCO = 2000, ESPERA_NOVOS = 4000; // com a cópia guardada, uma rede ruim não segura a tela
const memoria = new Map();
const espera = ms => new Promise(ok => { setTimeout(ok, ms); });

let banco = null;
const abrir = () => banco || (banco = new Promise((ok, falha) => {
  const p = indexedDB.open('la-sorteios', 1);
  p.onupgradeneeded = () => p.result.createObjectStore('bases');
  p.onsuccess = () => { p.result.onclose = () => { banco = null; }; ok(p.result); };
  p.onerror = () => falha(p.error);
}));
async function noBanco(modo, acao) {
  const db = await abrir();
  return new Promise((ok, falha) => {
    const p = acao(db.transaction('bases', modo).objectStore('bases'));
    p.onsuccess = () => ok(p.result); p.onerror = () => falha(p.error);
  });
}
// Sem banco no aparelho (navegação privada, espaço cheio) ou se ele não responder, segue só com a memória.
const ler = loteria => Promise.race([noBanco('readonly', b => b.get(loteria)), espera(ESPERA_BANCO)]).catch(() => null);
const guardar = (loteria, base) => noBanco('readwrite', b => b.put(base, loteria)).catch(() => {});

async function carregar(loteria, L) {
  const campos = ['listaDezenas', 'dezenas', ...(loteria === 'duplasena' ? ['listaDezenasSegundoSorteio'] : []),
    ...(loteria === 'maismilionaria' ? ['trevosSorteados', 'listaTrevos', 'trevos'] : []), ...(L.LOTERIA_AMERICANA[loteria] ? ['bolaExtra'] : [])];
  const pedir = op => sb.from('historico').select('concurso,' + campos.map(c => c + ':dados->' + c).join(','), op).eq('loteria', loteria);
  const montar = linhas => linhas.filter(r => /^\d+$/.test(r.concurso)).map(r => L._historicoRowParaStatsPWA(Number(r.concurso), r))
    .filter(h => h && h.dezenas.length).sort((a, b) => b.concurso - a.concurso);
  const base = await ler(loteria);
  const semServidor = () => { memoria.delete(loteria); return base ? base.lista : null; }; // vale a cópia guardada; tenta de novo no próximo uso

  if (base && Date.now() - base.em < VALIDADE) {
    const de = base.lista[0].concurso - RECONFERE + 1;
    const r = await Promise.race([pedir().in('concurso', Array.from({ length: RECONFERE + NOVOS }, (_, i) => String(de + i))), espera(ESPERA_NOVOS)]);
    const novos = !r || r.error ? [] : montar(r.data);
    if (!novos.length) return semServidor();
    const antigos = base.lista.filter(h => h.concurso < de), lista = novos.concat(antigos);
    if (JSON.stringify(novos) !== JSON.stringify(base.lista.slice(0, base.lista.length - antigos.length))) guardar(loteria, { em: base.em, lista });
    return lista;
  }

  const bloco = (i, op) => pedir(op).order('concurso').range(i * BLOCO, (i + 1) * BLOCO - 1);
  const p = await bloco(0, { count: 'exact' });
  const resto = p.error ? [] : await Promise.all(Array.from({ length: Math.max(0, Math.ceil(p.count / BLOCO) - 1) }, (_, i) => bloco(i + 1)));
  const linhas = [p, ...resto].flatMap(r => r.data || []), lista = montar(linhas);
  if (!lista.length || linhas.length !== p.count) return semServidor(); // faltou um bloco
  guardar(loteria, { em: Date.now(), lista });
  return lista;
}

/** Todos os sorteios da loteria, do mais novo ao mais antigo. Devolve null se o servidor falhar e não houver cópia guardada. */
export function todosOsSorteios(loteria, L) {
  const g = memoria.get(loteria);
  if (g && Date.now() - g.em < NA_MEMORIA) return g.lista;
  const lista = carregar(loteria, L).catch(() => { memoria.delete(loteria); return null; });
  memoria.set(loteria, { em: Date.now(), lista });
  return lista;
}
