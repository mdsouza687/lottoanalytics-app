// Trilha de navegação (breadcrumb), como o celular 6.2.1 (_crumbItens/_renderBreadcrumb/_irParaCrumb), agora com as
// ÚLTIMAS 4 etapas (pedido de 15/12/2026; o 6.2.1 mostrava 3). Guarda o caminho desde a última Página Inicial; voltar a
// uma tela que já está no caminho corta o que veio depois. Tocar numa etapa volta direto a ela. Sem Página Inicial no caminho (link direto,
// notificação), entra um "Início" no começo.
import { t } from './i18n.js';

export const TRILHA_MAX = 4;
const CHAVE = 'la7_trilha';
const nomes = {}; // id do bolão → nome (as telas avisam quando carregam)

let pilha = [];
try { pilha = JSON.parse(sessionStorage.getItem(CHAVE) || '[]'); } catch (e) { pilha = []; }
const salvar = () => { try { sessionStorage.setItem(CHAVE, JSON.stringify(pilha)); } catch (e) { /* ok */ } };

const ehInicio = h => h === '' || h === '#' || h === '#/' || h === '#/inicio';

/** Chamar a cada mudança de rota. */
export function registrarRota(hash) {
  if (ehInicio(hash)) { pilha = []; salvar(); return; }
  const i = pilha.indexOf(hash);
  if (i >= 0) pilha = pilha.slice(0, i + 1); // voltou para uma tela do caminho
  else {
    // Bolão recém-criado: voltar leva ao painel dele, e não ao formulário vazio, que parecia não ter criado nada (24/12/2026)
    const criado = pilha[pilha.length - 1] === '#/organizador/criar-bolao' && /^#\/bolao\/([^/]+)\/adicionar-participante$/.exec(hash);
    if (criado) pilha[pilha.length - 1] = '#/organizador/bolao/' + criado[1];
    pilha.push(hash);
  }
  if (pilha.length > 30) pilha = pilha.slice(-30);
  salvar();
}
/** As telas informam o nome do bolão para a trilha mostrar "Bolão da Família" em vez de "Bolão". */
export function nomeNaTrilha(id, nome) { if (id && nome && nomes[id] !== nome) { nomes[id] = nome; window.dispatchEvent(new Event('la-trilha')); } }

const tx = (k, reserva) => { const v = t(k); return v && v !== k ? String(v).replace(/<[^>]+>/g, '').trim() : reserva; };
// rótulo de cada endereço (mesmos textos dos títulos das telas)
export function rotulo(hash) {
  const p = hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  const [s, a, b, c] = p;
  const bolao = id => nomes[id] || tx('boloes.bolao_label', 'Bolão');
  const sub = {
    gerar: ['organizador.gerar_jogos_titulo', 'Gerar Jogos'], 'adicionar-jogos': ['organizador.inserir_jogos_titulo', 'Inserir Jogos'], palpite: ['palpite.titulo', 'Palpite'],
    bilhete: ['organizador.enviar_bilhete_titulo', 'Enviar Bilhete'], avisar: ['organizador.btn_avisar_participantes', 'Avisar Participantes'], mensagem: ['boloes.enviar_msg_participantes', 'Mensagens'],
    palpites: ['palpite.recebidos_titulo', 'Palpites'], 'adicionar-participante': ['organizador.vincular_participante_titulo', 'Vincular Participante'],
    'premio-saldo': ['boloes.premio_saldo_titulo', 'Prêmio → Saldo'], transferir: ['boloes.ts_botao', 'Transferir saldo'], participantes: ['organizador.participantes_financeiro_titulo', 'Participantes'],
    editar: ['organizador.editar_bolao_titulo', 'Editar Bolão'],
  };
  const deSub = k => sub[k] ? tx(sub[k][0], sub[k][1]) : '';
  switch (s) {
    case 'boloes': return tx('nav.boloes', 'Bolões');
    case 'bolao': return b ? deSub(b) : bolao(a);
    case 'avisos': return tx('nav.avisos', 'Avisos');
    case 'relatorios': return tx('nav.relatorios', 'Relatórios');
    case 'historico': return tx('nav.historico', 'Histórico');
    case 'analises': return tx('nav.analises', 'Análises');
    case 'perfil': return a === 'dados' ? tx('perfil.dados_pessoais', 'Dados Pessoais') : tx('geral.perfil', 'Perfil');
    case 'agenda': return tx('home.atalho_agenda', 'Agenda');
    case 'lotericas': return tx('home.atalho_lotericas', 'Lotéricas');
    case 'premiados': return tx('boloes.trofeu_jogos_premiados', 'Jogos Premiados');
    case 'resultado': return c === 'locais' ? tx('resultado.locais_titulo', 'Locais premiados') : tx('v7.trilha.resultado', 'Resultado');
    case 'ferramentas': case 'qualidade': case 'conferir': return tx('v7.fx.mais_ferramentas', 'Ferramentas');
    case 'planos': return tx('v7.planos.titulo', 'Planos');
    case 'admin': return tx('v7.fx.painel_admin', 'Administração');
    case 'organizador': {
      if (!a) return tx('nav.organizador', 'Organizador');
      if (a === 'bolao') return c ? deSub(c) : bolao(b);
      const org = { boloes: ['organizador.meus_boloes_org', 'Meus Bolões'], 'criar-bolao': ['organizador.criar_bolao_titulo', 'Criar Bolão'], participantes: ['organizador.cadastro_geral_titulo', 'Participantes'],
        listas: ['listas.titulo', 'Listas'], 'jogos-salvos': ['organizador.jogos_salvos_titulo', 'Jogos Salvos'], mensagens: ['perfil.mensagens_participantes', 'Mensagens'],
        'enviar-mensagem': ['boloes.enviar_mensagem', 'Enviar Mensagem'], palpites: ['palpite.recebidos_titulo', 'Palpites'] }[a];
      return org ? tx(org[0], org[1]) : tx('nav.organizador', 'Organizador');
    }
    default: return '';
  }
}

/** Etapas visíveis: [{ hash, rot, atual }] — as últimas TRILHA_MAX (Início conta como etapa). */
export function etapas() {
  const itens = [{ hash: '#/inicio', rot: tx('crumb.home', 'Início') }, ...pilha.map(h => ({ hash: h, rot: rotulo(h) })).filter(x => x.rot)];
  const vis = itens.length > TRILHA_MAX ? itens.slice(itens.length - TRILHA_MAX) : itens;
  return vis.map((x, i) => ({ ...x, atual: i === vis.length - 1 }));
}

/** Toque numa etapa: vai direto a ela (o caminho é cortado ali). Não usa history.go: quem entrou por link direto sairia do app. */
export function irParaEtapa(hash) { location.hash = hash; }
