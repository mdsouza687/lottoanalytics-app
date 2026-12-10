// Janela "Novidades", igual aos apps 6.2.1: no celular/web aparece quando a versão muda desde a última abertura
// (mesma chave do celular, la_ultimo_build_visto — quem vem da 6.2.1 vê ao abrir a 6.2.2); no app do Windows aparece
// depois da atualização automática (evento 'updated' do Electron, como o _mostrarNovidadesVersao do Desktop).
import { t, idiomaAtual } from './i18n.js';
import { aviso } from './avisos.js';

const NOVIDADES = {
  '6.2.4': {
    'pt-BR': ['Enviar bilhete: com dois ou mais bilhetes da mesma loteria para os mesmos concursos, o custo de cada concurso agora entra uma vez só. Antes ele podia ser contado em dobro e deixar o saldo do bolão menor que o real.', "Aba Jogos do bolão: a teimosinha volta a aparecer uma vez só, com a grade dos concursos e a situação de cada um, em vez de repetir o mesmo jogo por concurso. Os jogos avulsos ficam agrupados por concurso.", "Página Inicial: o último resultado e o histórico voltam a mostrar o Mês da Sorte (Dia de Sorte) e o Time do Coração (Timemania)."],
    'en-US': ['Send ticket: with two or more tickets of the same lottery for the same drawings, each drawing cost now counts only once. Before, it could be counted twice and leave the pool balance lower than the real one.', "Pool Tickets tab: a multi-draw ticket appears only once again, with the grid of drawings and the status of each, instead of repeating the same ticket for every drawing. Single tickets are grouped by drawing.", "Home page: the latest result and the history show the Lucky Month (Dia de Sorte) and the Heart Team (Timemania) again."],
    'es-ES': ['Enviar boleto: con dos o más boletos de la misma lotería para los mismos sorteos, el costo de cada sorteo ahora se cuenta una sola vez. Antes podía contarse dos veces y dejar el saldo del grupo menor que el real.', "Pestaña Juegos del grupo: la teimosinha vuelve a aparecer una sola vez, con la cuadrícula de sorteos y la situación de cada uno, en lugar de repetir el mismo juego en cada sorteo. Los juegos sueltos quedan agrupados por sorteo.", "Página de inicio: el último resultado y el historial vuelven a mostrar el Mes de la Suerte (Dia de Sorte) y el Equipo del Corazón (Timemania)."],
    'it-IT': ['Invia schedina: con due o più schedine della stessa lotteria per le stesse estrazioni, il costo di ogni estrazione ora viene contato una sola volta. Prima poteva essere contato due volte e lasciare il saldo del gruppo più basso di quello reale.']
  },
  '6.2.3': {
    'pt-BR': ['Aba Jogos do bolão: os concursos que já saíram voltam a ficar recolhidos em "Concursos finalizados", sem aquela rolagem enorme. Os concursos vigentes continuam à mostra.', "Scheda Giocate del gruppo: la teimosinha torna ad apparire una sola volta, con la griglia delle estrazioni e lo stato di ciascuna, invece di ripetere la stessa giocata per ogni estrazione. Le giocate singole sono raggruppate per estrazione.", "Pagina iniziale: l'ultimo risultato e lo storico tornano a mostrare il Mese Fortunato (Dia de Sorte) e la Squadra del Cuore (Timemania)."],
    'en-US': ['Pool Tickets tab: drawings that already happened are collapsed again under "Finished drawings", with no more endless scrolling. Current drawings stay visible.'],
    'es-ES': ['Pestaña Juegos del grupo: los sorteos que ya salieron vuelven a quedar plegados en "Sorteos finalizados", sin ese desplazamiento enorme. Los sorteos vigentes siguen a la vista.'],
    'it-IT': ['Scheda Giocate del gruppo: i concorsi già estratti tornano raccolti in "Estrazioni concluse", senza più lo scorrimento infinito. I concorsi in corso restano visibili.']
  },
  '6.2.2': {
    'pt-BR': [
      'Visual novo e um app só: celular, navegador e Windows com as mesmas telas, nos temas claro e escuro.',
      'Tudo o que um app tinha e o outro não agora está nos dois: gerar jogos com os 7 modos, estatísticas, padrões, painel de qualidade, conferir, imprimir a lista de jogos, análises gráficas e cópia de segurança.',
      'Explicações curtas na própria tela (e ao passar o mouse, no computador) para os modos de geração e os termos das estatísticas.',
      'Quem já estava logado continua logado.'
    ],
    'en-US': [
      'New look and a single app: phone, browser and Windows with the same screens, in light and dark themes.',
      'Everything one app had and the other did not is now in both: ticket generation with 7 modes, statistics, patterns, quality panel, ticket checking, printing the ticket list, chart analyses and backup.',
      'Short explanations right on the screen (and on hover, on the computer) for the generation modes and the statistics terms.',
      'If you were signed in, you stay signed in.'
    ],
    'es-ES': [
      'Nuevo diseño y una sola app: móvil, navegador y Windows con las mismas pantallas, en tema claro y oscuro.',
      'Todo lo que una app tenía y la otra no ahora está en las dos: generar juegos con los 7 modos, estadísticas, patrones, panel de calidad, comprobar, imprimir la lista de juegos, análisis gráficos y copia de seguridad.',
      'Explicaciones breves en la propia pantalla (y al pasar el ratón, en el ordenador) para los modos de generación y los términos de las estadísticas.',
      'Si ya habías iniciado sesión, sigues con la sesión iniciada.'
    ],
    'it-IT': [
      'Nuova grafica e un\'unica app: telefono, browser e Windows con le stesse schermate, nei temi chiaro e scuro.',
      'Tutto ciò che un\'app aveva e l\'altra no ora è in entrambe: generazione delle giocate con 7 modalità, statistiche, schemi, pannello qualità, verifica, stampa dell\'elenco delle giocate, analisi grafiche e copia di sicurezza.',
      'Brevi spiegazioni direttamente sullo schermo (e al passaggio del mouse, sul computer) per le modalità di generazione e i termini delle statistiche.',
      'Se avevi già effettuato l\'accesso, resti connesso.'
    ]
  }
};

function itensDa(versao) {
  const n = NOVIDADES[versao]; if (!n) return null;
  const l = idiomaAtual();
  return n[l] || (l === 'en-GB' ? n['en-US'] : null) || n['pt-BR'];
}

export function mostrarNovidades(versao) {
  const itens = itensDa(versao);
  if (!itens) { aviso(t('v7.update.atualizado', { v: versao })); return; }
  const d = document.createElement('m3e-dialog');
  const cab = document.createElement('div'); cab.slot = 'header';
  cab.innerHTML = '<small style="display:block;font-size:11px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;opacity:.7">' + t('v7.nov.atualizado') + '</small>';
  cab.append(document.createTextNode(String(t('v7.nov.titulo', { v: versao })).replace(/[\p{Extended_Pictographic}️]/gu, '').trim()));
  const ul = document.createElement('ul'); ul.style.cssText = 'margin:0;padding-left:20px;font-size:14px;line-height:1.6';
  itens.forEach(x => { const li = document.createElement('li'); li.style.marginBottom = '8px'; li.textContent = x; ul.appendChild(li); });
  const acoes = document.createElement('div'); acoes.slot = 'actions';
  const b = document.createElement('m3e-button'); b.setAttribute('variant', 'filled');
  const a = document.createElement('m3e-dialog-action'); a.setAttribute('return-value', 'ok'); a.textContent = t('v7.nov.continuar');
  b.appendChild(a); acoes.appendChild(b);
  d.append(cab, ul, acoes);
  (document.querySelector('m3e-theme') || document.body).appendChild(d);
  d.addEventListener('closed', () => d.remove());
  requestAnimationFrame(() => d.show());
}

/** Celular e navegador: mostra uma vez quando a versão muda (no Windows quem avisa é a atualização automática). */
export function verificarNovidades(versao) {
  if (window.lottoUpdater) return;
  let antes = null;
  try { antes = localStorage.getItem('la_ultimo_build_visto'); localStorage.setItem('la_ultimo_build_visto', versao); } catch (e) { return; }
  if (!antes || antes === versao || !NOVIDADES[versao]) return;
  setTimeout(() => mostrarNovidades(versao), 1200);
}
