// Janela "Novidades", igual aos apps 6.2.1: no celular/web aparece quando a versão muda desde a última abertura
// (mesma chave do celular, la_ultimo_build_visto — quem vem da 6.2.1 vê ao abrir a 6.2.2); no app do Windows aparece
// depois da atualização automática (evento 'updated' do Electron, como o _mostrarNovidadesVersao do Desktop).
import { t, idiomaAtual } from './i18n.js';
import { aviso } from './avisos.js';

const NOVIDADES = {
  '7.0.4': {
    'pt-BR': [
      "No computador, todas as páginas têm a barra azul no alto e usam a largura toda da tela.",
      "As listas (bolões, avisos, participantes e jogos) ficam em colunas, com menos rolagem.",
      "No celular, nada muda.",
    ],
    'en-US': [
      "On the computer, every page has the blue bar at the top and uses the full width of the screen.",
      "Lists (pools, alerts, participants, and games) are shown in columns, with less scrolling.",
      "On the phone, nothing changes.",
    ],
    'en-GB': [
      "On the computer, every page has the blue bar at the top and uses the full width of the screen.",
      "Lists (syndicates, alerts, participants and games) are shown in columns, with less scrolling.",
      "On the phone, nothing changes.",
    ],
    'es-ES': [
      "En el ordenador, todas las páginas tienen la barra azul en la parte superior y usan todo el ancho de la pantalla.",
      "Las listas (grupos, avisos, participantes y juegos) se ven en columnas, con menos desplazamiento.",
      "En el móvil no cambia nada.",
    ],
    'it-IT': [
      "Al computer, tutte le pagine hanno la barra blu in alto e usano tutta la larghezza dello schermo.",
      "Gli elenchi (gruppi, avvisi, partecipanti e giocate) sono in colonne, con meno scorrimento.",
      "Sul telefono non cambia nulla.",
    ],
  },
  '7.0.3': {
    'pt-BR': [
      "No computador, a página do bolão usa a largura da tela e ficou mais curta: o comprovante fica embaixo de Sua cota, e as mensagens, embaixo de Pagamento.",
      "Na área do Organizador, os bolões ativos e os inativos ficam separados.",
      "As mensagens do organizador são só para os bolões ativos.",
    ],
    'en-US': [
      "On the computer, the pool page uses the full width of the screen and is shorter: the receipt is below Your share, and the messages are below Payment.",
      "In the Organizer area, active and inactive pools are now separate.",
      "The organizer’s messages are only for active pools.",
    ],
    'en-GB': [
      "On the computer, the syndicate page uses the full width of the screen and is shorter: the receipt is below Your share, and the messages are below Payment.",
      "In the Organiser area, active and inactive syndicates are now separate.",
      "The organiser’s messages are only for active syndicates.",
    ],
    'es-ES': [
      "En el ordenador, la página del grupo usa todo el ancho de la pantalla y es más corta: el comprobante queda debajo de Tu cuota, y los mensajes, debajo de Pago.",
      "En el área del Organizador, los grupos activos y los inactivos quedan separados.",
      "Los mensajes del organizador son solo para los grupos activos.",
    ],
    'it-IT': [
      "Al computer, la pagina del gruppo usa tutta la larghezza dello schermo ed è più corta: la ricevuta è sotto La tua quota e i messaggi sono sotto Pagamento.",
      "Nell’area dell’Organizzatore, i gruppi attivi e quelli inattivi sono separati.",
      "I messaggi dell’organizzatore sono solo per i gruppi attivi.",
    ],
  },
  '7.0.2': {
    'pt-BR': [
      "Na área do Organizador, os bolões ativos e os inativos ficam separados.",
      "As mensagens do organizador são só para os bolões ativos.",
    ],
    'en-US': [
      "In the Organizer area, active and inactive pools are now separate.",
      "The organizer’s messages are only for active pools.",
    ],
    'en-GB': [
      "In the Organiser area, active and inactive syndicates are now separate.",
      "The organiser’s messages are only for active syndicates.",
    ],
    'es-ES': [
      "En el área del Organizador, los grupos activos y los inactivos quedan separados.",
      "Los mensajes del organizador son solo para los grupos activos.",
    ],
    'it-IT': [
      "Nell’area dell’Organizzatore, i gruppi attivi e quelli inattivi sono separati.",
      "I messaggi dell’organizzatore sono solo per i gruppi attivi.",
    ],
  },
  '7.0.1': {
    'pt-BR': [
      "O bilhete enviado já vem com o concurso, a Teimosinha e a Surpresinha preenchidos.",
      "Os símbolos da Caixa mostram quais jogos são Teimosinha ou Surpresinha.",
      "Os jogos ficam sempre na mesma ordem na lista, mesmo depois de avisar os participantes.",
      "Tudo o que chega por notificação fica guardado em Avisos.",
      "O mapa de lotéricas abre onde você está e busca por CEP, cidade ou bairro.",
      "No Windows, o instalador fecha sozinho o aplicativo que estiver aberto.",
    ],
    'en-US': [
      "The ticket you send comes with the draw, the repeat bet and the quick pick already filled in.",
      "Caixa’s symbols show which games are repeat bets or quick picks.",
      "Games always stay in the same order in the list, even after you notify the participants.",
      "Everything that arrives as a notification is kept in Alerts.",
      "The lottery shop map opens where you are and searches by ZIP code, city or neighborhood.",
      "On Windows, the installer closes the app by itself if it is open.",
    ],
    'en-GB': [
      "The ticket you send comes with the draw, the repeat bet and the quick pick already filled in.",
      "Caixa’s symbols show which games are repeat bets or quick picks.",
      "Games always stay in the same order in the list, even after you notify the participants.",
      "Everything that arrives as a notification is kept in Alerts.",
      "The lottery shop map opens where you are and searches by postcode, city or neighbourhood.",
      "On Windows, the installer closes the app by itself if it is open.",
    ],
    'es-ES': [
      "El boleto que envías ya viene con el concurso, la Teimosinha y la Sorpresa rellenados.",
      "Los símbolos de la Caixa muestran qué juegos son Teimosinha o Sorpresa.",
      "Los juegos quedan siempre en el mismo orden en la lista, incluso después de avisar a los participantes.",
      "Todo lo que llega como notificación queda guardado en Avisos.",
      "El mapa de loterías se abre donde estás y busca por CP, ciudad o barrio.",
      "En Windows, el instalador cierra solo la app si está abierta.",
    ],
    'it-IT': [
      "La schedina che invii arriva già con il concorso, la Teimosinha e la Giocata casuale compilati.",
      "I simboli della Caixa mostrano quali giocate sono Teimosinha o Giocata casuale.",
      "Le giocate restano sempre nello stesso ordine nell’elenco, anche dopo aver avvisato i partecipanti.",
      "Tutto ciò che arriva come notifica resta salvato in Avvisi.",
      "La mappa delle ricevitorie si apre dove ti trovi e cerca per CAP, città o quartiere.",
      "Su Windows, il programma di installazione chiude da solo l’app se è aperta.",
    ],
  },
  '7.0.0': {
    'pt-BR': [
      "Documentos do bolão, Regras, ITCMD e manuais com o visual novo do aplicativo.",
      "Manuais com vídeo em cada tópico, nos 5 idiomas.",
      "Manuais, Regras e ITCMD abrem no idioma que você usa no aplicativo.",
      "Os cartões das loterias mostram “Aguardando resultado” na hora do sorteio.",
      "O aviso de pagamento indica a aba certa para enviar o comprovante: Informações.",
    ],
    'en-US': [
      "Pool documents, Operating Rules, ITCMD and manuals with the app’s new look.",
      "Manuals with a video for every topic, in all 5 languages.",
      "Manuals, Operating Rules and ITCMD open in the language you use in the app.",
      "Lottery cards show “Waiting for the result” at draw time.",
      "The payment notice points to the right tab for sending the receipt: Information.",
    ],
    'en-GB': [
      "Syndicate documents, Operating Rules, ITCMD and manuals with the app’s new look.",
      "Manuals with a video for every topic, in all 5 languages.",
      "Manuals, Operating Rules and ITCMD open in the language you use in the app.",
      "Lottery cards show “Waiting for the result” at draw time.",
      "The payment notice points to the right tab for sending the receipt: Information.",
    ],
    'es-ES': [
      "Documentos del grupo, Reglas, ITCMD y manuales con el nuevo diseño de la app.",
      "Manuales con vídeo en cada tema, en los 5 idiomas.",
      "Los manuales, las Reglas y el ITCMD se abren en el idioma que usas en la app.",
      "Las tarjetas de las loterías muestran “Esperando el resultado” a la hora del sorteo.",
      "El aviso de pago indica la pestaña correcta para enviar el comprobante: Información.",
    ],
    'it-IT': [
      "Documenti del gruppo, Regole, ITCMD e manuali con il nuovo aspetto dell’app.",
      "Manuali con un video per ogni argomento, nelle 5 lingue.",
      "Manuali, Regole e ITCMD si aprono nella lingua che usi nell’app.",
      "Le schede delle lotterie mostrano “In attesa del risultato” all’ora dell’estrazione.",
      "L’avviso di pagamento indica la scheda giusta per inviare la ricevuta: Informazioni.",
    ],
  },
  '6.7.2': {
    'pt-BR': [
      "Divisão do prêmio mais clara: Crédito no saldo e Reserva podem ficar em Desligado ou Automático, e o PIX paga obrigatoriamente todo o restante.",
      "O Termo de Constituição e os Termos e Condições mostram só o que está ligado, com os valores do bolão.",
      "Manuais e Regras de Funcionamento atualizados.",
    ],
    'en-US': [
      "Clearer prize split: Credit to balance and Reserve can be Off or Automatic, and PIX always pays everything left over.",
      "The Formation Agreement and the Terms and Conditions show only what is on, with the pool’s values.",
      "Manuals and Operating Rules updated.",
    ],
    'en-GB': [
      "Clearer prize split: Credit to balance and Reserve can be Off or Automatic, and PIX always pays everything left over.",
      "The Formation Agreement and the Terms and Conditions show only what is on, with the syndicate’s values.",
      "Manuals and Operating Rules updated.",
    ],
    'es-ES': [
      "Reparto del premio más claro: Crédito en el saldo y Reserva pueden estar en Desactivado o Automático, y el PIX paga obligatoriamente todo lo demás.",
      "El Acta de constitución y los Términos y Condiciones muestran solo lo activado, con los valores del grupo.",
      "Manuales y Reglas de funcionamiento actualizados.",
    ],
    'it-IT': [
      "Divisione del premio più chiara: Accredito sul saldo e Riserva possono essere Disattivati o Automatici, e il PIX paga sempre tutto il resto.",
      "L’Atto costitutivo e i Termini e condizioni mostrano solo ciò che è attivo, con i valori del gruppo.",
      "Manuali e Regole di funzionamento aggiornati.",
    ],
  },
  '6.7.1': {
    'pt-BR': [
      'Na tela antes do login há um botão para assistir ao vídeo de visão geral do aplicativo.',
      'Vídeo de visão geral em português atualizado.',
      'No aplicativo para Windows, os vídeos voltaram a tocar dentro do próprio app.',
    ],
    'en-US': [
      'The screen before sign-in now has a button to watch the app overview video.',
      'In the Windows app, videos play inside the app again.',
    ],
    'en-GB': [
      'The screen before sign-in now has a button to watch the app overview video.',
      'In the Windows app, videos play inside the app again.',
    ],
    'es-ES': [
      'La pantalla anterior al inicio de sesión tiene un botón para ver el vídeo de presentación de la app.',
      'En la app para Windows, los vídeos vuelven a reproducirse dentro de la app.',
    ],
    'it-IT': [
      'Nella schermata prima dell\'accesso c\'è un pulsante per guardare il video di presentazione dell\'app.',
      'Nell\'app per Windows, i video si riproducono di nuovo all\'interno dell\'app.',
    ],
  },
  '6.7.0': {
    'pt-BR': [
      'Página de apresentação no celular: a barra ficou só com o logo, o globo de idiomas e o Entrar.',
      'Os botões Como funciona e Baixar agora ficam à vista na página, logo abaixo de "Criar minha conta gratuitamente", e abrem em popup.',
    ],
    'en-US': [
      'Welcome page on the phone: the bar now has only the logo, the language globe and Sign in.',
      'The How it works and Download buttons are now visible on the page, right below "Create my free account", and open in a popup.',
    ],
    'en-GB': [
      'Welcome page on the phone: the bar now has only the logo, the language globe and Sign in.',
      'The How it works and Download buttons are now visible on the page, right below "Create my free account", and open in a popup.',
    ],
    'es-ES': [
      'Página de presentación en el móvil: la barra queda solo con el logo, el globo de idiomas y Entrar.',
      'Los botones Cómo funciona y Descargar ahora están a la vista en la página, justo debajo de "Crear mi cuenta gratis", y se abren en una ventana emergente.',
    ],
    'it-IT': [
      'Pagina di presentazione sul telefono: la barra ha solo il logo, il globo delle lingue e Accedi.',
      'I pulsanti Come funziona e Scarica ora sono in vista nella pagina, subito sotto "Crea il mio account gratis", e si aprono in un popup.',
    ],
  },
  '6.6.9': {
    'pt-BR': [
      'Página de apresentação: Como funciona, Loterias e Baixar agora abrem em um popup no centro da tela, sem mexer na página inicial. Fecha no X, com Esc ou tocando fora.',
      'Letras maiores e cartões das loterias mais claros, com os dias de sorteio em etiquetas. O botão Recursos saiu da barra.',
    ],
    'en-US': [
      'Welcome page: How it works, Lotteries and Download now open in a popup in the middle of the screen, without moving the home page. Close it with the X, Esc or by tapping outside.',
      'Larger text and clearer lottery cards, with the draw days as tags. The Features button was removed from the bar.',
    ],
    'en-GB': [
      'Welcome page: How it works, Lotteries and Download now open in a popup in the middle of the screen, without moving the home page. Close it with the X, Esc or by tapping outside.',
      'Larger text and clearer lottery cards, with the draw days as tags. The Features button was removed from the bar.',
    ],
    'es-ES': [
      'Página de presentación: Cómo funciona, Loterías y Descargar ahora se abren en una ventana emergente en el centro de la pantalla, sin mover la página de inicio. Se cierra con la X, con Esc o tocando fuera.',
      'Letras más grandes y tarjetas de las loterías más claras, con los días de sorteo en etiquetas. El botón Recursos salió de la barra.',
    ],
    'it-IT': [
      'Pagina di presentazione: Come funziona, Lotterie e Scarica ora si aprono in un popup al centro dello schermo, senza spostare la pagina iniziale. Si chiude con la X, con Esc o toccando fuori.',
      'Testo più grande e schede delle lotterie più chiare, con i giorni di estrazione in etichette. Il pulsante Funzioni è uscito dalla barra.',
    ],
  },
  '6.6.8': {
    'pt-BR': [
      'Página de apresentação: os botões Como funciona, Loterias e Baixar agora abrem o conteúdo logo abaixo da barra (tocar de novo fecha), com letras maiores e mais fáceis de ler.',
      'O botão Baixar para Windows funciona mesmo quando o GitHub demora a responder.',
    ],
    'en-US': [
      'Welcome page: the How it works, Lotteries and Download buttons now open their content right below the bar (tap again to close), with larger, easier-to-read text.',
      'The Download for Windows button works even when GitHub is slow to respond.',
    ],
    'en-GB': [
      'Welcome page: the How it works, Lotteries and Download buttons now open their content right below the bar (tap again to close), with larger, easier-to-read text.',
      'The Download for Windows button works even when GitHub is slow to respond.',
    ],
    'es-ES': [
      'Página de presentación: los botones Cómo funciona, Loterías y Descargar ahora abren su contenido justo debajo de la barra (tocar de nuevo cierra), con letras más grandes y fáciles de leer.',
      'El botón Descargar para Windows funciona incluso cuando GitHub tarda en responder.',
    ],
    'it-IT': [
      'Pagina di presentazione: i pulsanti Come funziona, Lotterie e Scarica ora aprono il loro contenuto subito sotto la barra (tocca di nuovo per chiudere), con testo più grande e facile da leggere.',
      'Il pulsante Scarica per Windows funziona anche quando GitHub risponde lentamente.',
    ],
  },
  '6.6.7': {
    'pt-BR': [
      'Página de apresentação com três seções novas: Como funciona (três passos), Loterias atendidas (as 11 loterias com os dias de sorteio) e Baixe o aplicativo.',
      'Nova área de downloads: baixe o app para Windows (versão e tamanho sempre atualizados) e veja como instalar no Android e no iPhone.',
    ],
    'en-US': [
      'The welcome page has three new sections: How it works (three steps), Supported lotteries (all 11 lotteries with their draw days) and Get the app.',
      'New downloads area: get the Windows app (version and size always up to date) and see how to install it on Android and iPhone.',
    ],
    'en-GB': [
      'The welcome page has three new sections: How it works (three steps), Supported lotteries (all 11 lotteries with their draw days) and Get the app.',
      'New downloads area: get the Windows app (version and size always up to date) and see how to install it on Android and iPhone.',
    ],
    'es-ES': [
      'La página de presentación tiene tres secciones nuevas: Cómo funciona (tres pasos), Loterías disponibles (las 11 loterías con sus días de sorteo) y Descarga la aplicación.',
      'Nueva área de descargas: descarga la app para Windows (versión y tamaño siempre al día) y mira cómo instalarla en Android y iPhone.',
    ],
    'it-IT': [
      'La pagina di presentazione ha tre nuove sezioni: Come funziona (tre passi), Lotterie disponibili (le 11 lotterie con i giorni di estrazione) e Scarica l\'app.',
      'Nuova area download: scarica l\'app per Windows (versione e dimensione sempre aggiornate) e guarda come installarla su Android e iPhone.',
    ],
  },
  '6.6.6': {
    'pt-BR': [
      'Tabela de ganhadores do Resultado corrigida: os títulos GANHADORES e PRÊMIO não se sobrepõem mais e ficam alinhados à direita.',
      'No celular, o botão Visão geral fica logo abaixo da barra de cima, no canto direito, sob o ícone de idioma.',
      'Manuais do Participante e do Organizador atualizados com as telas novas, em 5 idiomas.',
    ],
    'en-US': [
      'Winners table on the Result screen fixed: the WINNERS and PRIZE headings no longer overlap and are right-aligned.',
      'On the phone, the Overview button now sits just below the top bar, at the right edge, under the language icon.',
      'Participant and Organizer manuals updated with the new screens, in 5 languages.',
    ],
    'en-GB': [
      'Winners table on the Result screen fixed: the WINNERS and PRIZE headings no longer overlap and are right-aligned.',
      'On the phone, the Overview button now sits just below the top bar, at the right edge, under the language icon.',
      'Participant and Organiser manuals updated with the new screens, in 5 languages.',
    ],
    'es-ES': [
      'Tabla de ganadores del Resultado corregida: los títulos GANADORES y PREMIO ya no se superponen y quedan alineados a la derecha.',
      'En el móvil, el botón Visión general queda justo debajo de la barra superior, en el lado derecho, bajo el icono de idioma.',
      'Manuales del Participante y del Organizador actualizados con las pantallas nuevas, en 5 idiomas.',
    ],
    'it-IT': [
      'Tabella dei vincitori del Risultato corretta: i titoli VINCITORI e PREMIO non si sovrappongono più e sono allineati a destra.',
      'Sul telefono, il pulsante Panoramica sta subito sotto la barra in alto, sul lato destro, sotto l\'icona della lingua.',
      'Manuali del Partecipante e dell\'Organizzatore aggiornati con le schermate nuove, in 5 lingue.',
    ],
  },
  '6.6.5': {
    'pt-BR': [
      'Planos PRO: promoção de lançamento por tempo limitado, com descontos maiores no trimestral, semestral e anual (o preço normal aparece riscado). O mensal continua R$ 25,00.',
      'Bilhete de bolão da Caixa: o leitor separa os jogos A, B, C e D e reconhece as cotas. Marque "Este bilhete é uma cota de bolão da Caixa" na revisão: o prêmio e o custo de cada jogo passam a ser a sua fração (ex.: 1 de 25 cotas).',
      'Celular: Planos e idioma no topo de todas as telas, e os botões de ação do bolão e dos participantes em ladrilhos alinhados.',
      'O brilho do botão Jogos Premiados voltou à Página Inicial quando há jogo premiado novo.'
    ],
    'en-US': [
      'PRO plans: a limited-time launch offer with bigger discounts on the quarterly, semiannual and annual plans (the regular price is shown crossed out). Monthly stays R$ 25.00.',
      'Caixa pool tickets: the reader now separates games A, B, C and D and recognizes the shares. Tick "This ticket is a share of a Caixa pool" on the review screen: the prize and the cost of each game become your fraction (e.g. 1 of 25 shares).',
      'Phone: Plans and language at the top of every screen, and the action buttons of the pool and the participants in aligned tiles.',
      'The glow on the Winning Games button is back on the home page when there is a new winning game.'
    ],
    'es-ES': [
      'Planes PRO: promoción de lanzamiento por tiempo limitado, con descuentos mayores en el trimestral, semestral y anual (el precio normal aparece tachado). El mensual sigue en R$ 25,00.',
      'Boleto de peña de Caixa: el lector separa los juegos A, B, C y D y reconoce las cuotas. Marca «Este boleto es una cuota de una peña de Caixa» en la revisión: el premio y el costo de cada juego pasan a ser tu fracción (p. ej., 1 de 25 cuotas).',
      'Móvil: Planes e idioma en la parte superior de todas las pantallas, y los botones de acción de la quiniela y de los participantes en mosaicos alineados.',
      'El brillo del botón Juegos Premiados vuelve a la página de inicio cuando hay un juego premiado nuevo.'
    ],
    'it-IT': [
      'Piani PRO: promozione di lancio a tempo limitato, con sconti maggiori sul trimestrale, semestrale e annuale (il prezzo normale appare barrato). Il mensile resta a R$ 25,00.',
      'Ricevuta del gruppo Caixa: il lettore separa le giocate A, B, C e D e riconosce le quote. Seleziona «Questa ricevuta è una quota di un gruppo Caixa» nella revisione: il premio e il costo di ogni giocata diventano la tua frazione (es. 1 di 25 quote).',
      'Cellulare: Piani e lingua in alto in tutte le schermate, e i pulsanti di azione del gruppo e dei partecipanti in riquadri allineati.',
      'Il bagliore del pulsante Giocate Vincenti è tornato nella pagina iniziale quando c\'è una nuova giocata vincente.'
    ],
  },
  '6.6.4': {
    'pt-BR': [
      'Agenda de sorteios: quando a Caixa antecipa um sorteio (como o de domingo feito no sábado 19/12), ele aparece só no dia em que acontece, sem repetir o domingo.',
      'O "Se ganhar no..." dos jogos do bolão também passa a usar a data oficial do próximo sorteio.',
    ],
    'en-US': [
      'Draw schedule: when the lottery moves a draw earlier (like the Sunday draw held on Saturday, Dec 19), it now shows only on the day it really happens, with no repeated Sunday.',
      'The "If it wins on..." line of the pool games also uses the official date of the next draw now.',
    ],
    'es-ES': [
      'Agenda de sorteos: cuando la lotería adelanta un sorteo (como el del domingo celebrado el sábado 19/12), ahora aparece solo el día en que ocurre, sin repetir el domingo.',
      'El «Si gana el...» de los juegos de la quiniela también usa ahora la fecha oficial del próximo sorteo.',
    ],
    'it-IT': [
      'Agenda delle estrazioni: quando la lotteria anticipa un\'estrazione (come quella della domenica fatta sabato 19/12), ora compare solo nel giorno in cui avviene, senza ripetere la domenica.',
      'Anche il «Se vince di...» dei giochi del pool usa ora la data ufficiale della prossima estrazione.',
    ],
  },
  '6.6.3': {
    'pt-BR': [
      'Agenda semanal de sorteios como na versão anterior: um cartão só, com uma aba para cada dia de sorteio, sem a rolagem de uma lista de dias.',
      'Plano PRO: o pedido de pagamento vale 15 minutos. Passado o prazo sem pagar, ele some da tela e você pode gerar outro.',
      'Foto de perfil: agora é recortada em quadrado mantendo o rosto inteiro dentro do círculo.'
    ],
    'en-US': [
      'Weekly draw schedule as in the previous version: a single card with one tab for each draw day, without scrolling through a list of days.',
      'PRO plan: the payment order is valid for 15 minutes. If it is not paid in time, it disappears from the screen and you can create a new one.',
      'Profile photo: it is now cropped to a square that keeps the whole face inside the circle.'
    ],
    'es-ES': [
      'Agenda semanal de sorteos como en la versión anterior: una sola tarjeta con una pestaña para cada día de sorteo, sin desplazarse por una lista de días.',
      'Plan PRO: el pedido de pago vale 15 minutos. Pasado el plazo sin pagar, desaparece de la pantalla y puedes generar otro.',
      'Foto de perfil: ahora se recorta en cuadrado manteniendo el rostro completo dentro del círculo.'
    ],
    'it-IT': [
      'Agenda settimanale delle estrazioni come nella versione precedente: una sola scheda con una linguetta per ogni giorno di estrazione, senza scorrere un elenco di giorni.',
      'Piano PRO: l\'ordine di pagamento vale 15 minuti. Passato il termine senza pagare, sparisce dalla schermata e puoi crearne un altro.',
      'Foto del profilo: ora viene ritagliata in quadrato mantenendo tutto il viso dentro il cerchio.'
    ]
  },
  '6.6.2': {
    'pt-BR': [
      'Página Inicial: o carrossel do Último resultado abre bem mais rápido. Durante o horário do sorteio, o cartão mostra "Aguardando resultado" e volta ao normal assim que o resultado sai.',
      'Novo botão Convidar: envia o link do app para quem você quer convidar (no computador, copia a mensagem com o link).',
      'Saíram da Página Inicial o botão Atualizar e o texto de resumo; o sinal de jogo vigente agora fica na linha do logo da loteria, no canto direito do cartão.'
    ],
    'en-US': [
      'Home: the Latest result carousel opens much faster. During the draw, the card shows "Waiting for the result" and goes back to normal as soon as the result is out.',
      'New Invite button: sends the app link to the people you want to invite (on a computer, it copies the message with the link).',
      'The Update button and the summary text left the Home; the active-games signal now sits on the lottery logo line, at the right corner of the card.'
    ],
    'es-ES': [
      'Inicio: el carrusel del Último resultado abre mucho más rápido. Durante el horario del sorteo, la tarjeta muestra "Esperando el resultado" y vuelve a la normalidad en cuanto sale el resultado.',
      'Nuevo botón Invitar: envía el enlace de la app a quien quieras invitar (en el ordenador, copia el mensaje con el enlace).',
      'Salieron de Inicio el botón Actualizar y el texto de resumen; la señal de juego vigente ahora está en la línea del logo de la lotería, en la esquina derecha de la tarjeta.'
    ],
    'it-IT': [
      'Home: il carosello dell\'Ultimo risultato si apre molto più in fretta. Durante l\'orario dell\'estrazione, la scheda mostra "In attesa del risultato" e torna normale appena esce il risultato.',
      'Nuovo pulsante Invita: invia il link dell\'app a chi vuoi invitare (sul computer, copia il messaggio con il link).',
      'Dalla Home sono usciti il pulsante Aggiorna e il testo di riepilogo; il segnale di gioco vigente ora sta sulla riga del logo della lotteria, nell\'angolo destro della scheda.'
    ]
  },
  '6.6.1': {
    'pt-BR': [
      'Planos pagos: agora você assina o PRO direto no app, em Planos. O plano Mensal é uma assinatura no cartão; Trimestral, Semestral e Anual são pagamento único (PIX ou cartão) com 5%, 10% e 20% de desconto. Você acompanha o pagamento na própria tela e pode cancelar a assinatura quando quiser: o acesso vale até o fim do período já pago.',
      'Por enquanto o pagamento pelo app vale só para o Brasil; nos outros países o acesso PRO continua sendo liberado pelo administrador.'
    ],
    'en-US': [
      'Paid plans: you can now subscribe to PRO right in the app, under Plans. The Monthly plan is a card subscription; Quarterly, Semiannual and Annual are one-time payments (PIX or card) with 5%, 10% and 20% off. You follow the payment on the same screen and can cancel the subscription any time: access lasts until the end of the period already paid.',
      'For now, paying in the app is only available in Brazil; in other countries PRO access is still granted by the administrator.'
    ],
    'es-ES': [
      'Planes de pago: ahora puedes suscribirte al PRO directamente en la app, en Planes. El plan Mensual es una suscripción con tarjeta; Trimestral, Semestral y Anual son pago único (PIX o tarjeta) con 5 %, 10 % y 20 % de descuento. Sigues el pago en la misma pantalla y puedes cancelar la suscripción cuando quieras: el acceso dura hasta el final del período ya pagado.',
      'Por ahora el pago en la app solo está disponible en Brasil; en otros países el acceso PRO lo sigue concediendo el administrador.'
    ],
    'it-IT': [
      'Piani a pagamento: ora puoi abbonarti al PRO direttamente nell\'app, in Piani. Il piano Mensile è un abbonamento con carta; Trimestrale, Semestrale e Annuale sono pagamenti una tantum (PIX o carta) con il 5%, il 10% e il 20% di sconto. Segui il pagamento nella stessa schermata e puoi annullare l\'abbonamento quando vuoi: l\'accesso dura fino alla fine del periodo già pagato.',
      'Per ora il pagamento nell\'app è disponibile solo in Brasile; negli altri paesi l\'accesso PRO continua a essere concesso dall\'amministratore.'
    ]
  },
  '6.6.0': {
    'pt-BR': [
      'Visual: o trevo de quatro folhas ficou maior e as formas decorativas (trevo, biscoito e flor) agora ficam fixas no fundo da janela, bem afastadas entre si e em tons de azul levemente diferentes, no computador e no celular.'
    ],
    'en-US': [
      'Look: the four-leaf clover is bigger and the decorative shapes (clover, cookie and flower) now stay fixed in the window background, well apart from each other and in slightly different shades of blue, on computer and phone.'
    ],
    'es-ES': [
      'Aspecto: el trébol de cuatro hojas es más grande y las formas decorativas (trébol, galleta y flor) quedan fijas en el fondo de la ventana, bien separadas entre sí y en tonos de azul ligeramente distintos, en el ordenador y en el móvil.'
    ],
    'it-IT': [
      'Aspetto: il quadrifoglio è più grande e le forme decorative (quadrifoglio, biscotto e fiore) restano fisse sullo sfondo della finestra, ben distanziate tra loro e in tonalità di blu leggermente diverse, su computer e telefono.'
    ]
  },
  '6.5.9': {
    'pt-BR': [
      'Visual: um trevo de quatro folhas em azul suave sai do canto superior direito das telas largas (computador e tablet), nos temas claro e escuro.'
    ],
    'en-US': [
      'Look: a soft blue four-leaf clover peeks out from the top right corner of wide screens (computer and tablet), in light and dark themes.'
    ],
    'es-ES': [
      'Aspecto: un trébol de cuatro hojas en azul suave asoma por la esquina superior derecha de las pantallas anchas (ordenador y tableta), en los temas claro y oscuro.'
    ],
    'it-IT': [
      'Aspetto: un quadrifoglio blu tenue spunta dall\'angolo in alto a destra degli schermi larghi (computer e tablet), nei temi chiaro e scuro.'
    ]
  },
  '6.5.8': {
    'pt-BR': [
      'Visual: formas decorativas em tons de azul (biscoito, flor e sol) como fundo dos cartões e da página, nos temas claro e escuro.',
      'Prêmio estimado e Cash Value da Powerball e da Mega Millions voltam a se atualizar sozinhos, e também ao tocar em "Atualizar".'
    ],
    'en-US': [
      'Look: decorative blue shapes (cookie, flower and sun) as the background of cards and pages, in light and dark themes.',
      'Estimated prize and Cash Value for Powerball and Mega Millions update on their own again, and also when you tap "Update".'
    ],
    'es-ES': [
      'Aspecto: formas decorativas en tonos azules (galleta, flor y sol) como fondo de las tarjetas y de la página, en los temas claro y oscuro.',
      'El premio estimado y el Cash Value de Powerball y Mega Millions vuelven a actualizarse solos, y también al tocar "Actualizar".'
    ],
    'it-IT': [
      'Aspetto: forme decorative in tonalità di blu (biscotto, fiore e sole) come sfondo delle schede e della pagina, nei temi chiaro e scuro.',
      'Il premio stimato e il Cash Value di Powerball e Mega Millions tornano ad aggiornarsi da soli, e anche toccando "Aggiorna".'
    ]
  },
  '6.5.7': {
    'pt-BR': [
      'Planos: depois de entrar, o atalho "Planos" fica sempre à mão (no topo, no computador, e no menu "Mais", no celular). Mostra o seu plano, os dias que faltam do teste gratuito e, em breve, a troca de plano pelo app.',
      'E-mails: nova senha, confirmação de cadastro e reenvio agora funcionam pelo nosso e-mail (suporte@lottoanalytics.com.br). Se o envio falhar, o app mostra uma mensagem clara em vez de um erro técnico.'
    ],
    'en-US': [
      'Plans: after signing in, the "Plans" shortcut is always at hand (at the top on computer, and in the "More" menu on phone). It shows your plan, the days left in your free trial and, soon, plan changes in the app.',
      'E-mails: new password, sign-up confirmation and resend now go through our own e-mail (suporte@lottoanalytics.com.br). If sending fails, the app shows a clear message instead of a technical error.'
    ],
    'es-ES': [
      'Planes: después de entrar, el acceso "Planes" queda siempre a mano (arriba en el ordenador y en el menú "Más" en el móvil). Muestra tu plan, los días que faltan de la prueba gratuita y, pronto, el cambio de plan desde la app.',
      'Correos: la nueva contraseña, la confirmación de registro y el reenvío ahora salen de nuestro correo (suporte@lottoanalytics.com.br). Si el envío falla, la app muestra un mensaje claro en lugar de un error técnico.'
    ],
    'it-IT': [
      'Piani: dopo l\'accesso, la scorciatoia "Piani" è sempre a portata di mano (in alto sul computer e nel menu "Altro" sul telefono). Mostra il tuo piano, i giorni che mancano alla prova gratuita e, presto, il cambio di piano dall\'app.',
      'Email: nuova password, conferma della registrazione e reinvio ora passano dalla nostra email (suporte@lottoanalytics.com.br). Se l\'invio fallisce, l\'app mostra un messaggio chiaro invece di un errore tecnico.'
    ]
  },
  '6.5.6': {
    'pt-BR': [
      'Powerball, Mega Millions e +Milionária: no "Último resultado" da Página Inicial, as bolas, o nome (POWERBALL, MEGA BALL ou TREVO) e a bola extra ou os trevos ficam sempre na mesma linha. As bolas se ajustam à largura da tela.',
      'Loterias dos EUA: o "Último resultado" da Página Inicial agora mostra também o Multiplicador e o Cash Value.'
    ],
    'en-US': [
      'Powerball, Mega Millions and +Milionária: in the Home "Latest result", the balls, the name (POWERBALL, MEGA BALL or CLOVER) and the extra ball or clovers always stay on the same line. The balls adjust to the screen width.',
      'US lotteries: the Home "Latest result" now also shows the Multiplier and the Cash Value.'
    ],
    'en-GB': [
      'Powerball, Mega Millions and +Milionária: in the Home "Latest result", the balls, the name (POWERBALL, MEGA BALL or CLOVER) and the extra ball or clovers always stay on the same line. The balls adjust to the screen width.',
      'US lotteries: the Home "Latest result" now also shows the Multiplier and the Cash Value.'
    ],
    'es-ES': [
      'Powerball, Mega Millions y +Milionária: en el "Último resultado" de Inicio, las bolas, el nombre (POWERBALL, MEGA BALL o TRÉBOL) y la bola extra o los tréboles quedan siempre en la misma línea. Las bolas se ajustan al ancho de la pantalla.',
      'Loterías de EE. UU.: el "Último resultado" de Inicio ahora muestra también el Multiplicador y el Cash Value.'
    ],
    'it-IT': [
      'Powerball, Mega Millions e +Milionária: nell\'"Ultimo risultato" della Home, le palline, il nome (POWERBALL, MEGA BALL o QUADRIFOGLIO) e la palla extra o i quadrifogli restano sempre sulla stessa riga. Le palline si adattano alla larghezza dello schermo.',
      'Lotterie USA: l\'"Ultimo risultato" della Home ora mostra anche il Moltiplicatore e il Cash Value.'
    ],
  },
  '6.5.5': {
    'pt-BR': [
      'Página Inicial: o "Último resultado" agora passa pelo último resultado de cada uma das 11 loterias, do mais recente para o mais antigo.',
      'Dupla Sena: o 1º e o 2º sorteio aparecem no "Último resultado", cada um numa linha, com os seus números. As bolas se ajustam à largura da tela.',
      'A bola extra (Powerball e Mega Millions) e o trevo (+Milionária) voltaram a ter cor própria, como na versão anterior (ciano e verde), com o nome ao lado: TREVO, POWERBALL ou MEGA BALL.'
    ],
    'en-US': [
      'Home: "Latest result" now goes through the latest result of each of the 11 lotteries, from the most recent to the oldest.',
      'Dupla Sena: the 1st and 2nd draws now appear in "Latest result", each on its own line with its numbers. The balls adjust to the screen width.',
      'The extra ball (Powerball and Mega Millions) and the clover (+Milionária) have their own colors again, as in the previous version (cyan and green), with the name beside them: CLOVER, POWERBALL or MEGA BALL.'
    ],
    'en-GB': [
      'Home: "Latest result" now goes through the latest result of each of the 11 lotteries, from the most recent to the oldest.',
      'Dupla Sena: the 1st and 2nd draws now appear in "Latest result", each on its own line with its numbers. The balls adjust to the screen width.',
      'The extra ball (Powerball and Mega Millions) and the clover (+Milionária) have their own colours again, as in the previous version (cyan and green), with the name beside them: CLOVER, POWERBALL or MEGA BALL.'
    ],
    'es-ES': [
      'Inicio: el "Último resultado" ahora recorre el último resultado de cada una de las 11 loterías, del más reciente al más antiguo.',
      'Dupla Sena: el 1.º y el 2.º sorteo aparecen en el "Último resultado", cada uno en una línea con sus números. Las bolas se ajustan al ancho de la pantalla.',
      'La bola extra (Powerball y Mega Millions) y el trébol (+Milionária) vuelven a tener color propio, como en la versión anterior (cian y verde), con el nombre al lado: TRÉBOL, POWERBALL o MEGA BALL.'
    ],
    'it-IT': [
      'Home: l\'"Ultimo risultato" ora scorre l\'ultimo risultato di ciascuna delle 11 lotterie, dal più recente al più vecchio.',
      'Dupla Sena: la 1ª e la 2ª estrazione compaiono nell\'"Ultimo risultato", ciascuna su una riga con i suoi numeri. Le palline si adattano alla larghezza dello schermo.',
      'La palla extra (Powerball e Mega Millions) e il quadrifoglio (+Milionária) hanno di nuovo un colore proprio, come nella versione precedente (ciano e verde), con il nome accanto: QUADRIFOGLIO, POWERBALL o MEGA BALL.'
    ],
  },
  '6.5.4': {
    'pt-BR': [
      'Página Inicial: o "Último resultado" agora mostra todos os resultados do dia, um de cada vez, trocando sozinho a cada 7 segundos. Ele para quando você passa o mouse ou toca, e há botão de pausar e bolinhas para ir direto a um resultado.',
      'Página Inicial: os botões (Gerar Jogos, Atualizar resultados, Jogos Premiados, Agenda de sorteios e Lotéricas próximas) ficaram todos no alto, e o novo quadro junta os prêmios de loterias recebidos com os bolões ativos no aplicativo (de todos os organizadores).',
      'O prêmio estimado das próximas loterias deixou a Página Inicial e continua em Bolões; a lista dos seus bolões ativos também fica só em Bolões.',
      'No celular, o botão Sair agora aparece direto no menu Mais.',
      'Comparar Motores (Qualidade) passa a respeitar a base "só sorteios especiais" (como na versão anterior).'
    ],
    'en-US': [
      'Home: "Latest result" now shows all of today\'s results, one at a time, changing by itself every 7 seconds. It stops while you hover or touch it, and there are a pause button and dots to jump straight to a result.',
      'Home: the buttons (Generate Games, Update results, Winning Games, Draw schedule and Nearby lottery shops) are now all at the top, and the new panel combines lottery prizes received with the active pools in the app (from all organizers).',
      'The estimated prize of the upcoming lotteries left the Home screen and remains in Pools; the list of your active pools is also only in Pools.',
      'On the phone, the Sign out button now appears directly in the More menu.',
      'Compare Engines (Quality) now respects the "special draws only" base (as in the previous version).'
    ],
    'en-GB': [
      'Home: "Latest result" now shows all of today\'s results, one at a time, changing by itself every 7 seconds. It stops while you hover or touch it, and there are a pause button and dots to jump straight to a result.',
      'Home: the buttons (Generate Games, Update results, Winning Games, Draw schedule and Nearby lottery shops) are now all at the top, and the new panel combines lottery prizes received with the active syndicates in the app (from all organisers).',
      'The estimated prize of the upcoming lotteries left the Home screen and remains in Syndicates; the list of your active syndicates is also only in Syndicates.',
      'On the phone, the Sign out button now appears directly in the More menu.',
      'Compare Engines (Quality) now respects the "special draws only" base (as in the previous version).'
    ],
    'es-ES': [
      'Inicio: el "Último resultado" ahora muestra todos los resultados del día, uno por vez, cambiando solo cada 7 segundos. Se detiene al pasar el ratón o tocarlo, y hay un botón de pausa y puntos para ir directo a un resultado.',
      'Inicio: los botones (Generar Juegos, Actualizar resultados, Juegos Premiados, Agenda de sorteos y Loterías cercanas) quedaron todos arriba, y el nuevo cuadro reúne los premios de loterías recibidos con los grupos activos en la aplicación (de todos los organizadores).',
      'El premio estimado de las próximas loterías salió de Inicio y sigue en Grupos; la lista de tus grupos activos también queda solo en Grupos.',
      'En el móvil, el botón Salir ahora aparece directo en el menú Más.',
      'Comparar Motores (Calidad) ahora respeta la base "solo sorteos especiales" (como en la versión anterior).'
    ],
    'it-IT': [
      'Home: l\'"Ultimo risultato" ora mostra tutti i risultati del giorno, uno alla volta, cambiando da solo ogni 7 secondi. Si ferma quando passi il mouse o tocchi, e ci sono un pulsante di pausa e dei puntini per andare subito a un risultato.',
      'Home: i pulsanti (Genera Giochi, Aggiorna risultati, Giochi Vincenti, Calendario delle estrazioni e Ricevitorie vicine) sono ora tutti in alto, e il nuovo riquadro unisce i premi delle lotterie ricevuti con i gruppi attivi nell\'app (di tutti gli organizzatori).',
      'Il premio stimato delle prossime lotterie ha lasciato la Home e resta in Gruppi; anche l\'elenco dei tuoi gruppi attivi è solo in Gruppi.',
      'Sul telefono, il pulsante Esci ora compare direttamente nel menu Altro.',
      'Confronta Motori (Qualità) ora rispetta la base "solo estrazioni speciali" (come nella versione precedente).'
    ],
  },
  '6.5.3': {
    'pt-BR': ['No quadro de prêmios estimados, o sinal de jogo vigente voltou ao canto inferior direito de cada cartão (como na versão anterior) e não fica mais ao lado da logo da loteria.'],
    'en-US': ['In the estimated prizes panel, the active-games marker is back in the bottom right corner of each card (as in the previous version) instead of next to the lottery logo.'],
    'en-GB': ['In the estimated prizes panel, the active-games marker is back in the bottom right corner of each card (as in the previous version) instead of next to the lottery logo.'],
    'es-ES': ['En el panel de premios estimados, la señal de juego vigente vuelve a la esquina inferior derecha de cada tarjeta (como en la versión anterior) y ya no queda junto al logo de la lotería.'],
    'it-IT': ['Nel riquadro dei premi stimati, il segnale di giocata attiva è tornato nell\'angolo in basso a destra di ogni scheda (come nella versione precedente) e non sta più accanto al logo della lotteria.'],
  },
  '6.5.2': {
    'pt-BR': ['Na Página Inicial, os avisos recentes voltaram a mostrar a data e a hora (apareciam como "Invalid Date").', 'Em "Meus bolões ativos", o nome do bolão agora ocupa até 2 linhas e não fica mais cortado ("Mega ...").'],
    'en-US': ['On the Home page, recent notices show their date and time again (they appeared as "Invalid Date").', 'In "My active pools", the pool name now uses up to 2 lines and is no longer cut off.'],
    'en-GB': ['On the Home page, recent notices show their date and time again (they appeared as "Invalid Date").', 'In "My active syndicates", the syndicate name now uses up to 2 lines and is no longer cut off.'],
    'es-ES': ['En la página de inicio, los avisos recientes vuelven a mostrar la fecha y la hora (aparecían como "Invalid Date").', 'En "Mis grupos activos", el nombre del grupo ahora usa hasta 2 líneas y ya no se corta.'],
    'it-IT': ['Nella pagina iniziale, gli avvisi recenti mostrano di nuovo data e ora (comparivano come "Invalid Date").', 'In "I miei gruppi attivi", il nome del gruppo ora usa fino a 2 righe e non viene più tagliato.'],
  },
  '6.5.1': {
    'pt-BR': ['Aba Jogos como antes: o concurso que já saiu vai para "Concursos finalizados", com as dezenas acertadas em dourado e o número de acertos escrito; a teimosinha mostra só os concursos ainda ativos.', 'Voltou a base "só sorteios especiais" no Gerar Jogos (Mega da Virada, Quina de São João, Lotofácil da Independência e Dupla Sena de Páscoa).', 'No app do Windows, os logos do app e das loterias voltaram a aparecer.', 'O nome do bolão usa a largura toda do cartão e a quantidade de jogos fica no canto superior direito de cada loteria.'],
    'en-US': ['Games tab as before: a draw that has already happened moves to "Finished draws", with the matched numbers in gold and the number of matches written out; the multi-draw shows only the draws still open.', 'The "special draws only" base is back in Generate Games (Mega da Virada, Quina de São João, Lotofácil da Independência and Dupla Sena de Páscoa).', 'In the Windows app, the app logo and the lottery logos show up again.', 'The pool name uses the full width of the card and the number of games sits in the top right corner of each lottery.'],
    'es-ES': ['Pestaña Juegos como antes: el sorteo que ya salió pasa a "Sorteos finalizados", con los números acertados en dorado y la cantidad de aciertos escrita; la teimosinha muestra solo los sorteos aún activos.', 'Volvió la base "solo sorteos especiales" en Generar Juegos (Mega da Virada, Quina de São João, Lotofácil da Independência y Dupla Sena de Páscoa).', 'En la app de Windows, los logos de la app y de las loterías vuelven a aparecer.', 'El nombre del grupo usa todo el ancho de la tarjeta y la cantidad de juegos queda en la esquina superior derecha de cada lotería.'],
    'it-IT': ['Scheda Giochi come prima: l\'estrazione già avvenuta passa a "Estrazioni concluse", con i numeri indovinati in oro e il numero di punti scritto; la teimosinha mostra solo le estrazioni ancora aperte.', 'È tornata la base "solo estrazioni speciali" in Genera Giochi (Mega da Virada, Quina de São João, Lotofácil da Independência e Dupla Sena de Páscoa).', 'Nell\'app per Windows, i loghi dell\'app e delle lotterie tornano a comparire.', 'Il nome del gruppo usa tutta la larghezza della scheda e il numero di giochi sta nell\'angolo in alto a destra di ogni lotteria.'],
  },
  '6.5.0': {
    'pt-BR': ['Visual novo em todo o app: menu lateral escuro no computador, barras de cima e de baixo no celular, cartões e botões redesenhados e o logo oficial de cada loteria.', 'Tema claro, escuro ou automático, à sua escolha no Perfil.', 'Telas de Criar conta, Esqueci a senha e Nova senha refeitas; a senha nova precisa ter pelo menos 8 caracteres, com letras e números, e o cadastro pede o aceite dos Termos de Uso e das Regras de Funcionamento.', 'Bolão com Informações e Financeiro em duas colunas; Agenda, Histórico, Resultado e Perfil renovados.', 'Cadastro por país: brasileiros informam o CPF; nos outros países escolhem o documento do próprio país (ou o CPF) e, nos EUA, o estado. O app é liberado somente para maiores de 18 anos, por isso a data de nascimento passou a ser pedida no cadastro.'],
    'en-US': ['New look across the app: dark side menu on computer, top and bottom bars on phone, redesigned cards and buttons and the official logo of each lottery.', 'Light, dark or automatic theme, your choice in Profile.', 'Create account, Forgot password and New password screens redone; the new password needs at least 8 characters with letters and numbers, and sign-up asks you to accept the Terms of Use and the Operating Rules.', 'Pool with Information and Financial in two columns; Schedule, History, Result and Profile renewed.', 'Sign-up by country: Brazilians enter their CPF; in other countries you pick a document from your own country (or a CPF) and, in the US, your state. The app is only for people aged 18 or over, so sign-up now asks for your date of birth.'],
    'es-ES': ['Nuevo aspecto en toda la app: menú lateral oscuro en el ordenador, barras superior e inferior en el móvil, tarjetas y botones rediseñados y el logo oficial de cada lotería.', 'Tema claro, oscuro o automático, a tu elección en Perfil.', 'Pantallas de Crear cuenta, Olvidé mi contraseña y Nueva contraseña rehechas; la nueva contraseña necesita al menos 8 caracteres con letras y números, y el registro pide aceptar los Términos de uso y las Reglas de funcionamiento.', 'Grupo con Información y Financiero en dos columnas; Agenda, Historial, Resultado y Perfil renovados.', 'Registro por país: los brasileños informan el CPF; en los demás países eliges un documento de tu propio país (o el CPF) y, en EE. UU., el estado. La app es solo para mayores de 18 años, por eso el registro ahora pide la fecha de nacimiento.'],
    'it-IT': ['Nuovo aspetto in tutta l\'app: menu laterale scuro sul computer, barre in alto e in basso sul telefono, schede e pulsanti ridisegnati e il logo ufficiale di ogni lotteria.', 'Tema chiaro, scuro o automatico, a tua scelta nel Profilo.', 'Schermate Crea account, Password dimenticata e Nuova password rifatte; la nuova password deve avere almeno 8 caratteri con lettere e numeri, e la registrazione richiede di accettare i Termini di utilizzo e le Regole di funzionamento.', 'Gruppo con Informazioni e Finanziario su due colonne; Agenda, Cronologia, Risultato e Profilo rinnovati.', 'Registrazione per paese: i brasiliani indicano il CPF; negli altri paesi scegli un documento del tuo paese (o il CPF) e, negli USA, lo stato. L\'app è riservata ai maggiorenni, quindi la registrazione ora chiede la data di nascita.'],
  },
  '6.4.2': {
    'pt-BR': ['Os e-mails de confirmação do cadastro e de troca de senha agora chegam no idioma do app.'],
    'en-US': ['The sign-up confirmation and password change e-mails now arrive in the app language.'],
    'es-ES': ['Los correos de confirmación del registro y de cambio de contraseña ahora llegan en el idioma de la app.'],
    'it-IT': ['Le email di conferma della registrazione e di cambio password ora arrivano nella lingua dell\'app.'],
  },
  '6.4.1': {
    'pt-BR': ['Cadastro com confirmação por e-mail e troca de senha por e-mail: em Esqueci minha senha, você recebe um link para escolher a senha nova.', 'O e-mail de suporte, suporte@lottoanalytics.com.br, agora aparece na tela de entrar e no Perfil.'],
    'en-US': ['Sign-up with e-mail confirmation and password change by e-mail: under Forgot my password, you receive a link to choose a new one.', 'The support e-mail, suporte@lottoanalytics.com.br, now appears on the sign-in screen and in Profile.'],
    'es-ES': ['Registro con confirmación por correo y cambio de contraseña por correo: en Olvidé mi contraseña, recibes un enlace para elegir una nueva.', 'El correo de soporte, suporte@lottoanalytics.com.br, ahora aparece en la pantalla de ingreso y en el Perfil.'],
    'it-IT': ['Registrazione con conferma via email e cambio password via email: in Ho dimenticato la password ricevi un link per sceglierne una nuova.', 'L\'email di assistenza, suporte@lottoanalytics.com.br, ora compare nella schermata di accesso e nel Profilo.'],
  },
  '6.4.0': {
    'pt-BR': ['O LottoAnalytics agora fica em lottoanalytics.com.br.', 'O aviso de Jogos Premiados ao abrir o app passou a conferir só os jogos salvos feitos para o concurso sorteado; jogos guardados sem concurso não geram mais aviso.'],
    'en-US': ['LottoAnalytics now lives at lottoanalytics.com.br.', 'The Winning Games notice shown when the app opens now only checks saved games made for the drawn contest; games saved without a contest no longer trigger it.'],
    'es-ES': ['LottoAnalytics ahora está en lottoanalytics.com.br.', 'El aviso de Juegos premiados al abrir la app ahora solo revisa los juegos guardados para el concurso sorteado; los juegos guardados sin concurso ya no lo activan.'],
    'it-IT': ['LottoAnalytics ora si trova su lottoanalytics.com.br.', 'L\'avviso di Giocate vincenti all\'apertura dell\'app ora controlla solo le giocate salvate per il concorso estratto; le giocate salvate senza concorso non lo attivano più.'],
  },
  '6.3.9': {
    'pt-BR': ['Os documentos Regras de Funcionamento e ITCMD e rateio de prêmios voltaram a abrir normalmente dentro do app.'],
    'en-US': ['The Operating Rules and ITCMD and prize split documents open normally again inside the app.'],
    'es-ES': ['Los documentos Reglas de funcionamiento e ITCMD y reparto de premios vuelven a abrirse con normalidad dentro de la app.'],
    'it-IT': ['I documenti Regole di funzionamento e ITCMD e ripartizione dei premi si aprono di nuovo normalmente nell\'app.'],
  },
  '6.3.8': {
    'pt-BR': ['No computador, o app abre numa escala 15% menor, e a página inicial cabe na tela sem rolar.', 'A lista de senhas do navegador só abre depois de tocar em Entrar, e não mais a cada visita ao site.'],
    'en-US': ['On computer, the app now opens at a 15% smaller scale, and the home page fits the screen without scrolling.', 'The browser password list only opens after you tap Sign in, no longer on every visit to the site.'],
    'es-ES': ['En el ordenador, la app abre con una escala 15% menor y la página de inicio cabe en la pantalla sin desplazarse.', 'La lista de contraseñas del navegador solo se abre después de tocar Ingresar, y ya no en cada visita al sitio.'],
    'it-IT': ['Sul computer, l\'app si apre con una scala più piccola del 15% e la pagina iniziale entra nello schermo senza scorrere.', 'L\'elenco delle password del browser si apre solo dopo aver toccato Accedi, e non più a ogni visita al sito.'],
  },
  '6.3.7': {
    'pt-BR': ['A tela de entrada no computador e na web ganhou a foto das bolas douradas, com o botão Criar conta gratuita sobre ela.'],
    'en-US': ['The sign-in screen on computer and web now has the golden balls photo, with the Create free account button over it.'],
    'es-ES': ['La pantalla de entrada en ordenador y web ahora tiene la foto de las bolas doradas, con el botón Crear cuenta gratuita encima.'],
    'it-IT': ['La schermata di accesso su computer e web ora ha la foto delle palline dorate, con il pulsante Crea account gratuito sopra.'],
  },
  '6.3.6': {
    'pt-BR': ['Nova tela de entrada no computador e na web: tudo cabe na janela, sem rolagem, com a imagem das bolas e os botões Criar conta gratuita e Entrar.', 'O tema claro passa a ser o padrão do app.'],
    'en-US': ['New sign-in screen on computer and web: everything fits the window with no scrolling, with the balls image and the Create free account and Sign in buttons.', 'The light theme is now the app default.'],
    'es-ES': ['Nueva pantalla de entrada en ordenador y web: todo cabe en la ventana, sin desplazamiento, con la imagen de las bolas y los botones Crear cuenta gratuita e Ingresar.', 'El tema claro pasa a ser el predeterminado de la app.'],
    'it-IT': ['Nuova schermata di accesso su computer e web: tutto entra nella finestra, senza scorrimento, con l\'immagine delle palline e i pulsanti Crea account gratuito e Accedi.', 'Il tema chiaro diventa quello predefinito dell\'app.'],
  },
  '6.3.5': {
    'pt-BR': ['Nova tela de entrada no computador e na web, com o teste gratuito de 30 dias.', 'Convite pelo WhatsApp com o link para instalar o app.', 'Todas as listas de opções seguem o visual do app.', 'Trilha de navegação com as últimas 4 telas.', 'O aviso aos participantes traz loterias, concursos e os jogos adicionados.', 'Compliance: excluir jogo, bilhete ou rodada exige motivo, todos os participantes são avisados e fica o registro "Jogos excluídos".', 'Concursos especiais: cartão do especial do início das vendas até a apuração.'],
    'en-US': ['New sign-in screen on computer and web, with the free 30-day trial.', 'WhatsApp invite with the link to install the app.', 'All option lists follow the app look.', 'Navigation trail with the last 4 screens.', 'The notice to participants lists lotteries, draws and the games added.', 'Compliance: deleting a game, ticket or round requires a reason, all participants are notified and the "Deleted games" record is kept.', 'Special draws: the special card shows from the start of sales until the draw.'],
    'es-ES': ['Nueva pantalla de entrada en ordenador y web, con la prueba gratuita de 30 días.', 'Invitación por WhatsApp con el enlace para instalar la app.', 'Todas las listas de opciones siguen el diseño de la app.', 'Ruta de navegación con las últimas 4 pantallas.', 'El aviso a los participantes trae loterías, sorteos y los juegos agregados.', 'Compliance: eliminar un juego, boleto o ronda exige motivo, todos los participantes son avisados y queda el registro "Juegos eliminados".', 'Sorteos especiales: la tarjeta del especial aparece desde el inicio de las ventas hasta el sorteo.'],
    'it-IT': ['Nuova schermata di accesso su computer e web, con la prova gratuita di 30 giorni.', 'Invito su WhatsApp con il link per installare l\'app.', 'Tutti gli elenchi di opzioni seguono lo stile dell\'app.', 'Percorso di navigazione con le ultime 4 schermate.', 'L\'avviso ai partecipanti riporta lotterie, concorsi e le giocate aggiunte.', 'Compliance: eliminare una giocata, un biglietto o un turno richiede un motivo, tutti i partecipanti vengono avvisati e resta il registro "Giocate eliminate".', 'Estrazioni speciali: la scheda dello speciale compare dall\'inizio delle vendite fino all\'estrazione.'],
  },
  '6.3.4': {
    'pt-BR': ['O app abre mais leve: cada tela é baixada só quando você a usa.', 'A tela de Bolões consulta o servidor 5 vezes em vez de 25, e o login ficou mais rápido.'],
    'en-US': ['The app opens lighter: each screen is downloaded only when you use it.', 'The Pools screen queries the server 5 times instead of 25, and signing in is faster.'],
    'es-ES': ['La app abre más ligera: cada pantalla se descarga solo cuando la usas.', 'La pantalla de Grupos consulta el servidor 5 veces en lugar de 25, y el ingreso es más rápido.'],
    'it-IT': ['L\'app si apre più leggera: ogni schermata viene scaricata solo quando la usi.', 'La schermata Gruppi interroga il server 5 volte invece di 25, e l\'accesso è più veloce.'],
  },
  '6.3.3': {
    'pt-BR': ['Teimosinha na aba Jogos: o jogo aparece inteiro, com todos os concursos (o que já saiu fica marcado como finalizado) e o total certo, por exemplo 2 ou 3 concursos.', 'No Windows, o aviso de atualização pronta agora fica fixo na tela com o botão "Instalar e reiniciar", em vez de sumir sozinho.'],
    'en-US': ['Teimosinha in the Games tab: the game shows in full, with every contest (already drawn ones are marked finished) and the right total, for example 2 or 3 contests.', 'On Windows, the "update ready" notice now stays on screen with the "Install and restart" button instead of disappearing.'],
    'es-ES': ['Teimosinha en la pestaña Juegos: el juego aparece completo, con todos los sorteos (los ya realizados quedan marcados como finalizados) y el total correcto, por ejemplo 2 o 3 sorteos.', 'En Windows, el aviso de actualización lista ahora queda fijo en la pantalla con el botón "Instalar y reiniciar", en lugar de desaparecer.'],
    'it-IT': ['Teimosinha nella scheda Giocate: la giocata compare intera, con tutti i concorsi (quelli già estratti sono segnati come conclusi) e il totale giusto, per esempio 2 o 3 concorsi.', 'Su Windows, l\'avviso di aggiornamento pronto resta fisso sullo schermo con il pulsante "Installa e riavvia", invece di sparire.'],
  },
  '6.3.2': {
    'pt-BR': ['Quem organiza o bolão já vê os jogos vinculados na aba Jogos mesmo antes de ativar o bolão.', 'O selo "Aguardando bilhete" agora aparece abaixo dos números do jogo.'],
    'en-US': ['Pool organizers can now see the linked games in the Games tab even before the pool is activated.', 'The "Awaiting ticket" tag now shows below the game numbers.'],
    'es-ES': ['Quien organiza el grupo ya ve los juegos vinculados en la pestaña Juegos incluso antes de activar el grupo.', 'La etiqueta "Esperando boleto" ahora aparece debajo de los números del juego.'],
    'it-IT': ['Chi organizza il gruppo vede le giocate collegate nella scheda Giocate anche prima di attivare il gruppo.', 'L\'etichetta "In attesa del biglietto" ora compare sotto i numeri della giocata.'],
  },
  '6.3.1': {
    'pt-BR': ['Os manuais voltaram a abrir no celular e no navegador (ficavam em branco) e mostram a versão atual do app.', 'Jogos vinculados sem bilhete aparecem na aba Jogos como "Aguardando bilhete".', 'Bolão de sorteio especial (ex.: Mega da Virada): os jogos e palpites entram com o número e a data do concurso especial.', 'Locais premiados: novos filtros "Bolão" e "Teimosinha".', 'Com a biometria ligada, depois de 30 minutos sem uso só aparece a digital/Face ID; o e-mail e a senha surgem se ela falhar 2 vezes.', 'Prêmio → Saldo e Transferir saldo agora também abrem pelo celular, na aba Financeiro do bolão.'],
    'en-US': ['The manuals open again on phones and in the browser (they were blank) and show the current app version.', 'Games linked without a ticket show in the Games tab as "Awaiting ticket".', 'Special-draw pools (e.g. Mega da Virada): games and guesses go in with the special contest number and date.', 'Prize locations: new "Pool" and "Teimosinha" filters.', 'With biometrics on, after 30 minutes of inactivity only the fingerprint/Face ID shows; e-mail and password appear if it fails twice.', 'Prize → Balance and Transfer balance now also open on phones, from the pool Finance tab.'],
    'es-ES': ['Los manuales vuelven a abrirse en el móvil y en el navegador (salían en blanco) y muestran la versión actual de la app.', 'Los juegos vinculados sin boleto aparecen en la pestaña Juegos como "Esperando boleto".', 'Grupo de sorteo especial (ej.: Mega da Virada): los juegos y jugadas entran con el número y la fecha del sorteo especial.', 'Lugares premiados: nuevos filtros "Grupo" y "Teimosinha".', 'Con la biometría activada, tras 30 minutos sin uso solo aparece la huella/Face ID; el correo y la contraseña aparecen si falla 2 veces.', 'Premio → Saldo y Transferir saldo ahora también se abren en el móvil, desde la pestaña Finanzas del grupo.'],
    'it-IT': ['I manuali si aprono di nuovo su cellulare e browser (restavano bianchi) e mostrano la versione attuale dell\'app.', 'Le giocate collegate senza biglietto compaiono nella scheda Giocate come "In attesa del biglietto".', 'Gruppo di estrazione speciale (es.: Mega da Virada): giocate e proposte entrano con numero e data del concorso speciale.', 'Luoghi premiati: nuovi filtri "Cassa comune" e "Teimosinha".', 'Con la biometria attiva, dopo 30 minuti di inattività compare solo l\'impronta/Face ID; e-mail e password compaiono se fallisce 2 volte.', 'Premio → Saldo e Trasferisci saldo ora si aprono anche sul cellulare, dalla scheda Finanze del gruppo.'],
  },
  '6.3.0': {
    'pt-BR': ['Manuais novos do Participante e do Organizador, com as telas atuais, em português, inglês, espanhol e italiano (botão Manual).', 'Trocar o idioma agora muda a tela na hora.', 'O quadro "Prêmios de Loterias Recebidos" ganhou visual novo.', 'No celular, o Gerar Jogos aparece no painel do bolão e no painel do Organizador.', 'Inglês britânico com "syndicate", e os prêmios das loterias dos EUA aparecem no seu idioma.'],
    'en-US': ['New Participant and Organizer manuals, with the current screens, in Portuguese, English, Spanish and Italian (Manual button).', 'Changing the language now updates the screen instantly.', 'The "Lottery Prizes Received" panel has a new look.', 'On phones, Generate Games now appears in the pool panel and in the Organizer panel.', 'Prizes of the US lotteries now appear in your language.'],
    'es-ES': ['Nuevos manuales del Participante y del Organizador, con las pantallas actuales, en portugués, inglés, español e italiano (botón Manual).', 'Cambiar el idioma ahora actualiza la pantalla al instante.', 'El recuadro "Premios de loterías recibidos" tiene un nuevo aspecto.', 'En el móvil, Generar juegos aparece en el panel del grupo y en el panel del Organizador.', 'Los premios de las loterías de EE. UU. aparecen en tu idioma.'],
    'it-IT': ['Nuovi manuali del Partecipante e dell\'Organizzatore, con le schermate attuali, in portoghese, inglese, spagnolo e italiano (pulsante Manuale).', 'Cambiare la lingua ora aggiorna subito la schermata.', 'Il riquadro "Premi delle lotterie ricevuti" ha un nuovo aspetto.', 'Sul cellulare, Genera giocate compare nel pannello del gruppo e nel pannello dell\'Organizzatore.', 'I premi delle lotterie americane compaiono nella tua lingua.'],
  },
  '6.2.10': {
    'pt-BR': ['Entrar ficou mais rápido: no app do Windows, o e-mail fica guardado e, se você marcar "Lembrar senha neste computador", a senha também (protegida pelo próprio Windows). No celular, o aparelho oferece guardar a senha.', 'Traduções: o tradutor automático do navegador não mexe mais nos textos do app, e as faixas de prêmio e os relatórios aparecem no seu idioma.'],
    'en-US': ['Signing in is faster: in the Windows app your e-mail is remembered and, if you tick "Remember password on this computer", your password too (protected by Windows itself). On phones, the device offers to save your password.', 'Translations: the browser\'s automatic translator no longer changes the app\'s texts, and prize tiers and reports now show in your language.'],
    'es-ES': ['Entrar es más rápido: en la app de Windows el correo queda guardado y, si marcas "Recordar contraseña en este ordenador", la contraseña también (protegida por el propio Windows). En el móvil, el aparato ofrece guardar la contraseña.', 'Traducciones: el traductor automático del navegador ya no cambia los textos de la app, y los tramos de premio y los informes aparecen en tu idioma.'],
    'it-IT': ['Accedere è più veloce: nell\'app di Windows l\'e-mail resta salvata e, se spunti "Ricorda la password su questo computer", anche la password (protetta da Windows stesso). Sul telefono, il dispositivo propone di salvare la password.', 'Traduzioni: il traduttore automatico del browser non modifica più i testi dell\'app, e le fasce di premio e i report appaiono nella tua lingua.'],
  },
  '6.2.9': {
    'pt-BR': ['Organizador: a lista de participantes entra inteira no bolão, mesmo quem ainda está sem CPF. Quem estiver sem CPF informa o CPF no próprio app para poder participar (assinar os termos, escolher as cotas e pagar).'],
    'en-US': ['Organizer: the whole participant list is added to the pool, even people without a CPF yet. Anyone without a CPF enters it in the app to take part (sign the terms, choose shares and pay).'],
    'es-ES': ['Organizador: la lista de participantes entra completa en el grupo, incluso quien aún no tiene CPF. Quien no tenga CPF lo informa en la propia app para poder participar (firmar los términos, elegir las cuotas y pagar).'],
    'it-IT': ['Organizzatore: l\'elenco dei partecipanti entra tutto nel gruppo, anche chi non ha ancora il CPF. Chi non ha il CPF lo inserisce nell\'app per poter partecipare (firmare i termini, scegliere le quote e pagare).'],
  },
  '6.2.8': {
    'pt-BR': ['Prêmio estimado: o botão Atualizar agora ocupa a largura toda, e as 12 loterias ficam alinhadas embaixo, sem nenhuma sobrando.'],
    'en-US': ['Estimated prize: the Refresh button now spans the full width, and all 12 lotteries line up below it with none left over.'],
    'es-ES': ['Premio estimado: el botón Actualizar ahora ocupa todo el ancho, y las 12 loterías quedan alineadas debajo, sin que sobre ninguna.'],
    'it-IT': ['Premio stimato: il pulsante Aggiorna ora occupa tutta la larghezza e le 12 lotterie restano allineate sotto, senza nessuna avanzata.'],
  },
  '6.2.7': {
    'pt-BR': ['Celulares que abrem o app em tamanho de computador (como o Galaxy S25 Ultra): o app agora ocupa a tela inteira, com a barra de botões embaixo.', 'Página Inicial no computador: o quadro "Prêmios de Loterias Recebidos" fica alinhado aos botões.'],
    'en-US': ['Phones that open the app at computer size (such as the Galaxy S25 Ultra): the app now fills the whole screen, with the button bar at the bottom.', 'Home page on computers: the "Lottery Prizes Received" panel is now aligned with the buttons.'],
    'es-ES': ['Móviles que abren la app en tamaño de ordenador (como el Galaxy S25 Ultra): la app ahora ocupa toda la pantalla, con la barra de botones abajo.', 'Página de inicio en el ordenador: el cuadro "Premios de loterías recibidos" queda alineado con los botones.'],
    'it-IT': ['Telefoni che aprono l\'app in formato computer (come il Galaxy S25 Ultra): ora l\'app occupa tutto lo schermo, con la barra dei pulsanti in basso.', 'Pagina iniziale sul computer: il riquadro "Premi delle lotterie ricevuti" è allineato ai pulsanti.'],
  },
  '6.2.6': {
    'pt-BR': ['Página Inicial no computador: o quadro "Prêmios de Loterias Recebidos" agora fica no card "Gestão completa de bolões", ao lado dos botões.'],
    'en-US': ['Home page on computers: the "Lottery Prizes Received" panel now sits in the "Complete pool management" card, next to the buttons.'],
    'es-ES': ['Página de inicio en el ordenador: el cuadro "Premios de loterías recibidos" ahora está en la tarjeta "Gestión completa de grupos de lotería", junto a los botones.'],
    'it-IT': ['Pagina iniziale sul computer: il riquadro "Premi delle lotterie ricevuti" ora si trova nella scheda "Gestione completa dei gruppi di lotteria", accanto ai pulsanti.'],
  },
  '6.2.5': {
    'pt-BR': ["Mês da Sorte, Time do Coração, trevos da +Milionária e bola extra dos EUA aparecem completos nos jogos e entram no cálculo do prêmio. A Dupla Sena mostra os dois sorteios, cada um com a sua tabela de prêmios.","Organizador: apagar um jogo, apagar um bilhete e excluir a rodada inteira direto na aba Jogos do bolão, também pelo celular. O valor volta ao saldo do bolão.","Participantes do bolão: cada pessoa mostra contribuição, saldo, taxa de administração e % por cota, como na tabela do Desktop.","Resultado: aviso quando um Jogo Salvo seu ganhou, botão \"Voltar ao último resultado\" e, ao abrir o app, \"Parabéns! Jogos Premiados\".","Análises: escolha números em Desvios e Resultados e envie ao Gerar Jogos como fixos."],
    'en-US': ["Lucky Month, Favorite Team, +Milionária clovers and the US extra ball now show in full on tickets and count toward the prize. Dupla Sena shows both draws, each with its own prize table.","Organizer: delete a game, a ticket photo or a whole drawing right from the pool Tickets tab, on the phone too. The amount goes back to the pool balance.","Pool participants: each person shows contribution, balance, admin fee and % per share, like the Desktop table.","Result: notice when one of your Saved Games won, a \"Back to latest result\" button and, when the app opens, \"Congratulations! Winning games\".","Analysis: pick numbers in Deviations and Results and send them to Generate Games as fixed numbers."],
    'es-ES': ["Mes de la Suerte, Equipo del Corazón, tréboles de la +Milionária y bola extra de EE. UU. aparecen completos en los juegos y entran en el cálculo del premio. La Dupla Sena muestra los dos sorteos, cada uno con su tabla de premios.","Organizador: borrar un juego, un boleto o la ronda entera directamente en la pestaña Juegos del grupo, también desde el móvil. El valor vuelve al saldo del grupo.","Participantes del grupo: cada persona muestra aporte, saldo, tasa de administración y % por cuota, como en la tabla del Desktop.","Resultado: aviso cuando uno de tus Juegos Guardados ganó, botón \"Volver al último resultado\" y, al abrir la app, \"¡Felicidades! Juegos premiados\".","Análisis: elige números en Desvíos y Resultados y envíalos a Generar Juegos como fijos."],
    'it-IT': ["Mese della Fortuna, Squadra del Cuore, trifogli della +Milionária e pallina extra USA appaiono completi nelle giocate e contano nel premio. La Dupla Sena mostra le due estrazioni, ognuna con la sua tabella premi.","Organizzatore: elimina una giocata, una schedina o l'intero concorso direttamente nella scheda Giocate del gruppo, anche dal cellulare. L'importo torna al saldo del gruppo.","Partecipanti del gruppo: ogni persona mostra contributo, saldo, commissione di gestione e % per quota, come nella tabella del Desktop.","Risultato: avviso quando una tua Giocata Salvata ha vinto, pulsante \"Torna all'ultimo risultato\" e, all'apertura dell'app, \"Complimenti! Giocate vincenti\".","Analisi: scegli numeri in Deviazioni e Risultati e inviali a Genera Giocate come fissi."]
  },
  '6.2.4': {
    'pt-BR': ['Enviar bilhete: com dois ou mais bilhetes da mesma loteria para os mesmos concursos, o custo de cada concurso agora entra uma vez só. Antes ele podia ser contado em dobro e deixar o saldo do bolão menor que o real.', "Aba Jogos do bolão: a teimosinha volta a aparecer uma vez só, com a grade dos concursos e a situação de cada um, em vez de repetir o mesmo jogo por concurso. Os jogos avulsos ficam agrupados por concurso.", "Página Inicial: o último resultado e o histórico voltam a mostrar o Mês da Sorte (Dia de Sorte) e o Time do Coração (Timemania)."],
    'en-US': ['Send ticket: with two or more tickets of the same lottery for the same drawings, each drawing cost now counts only once. Before, it could be counted twice and leave the pool balance lower than the real one.', "Pool Tickets tab: a multi-draw ticket appears only once again, with the grid of drawings and the status of each, instead of repeating the same ticket for every drawing. Single tickets are grouped by drawing.", "Home page: the latest result and the history show the Lucky Month (Dia de Sorte) and the Heart Team (Timemania) again."],
    'es-ES': ['Enviar boleto: con dos o más boletos de la misma lotería para los mismos sorteos, el costo de cada sorteo ahora se cuenta una sola vez. Antes podía contarse dos veces y dejar el saldo del grupo menor que el real.', "Pestaña Juegos del grupo: la teimosinha vuelve a aparecer una sola vez, con la cuadrícula de sorteos y la situación de cada uno, en lugar de repetir el mismo juego en cada sorteo. Los juegos sueltos quedan agrupados por sorteo.", "Página de inicio: el último resultado y el historial vuelven a mostrar el Mes de la Suerte (Dia de Sorte) y el Equipo del Corazón (Timemania)."],
    'it-IT': ['Invia schedina: con due o più schedine della stessa lotteria per le stesse estrazioni, il costo di ogni estrazione ora viene contato una sola volta. Prima poteva essere contato due volte e lasciare il saldo del gruppo più basso di quello reale.', "Scheda Giocate del gruppo: la teimosinha torna ad apparire una sola volta, con la griglia delle estrazioni e lo stato di ciascuna, invece di ripetere la stessa giocata per ogni estrazione. Le giocate singole sono raggruppate per estrazione.", "Pagina iniziale: l'ultimo risultato e lo storico tornano a mostrare il Mese Fortunato (Dia de Sorte) e la Squadra del Cuore (Timemania)."]
  },
  '6.2.3': {
    'pt-BR': ['Aba Jogos do bolão: os concursos que já saíram voltam a ficar recolhidos em "Concursos finalizados", sem aquela rolagem enorme. Os concursos vigentes continuam à mostra.'],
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
