// GERADO por scripts/extrair-legado.mjs documentos a partir do app ativo — NÃO editar à mão.
// 94 funções e 22 constantes copiadas. O app novo fornece: t, sb, toast, laConfirm, laAlerta, _idiomaAtual, LA_I18N, AN_I18N, SUPABASE_CONFIG, app, navBar, renderHome.
/* eslint-disable */
export function instalarDocumentos(amb) {
  var { t, sb, toast, laConfirm, laAlerta, _idiomaAtual, SUPABASE_CONFIG } = amb;
  var _ultimoInfoBolao = null;
  var APP_BUILD = amb.versao; // versão do app novo nos documentos
var LOTERIA_COR = {
  megasena:{bg:'#00A652',corClara:'#6BCB9B'}, lotofacil:{bg:'#92278F',corClara:'#C082BE'}, quina:{bg:'#2E3192',corClara:'#8688C0'},
  lotomania:{bg:'#E67300',corClara:'#F1AE6B'}, timemania:{bg:'#FFF200',fg:'#1F7A1F',corClara:'#FFF76B'}, duplasena:{bg:'#A72B43',corClara:'#CC8492'},
  diasorte:{bg:'#E2C021',fg:'#7F6600',corClara:'#EEDA7E'}, supersete:{bg:'#BDD630',fg:'#087E34',corClara:'#D9E787'}, maismilionaria:{bg:'#29357F',corClara:'#838AB5'},
  powerball:{bg:'#E31D1A',emoji:'🔴'}, megamillions:{bg:'#AD7D00',emoji:'⭐'},
};
var TREVO_COR='#0fae8a';
var BOLA_EXTRA_COR={powerball:'#00BCD4',megamillions:'#00BCD4'};
var COR_ACERTO='#b8860b';
var LA_TIMEMANIA_TIMES=['ABC/RN','ALTOS/PI','AMAZONAS/AM','AMERICA/MG','AMERICA/RN','APARECIDENSE/GO','ATHLETIC CLUB/MG','ATHLETICO/PR','ATLETICO/GO','ATLETICO/MG','AVAI/SC','BAHIA/BA','BAHIA DE FEIRA/BA','BOTAFOGO/PB','BOTAFOGO/RJ','BOTAFOGO/SP','BRAGANTINO/SP','BRASIL DE PELOTAS/RS','BRASILIENSE/DF','BRUSQUE/SC','CAMPINENSE/PB','CASCAVEL/PR','CAXIAS/RS','CEARA/CE','CEILANDIA ESPORTE/DF','CHAPECOENSE/SC','CONFIANCA/SE','CORINTHIANS/SP','CORITIBA/PR','CRB/AL','CRICIUMA/SC','CRUZEIRO/MG','CSA/AL','CUIABA/MT','FERROVIARIA/SP','FERROVIARIO/CE','FIGUEIRENSE/SC','FLAMENGO/RJ','FLORESTA/CE','FLUMINENSE/RJ','FORTALEZA/CE','GOIAS/GO','GREMIO/RS','GUARANI/SP','INTERNACIONAL/RS','ITUANO/SP','JACUIPENSE/BA','JUAZEIRENSE/BA','JUVENTUDE/RS','LONDRINA/PR','MANAUS/AM','MIRASSOL/SP','NAUTICO/PE','NOVA IGUACU/RJ','NOVORIZONTINO/SP','OESTE/SP','OPERARIO/PR','PALMEIRAS/SP','PARANA/PR','PAYSANDU/PA','PONTE PRETA/SP','PORTUGUESA/RJ','POUSO ALEGRE/MG','REMO/PA','RETRO BRASIL/PE','SAMPAIO CORREA/MA','SANTA CRUZ/PE','SANTOS/SP','SAO BERNARDO/SP','SAO JOSE/RS','SAO PAULO/SP','SAO RAIMUNDO/RR','SPORT/PE','TOCANTINOPOLIS/TO','TOMBENSE/MG','VASCO DA GAMA/RJ','VILA NOVA/GO','VITORIA/BA','VOLTA REDONDA/RJ','YPIRANGA/RS','ÁGUIA DE MARABÁ/PA','ANAPOLIS/GO','ASA/AL','BARRA FC/SC','INTER LIMEIRA/SP','ITABAIANA/SE','MARANHAO/MA','MARINGÁ SAF/PR','PORTO VELHO/RO','SOUSA/PB'];
var LOTERIA_CFG_PWA = {
  megasena:      {min:6,  max:20, universe:60,  start:1, preco:6.00, teimosinha:[2,3,4,6,8,9,12]},
  lotofacil:     {min:15, max:20, universe:25,  start:1, preco:3.50, teimosinha:[2,3,4,6,8,9,12,18,24]},
  quina:         {min:5,  max:15, universe:80,  start:1, preco:3.00, teimosinha:[3,6,12,18,24]},
  lotomania:     {min:50, max:50, universe:100, start:0, preco:3.00, teimosinha:[2,3,4,6,8,9,12], fixo:true},
  timemania:     {min:10, max:10, universe:80,  start:1, preco:3.50, teimosinha:[3,6,9,12], temTime:true},
  duplasena:     {min:6,  max:15, universe:50,  start:1, preco:3.00, teimosinha:[2,3,4,6,8,9,12]},
  diasorte:      {min:7,  max:15, universe:31,  start:1, preco:2.50, teimosinha:[2,3,4,6,8,9,12,18,24], temMes:true},
  supersete:     {min:7,  max:21, universe:10,  start:0, preco:3.00, teimosinha:[3,6,9,12], superSete:true, fixo:true},
  maismilionaria:{min:6,  max:12, universe:50,  start:1, preco:6.00, teimosinha:[2,3,4,5], hasTrevo:true, trevosMin:2, trevosMax:6, trevosUniverse:6},
  powerball:     {min:5,  max:5,  universe:69,  start:1, preco:2.00, moeda:'USD', americano:true, bolaExtraMax:26, bolaExtraNome:'PowerBall', fixo:true},
  megamillions:  {min:5,  max:5,  universe:70,  start:1, preco:5.00, moeda:'USD', americano:true, bolaExtraMax:25, bolaExtraNome:'Mega Ball',  fixo:true},
};
var MESES_PWA=[t('meses.janeiro'),t('meses.fevereiro'),t('meses.marco'),t('meses.abril'),t('meses.maio'),t('meses.junho'),t('meses.julho'),t('meses.agosto'),t('meses.setembro'),t('meses.outubro'),t('meses.novembro'),t('meses.dezembro')];
var _jbOrgBolao=null, _jbBolaoAtual=null, _jbSecaoOrg={}, _jbMapa={};
var _duplaHist={};
var _jogosPorSecao = {};
var LA_ICONES = {
  setaE:'<path d="M15 6l-6 6 6 6"/>', setaD:'<path d="M9 6l6 6-6 6"/>',
  navegar:'<path d="M3 11l18-8-8 18-2-8-8-2Z"/>',
  boloes:'<path d="M3 8a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-2a2 2 0 0 0 0-4V8Z"/><path d="M13 6v2M13 11v2M13 16v2"/>',
  avisos:'<path d="M6 8a6 6 0 0 1 12 0c0 5 2 6 2 6H4s2-1 2-6Z"/><path d="M10 20a2 2 0 0 0 4 0"/>',
  relatorios:'<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v1"/><path d="M8 10h8M8 14h8M8 18h5"/>',
  historico:'<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2"/><path d="M9 2h6"/>',
  organizador:'<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0"/><path d="M12 18v4M9 22h6"/>',
  manual:'<path d="M2 5c3-1.5 6-1.5 10 0v14c-4-1.5-7-1.5-10 0V5Z"/><path d="M22 5c-3-1.5-6-1.5-10 0v14c4-1.5 7-1.5 10 0V5Z"/>',
  perfil:'<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/>',
  id:'<rect x="2" y="5" width="20" height="14" rx="2"/><circle cx="8" cy="12" r="2"/><path d="M6 17c0-1.7 1-3 2-3s2 1.3 2 3"/><path d="M14 9h6M14 13h6M14 17h4"/>',
  estrela:'<path d="M12 2l2.9 6.3 6.9.6-5.2 4.6 1.6 6.8L12 16.9 5.8 20.3l1.6-6.8-5.2-4.6 6.9-.6L12 2Z"/>',
  sair:'<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="M16 17l5-5-5-5"/><path d="M21 12H9"/>',
  trofeu:'<path d="M8 4h8v5a4 4 0 0 1-8 0V4Z"/><path d="M8 5H5a3 3 0 0 0 3 5"/><path d="M16 5h3a3 3 0 0 1-3 5"/><path d="M12 13v3m-3 4h6m-3-4v4"/>',
  entrada:'<path d="M12 3v10m0 0l-3.5-3.5M12 13l3.5-3.5"/><path d="M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/>',
  confirmado:'<circle cx="12" cy="12" r="9"/><path d="M8 12.5l2.5 2.5L16 9.5"/>',
  pix:'<circle cx="12" cy="12" r="8"/><path d="M9 9h6M9 15h6M12 8v8"/><path d="M3 3l3 3M21 3l-3 3M3 21l3-3M21 21l-3-3"/>',
  saldo:'<path d="M3 10c0-3 4-5 9-5s9 2 9 5-4 5-9 5-9-2-9-5Z"/><path d="M3 10v5c0 3 4 5 9 5s9-2 9-5v-5"/><circle cx="12" cy="10" r="2"/>',
  dado:'<rect x="4" y="4" width="16" height="16" rx="3"/><circle cx="8.5" cy="8.5" r="1.2" fill="currentColor" stroke="none"/><circle cx="15.5" cy="8.5" r="1.2" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.2" fill="currentColor" stroke="none"/><circle cx="8.5" cy="15.5" r="1.2" fill="currentColor" stroke="none"/><circle cx="15.5" cy="15.5" r="1.2" fill="currentColor" stroke="none"/>',
  engrenagem:'<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1-1.6 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.6-1 1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z"/>',
  clipe:'<path d="M21 12.5l-8.5 8.5a5 5 0 0 1-7-7l9-9a3.5 3.5 0 0 1 5 5l-9 9a2 2 0 0 1-3-3l8-8"/>',
  lupa:'<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>',
  cadeadoAberto:'<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/><path d="M12 15v3"/>',
  cadeadoFechado:'<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  grafico:'<path d="M4 20V10M12 20V4M20 20v-7"/><path d="M2 20h20"/>',
  lixeira:'<path d="M4 7h16"/><path d="M6 7l1 13a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-13"/><path d="M9 7V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v3"/>',
  robo:'<rect x="5" y="8" width="14" height="11" rx="3"/><path d="M12 8V4"/><circle cx="12" cy="3" r="1.3" fill="currentColor" stroke="none"/><circle cx="9" cy="13" r="1.3" fill="currentColor" stroke="none"/><circle cx="15" cy="13" r="1.3" fill="currentColor" stroke="none"/><path d="M2 12v3M22 12v3"/>',
  espelho:'<rect x="4" y="4" width="12" height="12" rx="2"/><path d="M9 20h6a2 2 0 0 0 2-2V9"/>',
  calendario:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  documento:'<path d="M7 3h7l5 5v13a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Z"/><path d="M14 3v5h5"/>',
  envelope:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 6l9 7 9-7"/>',
  festa:'<path d="M4 16l7-11 9 12-13 3-3-4Z"/><path d="M4 16L3 21l5-1"/><path d="M14 7l1-2M18 10l2-1M9 5l1-2"/>',
  cifrao:'<circle cx="12" cy="12" r="9"/><path d="M12 7v10M9.5 15c0 1.1 1.1 2 2.5 2s2.5-.9 2.5-2-1.1-1.7-2.5-2-2.5-.9-2.5-2 1.1-2 2.5-2 2.5.9 2.5 2"/>',
  recibo:'<path d="M6 2h12v19l-2.5-1.5L13 21l-1.5-1.5L10 21l-2.5-1.5L6 21V2Z"/><path d="M9 7h6M9 11h6M9 15h4"/>',
  futebol:'<circle cx="12" cy="12" r="9"/><path d="M12 7l3.5 2.5-1.3 4H9.8l-1.3-4L12 7Z"/><path d="M12 3v4M4.5 8l3.3 2M19.5 8l-3.3 2M7 20l1.6-4.5M17 20l-1.6-4.5"/>',
  trevo:'<path d="M12 12c0-3 -3-5-3-8a3 3 0 0 1 6 0c0 3-3 5-3 8Z"/><path d="M12 12c3 0 5-3 8-3a3 3 0 0 1 0 6c-3 0-5-3-8-3Z"/><path d="M12 12c0 3 3 5 3 8a3 3 0 0 1-6 0c0-3 3-5 3-8Z"/><path d="M12 12c-3 0-5 3-8 3a3 3 0 0 1 0-6c3 0 5 3 8 3Z"/><path d="M12 12v9"/>',
  casa:'<path d="M4 11l8-7 8 7"/><path d="M6 10v10h12V10"/><path d="M10 20v-6h4v6"/>',
  bandeira:'<path d="M6 3v18"/><path d="M6 4h13l-3 4 3 4H6"/>',
  presente:'<rect x="4" y="9" width="16" height="11" rx="1"/><path d="M4 9h16v4H4z"/><path d="M12 9v11"/><path d="M12 9c-1.5-4-6-4-6-1 0 1.5 2 1 6 1Zm0 0c1.5-4 6-4 6-1 0 1.5-2 1-6 1Z"/>',
  alvo:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1" fill="currentColor" stroke="none"/>',
  coracao:'<path d="M12 20s-7-4.5-9.5-9C.7 7.6 2.6 4 6 4c2 0 3.5 1.2 4.2 2.3.2.3.6.3.8 0C11.7 5.2 13.2 4 15.2 4c3.4 0 5.3 3.6 3.5 7-2.5 4.5-9.5 9-9.5 9Z"/>',
  coroa:'<path d="M3 8l4 4 5-6 5 6 4-4-2 11H5L3 8Z"/><path d="M5 19h14"/>',
  diamante:'<path d="M6 3h12l4 6-10 12L2 9Z"/><path d="M2 9h20M9 3l-2 6 5 12 5-12-2-6"/>',
  foguete:'<path d="M12 2c3 2 5 6 4 12l-4 4-4-4C7 8 9 4 12 2Z"/><circle cx="12" cy="9" r="1.5"/><path d="M9 15l-3 5 5-1M15 15l3 5-5-1"/>',
  maleta:'<rect x="3" y="8" width="18" height="12" rx="2"/><path d="M9 8V6a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2"/><path d="M3 13h18"/>',
  grupo:'<circle cx="9" cy="8" r="3"/><path d="M3 20c0-3.3 2.7-5 6-5s6 1.7 6 5"/><circle cx="17" cy="9" r="2.5"/><path d="M15.5 12c2.8.2 4.5 1.7 4.5 4.5"/>',
  escudo:'<path d="M12 3l7 3v6c0 4.5-3 8-7 9-4-1-7-4.5-7-9V6Z"/><path d="M9 12l2 2 4-4"/>',
  raio:'<path d="M13 2 4 14h6l-1 8 9-12h-6l1-8Z"/>',
  ancora:'<circle cx="12" cy="5" r="2"/><path d="M12 7v14"/><path d="M7 13a5 5 0 0 0 10 0"/><path d="M4 13h4m8 0h4"/>',
  selo:'<circle cx="12" cy="9" r="6"/><path d="M9.3 9.2l1.7 1.7 3.4-3.6"/><path d="M8.3 14.2l-2.1 6.3 5.3-3.1 5.3 3.1-2.1-6.3"/>',
  // Ícones de ação dos botões do Organizador (pedido do usuário,
  // 2026-09-26): trocam os emojis soltos (✏️🔄📣💬💾📁) pelo mesmo estilo
  // de traço (stroke) do resto do LA_ICONES, em vez de misturar dois
  // sistemas visuais diferentes na mesma tela.
  editar:'<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
  grade:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  sincronizar:'<path d="M3 12a9 9 0 0 1 15-6.7L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-15 6.7L3 16"/><path d="M3 21v-5h5"/>',
  megafone:'<path d="M3 10v4a1 1 0 0 0 1 1h2l10 4V5L6 9H4a1 1 0 0 0-1 1Z"/><path d="M11 18.5 12 21"/><path d="M18 9a4 4 0 0 1 0 6"/>',
  mensagem:'<path d="M4 5h16a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H10l-5 4v-4H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z"/><path d="M8 9h8M8 12h5"/>',
  salvar:'<path d="M5 3h11l3 3v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Z"/><path d="M8 3v5h7V3"/><path d="M7 21v-7h10v7"/>',
  pasta:'<path d="M3 6a1 1 0 0 1 1-1h5l2 2h9a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6Z"/>',
  impressora:'<path d="M6 9V3h12v6"/><rect x="4" y="9" width="16" height="8" rx="2"/><path d="M6 14h12v7H6z"/>',
  pulso:'<path d="M3 12h4l2-7 4 14 2-7h6"/>',
  mais:'<path d="M12 5v14M5 12h14"/>',
  fechar:'<path d="M6 6l12 12M18 6L6 18"/>',
  olho:'<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
  olhoFechado:'<path d="M3 3l18 18"/><path d="M10.6 6.1A9.8 9.8 0 0 1 12 5c6 0 10 7 10 7a17 17 0 0 1-3.2 4.1M6.6 6.7C3.8 8.5 2 12 2 12s4 7 10 7c1.6 0 3-.4 4.3-1"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
  alerta:'<path d="M12 3L2 20h20L12 3Z"/><path d="M12 10v4M12 17.5v.01"/>',
  camera:'<path d="M3 8a2 2 0 0 1 2-2h2l1.5-2h7L17 6h2a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8Z"/><circle cx="12" cy="13" r="3.5"/>',
  relogio:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  link:'<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  digital:'<path d="M12 11v3a5 5 0 0 1-1.5 3.5"/><path d="M8 11a4 4 0 0 1 8 0v2a9 9 0 0 1-2 5.6"/><path d="M5 11a7 7 0 0 1 14 0v1c0 2-.3 3.6-.9 5"/><path d="M12 15c0 2-.5 3.5-1.5 5"/>',
  lua:'<path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5Z"/>',
  sol:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  paleta:'<path d="M12 3a9 9 0 1 0 0 18c1.1 0 2-.9 2-2 0-.5-.2-1-.5-1.3-.3-.3-.5-.8-.5-1.2 0-1.1.9-2 2-2H17a4 4 0 0 0 4-4c0-4.4-4-7.5-9-7.5Z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10" cy="7" r="1"/><circle cx="14.5" cy="7" r="1"/>',
  mao:'<path d="M8 12V5.5a1.5 1.5 0 0 1 3 0V11M11 10V4.5a1.5 1.5 0 0 1 3 0V11M14 10.5V6a1.5 1.5 0 0 1 3 0v8c0 4-2.5 7-6 7-2.5 0-4-1-5.5-3L3 14.5a1.6 1.6 0 0 1 2.5-2L8 15"/>',
  info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8v.01"/>',
  fogo:'<path d="M12 3c1 3 4 4.5 4 8.5a4 4 0 0 1-8 0c0-1.5.5-2.5 1.5-3.5 0 1.5 1 2 1.5 2C11 7 10.5 5 12 3Z"/>',
  floco:'<path d="M12 2v20M4 6l16 12M20 6L4 18M9 3.5l3 2.5 3-2.5M9 20.5l3-2.5 3 2.5"/>',
  balanca:'<path d="M12 3v18M7 21h10M4 7h16"/><path d="M6 7l-3 6a3 3 0 0 0 6 0L6 7ZM18 7l-3 6a3 3 0 0 0 6 0L18 7Z"/>',
  proibido:'<circle cx="12" cy="12" r="9"/><path d="M5.6 5.6l12.8 12.8"/>',
  numeros:'<path d="M5 9h14M5 15h14M10 4L8 20M16 4l-2 16"/>',
  globo:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
  pin:'<path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11Z"/><circle cx="12" cy="10" r="2.5"/>',
  celular:'<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>',
  saida:'<path d="M12 15V5m0 0L8.5 8.5M12 5l3.5 3.5"/><path d="M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/>',
  play:'<path d="M7 4l13 8-13 8V4Z"/>',
  pausa:'<path d="M8 5v14M16 5v14"/>',
  computador:'<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 21h8M12 16v5"/>',
};
var LA_EMOJI_ICONE={'🏆':'trofeu','⭐':'estrela','📥':'entrada','💸':'pix','✅':'confirmado','✓':'confirmado','➕':'mais','🎲':'dado','✕':'fechar','✗':'fechar','🔄':'sincronizar','🔁':'sincronizar','🎉':'festa','📄':'documento','👁':'olho','🙈':'olhoFechado','📎':'clipe','🔒':'cadeadoFechado','🔐':'escudo','🪞':'espelho','💾':'salvar','📨':'envelope','🗑':'lixeira','🔎':'lupa','📣':'megafone','🎙':'organizador','🪙':'cifrao','⚠':'alerta','⚙':'engrenagem','📊':'grafico','🤖':'robo','🎫':'impressora','📅':'calendario','✏':'editar','✍':'editar','💬':'mensagem','📷':'camera','⏳':'relogio','⏱':'relogio','⏰':'relogio','🧾':'recibo','🔗':'link','🔔':'avisos','👆':'digital','📁':'pasta','👤':'perfil','🌙':'lua','☀':'sol','🌈':'paleta','📜':'manual','✋':'mao','⚡':'raio','🎟':'dado','ℹ':'info','💰':'saldo','💠':'diamante','🔥':'fogo','🎯':'alvo','🖨':'impressora','🕐':'relogio','❄':'floco','⚖':'balanca','🚫':'proibido','🍀':'trevo','🔢':'numeros','🌐':'globo','📋':'relatorios','☑':'confirmado','👥':'grupo','📈':'grafico','📝':'editar','📌':'pin','⚽':'futebol','🌟':'estrela','📂':'pasta','📱':'celular','🔬':'lupa','📚':'manual','🧪':'grafico','✉':'envelope','📉':'grafico','⏸':'pausa','💻':'computador','🌡':'pulso','📐':'grade','🧑':'perfil','📖':'manual','🛠':'engrenagem','🚪':'sair','✨':'estrela','📍':'pin','🎰':'dado','🔮':'estrela','🔧':'engrenagem','🌸':'trevo','💜':'coracao','💎':'diamante','🧮':'grade','❌':'fechar','▶':'play','🗓':'calendario','🤝':'grupo','📤':'saida','📑':'pasta','🔲':'grade'};
var _LA_EMOJI_TESTE=new RegExp('('+Object.keys(LA_EMOJI_ICONE).join('|')+')');
var _LA_EMOJI_RE=new RegExp('('+Object.keys(LA_EMOJI_ICONE).join('|')+')️?','g');
var _LA_ICONIZA_PULA={OPTION:1,OPTGROUP:1,SELECT:1,TEXTAREA:1,INPUT:1,SCRIPT:1,STYLE:1,TITLE:1,NOSCRIPT:1};
var CONCURSOS_ESPECIAIS_PREMIO_PWA = { lotofacil: {3780:300000000} };
var LA_DOC_VERSAO='2.0', LA_DOC_REVISAO='13/10/2026';
var _premiosCache = null, _premiosCacheEm = 0;
var _dossPdfs = {};
var _dossLib = null, _dossLibFalhou = 0;
function abrirTermosCondicoes(){
  var info=_ultimoInfoBolao;
  if(!info){ toast(t('geral.carregando_dados_bolao_tente_de_novo')); return; }
  var v=function(x){ return x?esc(x):'<span style="color:#999">'+t('termos.a_preencher')+'</span>'; };
  var html='<html><head><meta charset="utf-8"><title>'+t('termos.titulo_doc',{nome:esc(info.bolao_nome||t('boloes.bolao_fallback'))})+'</title>'+
    '<style>@page{size:A4;margin:14mm}'+
    'body{font-family:Arial,Helvetica,sans-serif;color:#111;line-height:1.55;font-size:12px}'+
    'h1{font-size:17px;margin:0 0 4px}h2{font-size:12.5px;margin:16px 0 4px;color:#1a1a1a}'+
    '.sub{color:#666;font-size:10px;margin-bottom:16px}'+
    'ul{margin:4px 0;padding-left:20px}li{margin-bottom:2px}'+
    'p{margin:4px 0 10px}'+
    '@media print{#print-bar{display:none!important}#print-spacer{display:none!important}}</style></head><body>'+
    '<div id="print-bar" style="position:fixed;top:0;left:0;right:0;background:#1a1f2e;color:#fff;padding:10px 16px;display:flex;align-items:center;gap:12px;z-index:9999;box-shadow:0 2px 8px rgba(0,0,0,.3)">'+
      '<button onclick="window.print()" style="border:none;border-radius:11px;padding:9px 20px;background:#16a34a;color:#fff;font-size:14px;font-weight:700;cursor:pointer">'+_ic('impressora',16)+' '+t('geral.imprimir')+'</button>'+
      '<span style="font-size:12px;color:#ccc">'+t('termos.modelo_padrao_aviso')+'</span>'+
      '<button onclick="window.close()" style="margin-left:auto;border:1px solid #444;border-radius:11px;padding:9px 16px;background:transparent;color:#fff;font-size:13px;font-weight:600;cursor:pointer">'+t('geral.fechar')+'</button>'+
    '</div><div id="print-spacer" style="height:52px"></div>'+
    '<h1>'+t('termos.h1')+'</h1>'+
    '<div class="sub">'+t('termos.sub',{nome:esc(info.bolao_nome||t('boloes.bolao_fallback')),admNome:v(info.admin_nome),tipoDoc:(info.admin_cpf_tipo||'cpf')==='cnpj'?'CNPJ':'CPF',admCpf:v(info.admin_cpf)})+'</div>'+
    '<p>'+t('termos.intro')+'</p>'+
    '<h2>'+t('termos.h2_1')+'</h2>'+
    '<p>'+t('termos.p_1',{tipoPessoa:(info.admin_cpf_tipo||'cpf')==='cnpj'?t('termos.pessoa_juridica'):t('termos.pessoa_fisica'),admNome:v(info.admin_nome),tipoDoc:(info.admin_cpf_tipo||'cpf')==='cnpj'?'CNPJ':'CPF',admCpf:v(info.admin_cpf)})+'</p>'+
    '<h2>'+t('termos.h2_2')+'</h2>'+
    '<p>'+t('termos.p_2')+'</p>'+
    t('termos.p_2_lista')+
    '<h2>'+t('termos.h2_3')+'</h2>'+
    '<p>'+t('termos.p_3')+'</p>'+
    '<h2>'+t('termos.h2_4')+'</h2>'+
    '<p>'+t('termos.p_4_a')+
    (info.data_hora_encerramento ? t('termos.p_4_encerramento',{data:new Date(info.data_hora_encerramento).toLocaleDateString('pt-BR'),hora:new Date(info.data_hora_encerramento).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})}) : '')+
    t('termos.p_4_b')+'</p>'+
    '<h2>'+t('termos.h2_5')+'</h2>'+
    '<p>'+t('termos.p_5')+'</p>'+
    '<h2>'+t('termos.h2_6')+'</h2>'+
    '<p>'+t('termos.p_6')+'</p>'+
    '<h2>'+t('termos.h2_7')+'</h2>'+
    _clausulaTaxaAdministrativa(info)+
    '<h2>'+t('termos.h2_8')+'</h2>'+
    '<p>'+t(info.faixas_ativas===false?'termos.p_8_sem_faixas':'termos.p_8',{pct:_fmtPctPWA(info.faixa1_percentual),faixa2:(info.faixa2_teto==null?2428.80:info.faixa2_teto).toFixed(2).replace('.',',')})+'</p>'+
    '<h2>'+t('termos.h2_9')+'</h2>'+
    '<p>'+t('termos.p_9')+'</p>'+
    '<h2>'+t('termos.h2_10')+'</h2>'+
    '<p>'+t('termos.p_10')+'</p>'+
    '<h2>'+t('termos.h2_11')+'</h2>'+
    '<p>'+t('termos.p_11')+'</p>'+
    '<h2>'+t('termos.h2_12')+'</h2>'+
    '<p>'+t('termos.p_12')+'</p>'+
    '<h2>'+t('termos.h2_13')+'</h2>'+
    '<p>'+t('termos.p_13')+'</p>'+
    '<h2>'+t('termos.h2_14')+'</h2>'+
    '<p>'+t('termos.p_14')+'</p>'+
    '<h2>'+t('termos.h2_15')+'</h2>'+
    '<p>'+t('termos.p_15')+'</p>'+
    '<h2>'+t('termos.h2_16')+'</h2>'+
    '<p>'+t('termos.p_16')+'</p>'+
    '<h2>'+t('termos.h2_17')+'</h2>'+
    '<p>'+t('termos.p_17')+'</p>'+
    '<h2>'+t('termos.h2_18')+'</h2>'+
    '<p>'+t('termos.p_18')+'</p>'+
    '<h2>'+t('termos.h2_19')+'</h2>'+
    '<p>'+t('termos.p_19')+'</p>'+
    '<h2>'+t('termos.h2_20')+'</h2>'+
    '<p>'+t('termos.p_20')+'</p>'+
    '<h2>'+t('termos.h2_21')+'</h2>'+
    '<p>'+t('termos.p_21')+'</p>'+
    '<h2>'+t('termos.h2_22')+'</h2>'+
    '<p>'+t('termos.p_22')+'</p>'+
    '<h2>'+t('termos.h2_23')+'</h2>'+
    '<p>'+t('termos.p_23')+'</p>'+
    '<h2>'+t('termos.h2_24')+'</h2>'+
    '<p>'+t('termos.p_24')+'</p>'+
    '<h2>'+t('termos.h2_25')+'</h2>'+
    '<p>'+t('termos.p_25')+'</p>'+
    '<h2>'+t('termos.h2_26')+'</h2>'+
    '<p>'+t('termos.p_26')+'</p>'+
    '<h2>'+t('termos.h2_27')+'</h2>'+
    '<p>'+t('termos.p_27')+'</p>'+
    '<h2>'+t('termos.h2_28')+'</h2>'+
    '<p>'+t('termos.p_28')+'</p>'+_docRodapeVersaoHtml()+
  '</body></html>';
  _abrirDocumento(html);
}
async function abrirTermoConstituicao(bolaoId,retornarHtml){
  var info=_ultimoInfoBolao;
  if(!info){ toast(t('geral.carregando_dados_bolao_tente_de_novo')); return; }
  var { data, error } = await sb.rpc('rpc_participante_lista_bolao', { p_bolao_id: bolaoId });
  if(error || !data){ toast(t('geral.nao_carregou_termo_constituicao_x',{msg:error?error.message:''})); return; }
  var participantes = data.participantes||[];
  var concursos = data.concursos||[];
  var totalCotas = participantes.reduce(function(a,p){return a+(p.cotas||1);},0)
    + (info.tipo_organizacao==='cotas' ? (info.admin_cotas==null?1:info.admin_cotas) : 0);
  var pct=function(cotas){ return totalCotas>0?((cotas/totalCotas)*100).toFixed(2):'0,00'; };
  var v=function(x){ return x?esc(x):'<span style="color:#999">—</span>'; };
  var linhasParticipantes = participantes.map(function(p){
    var celAssinatura = p.termos_assinatura_png
      ? '<td style="text-align:center;padding:2px 7px"><img src="'+esc(p.termos_assinatura_png)+'" style="max-height:30px;max-width:120px"/><div style="font-size:8px;color:#888">'+t('termos.assinado_em',{data:fmtData(p.termos_aceitos_em)})+'</div></td>'
      : '<td style="border-bottom:1px solid #333;height:36px"></td>';
    return '<tr><td>'+esc(p.nome)+'</td><td>'+v(p.cpf)+'</td><td style="text-align:center">'+(p.cotas||1)+'</td>'+
      '<td style="text-align:center">'+pct(p.cotas||1)+'%</td><td style="text-align:right">'+_bMoney(p.valor_cota)+'</td>'+
      celAssinatura+'</tr>';
  }).join('');
  var concursosVinc = concursos.map(function(c){
    return esc(loterianome(c.loteria))+' — Concurso '+esc(c.concurso)+(c.data?' ('+esc(c.data)+')':'');
  });
  var dataEmissao = new Date().toLocaleDateString('pt-BR');
  var headStyle='<html><head><meta charset="utf-8"><title>'+t('termos.titulo_doc_termo_constituicao',{nome:esc(info.bolao_nome||t('boloes.bolao_fallback'))})+'</title>'+
    '<style>@page{size:A4;margin:14mm}'+
    'body{font-family:Georgia,\'Times New Roman\',serif;color:#111;padding:0;line-height:1.55;font-size:12.5px}'+
    'h1{font-size:16px;text-align:center;letter-spacing:.03em;margin:0 0 4px}'+
    '.sub{text-align:center;color:#666;font-size:10px;margin-bottom:18px}'+
    'h2{font-size:12.5px;margin:16px 0 6px;border-bottom:1px solid #ccc;padding-bottom:2px}'+
    'table{width:100%;border-collapse:collapse;font-size:11px;margin-top:4px}'+
    'th{background:#f0f0f0;text-align:left;padding:5px 7px;border-bottom:1px solid #999}'+
    'td{padding:5px 7px;border-bottom:1px solid #ddd}'+
    '.box{background:#f7f7f5;border:1px solid #e0e0dc;border-radius:5px;padding:8px 12px;margin-bottom:6px}'+
    '.assinaturas-linha{display:flex;justify-content:center;margin-top:34px}'+
    '.assinatura{flex:0 0 45%;text-align:center}'+
    '.assinatura+.assinatura{margin-left:10mm}'+
    '.assinatura .linha{border-top:1px solid #333;margin-top:32px;padding-top:4px;font-size:10.5px}'+
    '@media print{#print-bar{display:none!important}#print-spacer{display:none!important}}</style></head><body>';
  var printBar='<div id="print-bar" style="position:fixed;top:0;left:0;right:0;background:#1a1f2e;color:#fff;padding:10px 16px;display:flex;align-items:center;gap:12px;z-index:9999;box-shadow:0 2px 8px rgba(0,0,0,.3)">'+
      '<button onclick="window.print()" style="border:none;border-radius:11px;padding:9px 20px;background:#16a34a;color:#fff;font-size:14px;font-weight:700;cursor:pointer">'+_ic('impressora',16)+' '+t('geral.imprimir')+'</button>'+
      '<span style="font-size:12px;color:#ccc">'+t('termos.documento_governanca_aviso')+'</span>'+
      '<button onclick="window.close()" style="margin-left:auto;border:1px solid #444;border-radius:11px;padding:9px 16px;background:transparent;color:#fff;font-size:13px;font-weight:600;cursor:pointer">'+t('geral.fechar')+'</button>'+
    '</div><div id="print-spacer" style="height:52px"></div>';
  var corpo='<h1>'+t('termos.termo_constituicao_titulo_maiusc')+'</h1>'+
    '<div class="sub">'+t('termos.sub_nome_emitido_em',{nome:esc(info.bolao_nome||t('boloes.bolao_fallback')),data:dataEmissao})+
      (data.semana_inicio&&data.semana_fim?t('termos.dot_periodo_bolao',{inicio:esc(data.semana_inicio),fim:esc(data.semana_fim)}):'')+
    '</div>'+
    '<p>'+t('termos.p_constituicao_intro')+'</p>'+
    '<h2>'+t('termos.h2_administrador_do_bolao')+'</h2>'+
    '<div class="box">'+t('termos.box_admin_nome_doc',{nome:v(info.admin_nome),tipoDoc:(info.admin_cpf_tipo||'cpf')==='cnpj'?'CNPJ':'CPF',doc:v(info.admin_cpf)})+'</div>'+
    '<h2>'+t('boloes.participantes')+'</h2>'+
    '<table><thead><tr><th>'+t('geral.nome')+'</th><th>'+t('termos.th_cpf')+'</th><th style="text-align:center">'+t('termos.th_cotas')+'</th><th style="text-align:center">'+t('termos.th_percentual')+'</th><th style="text-align:right">'+t('termos.th_valor_pago')+'</th><th>'+t('termos.th_assinatura')+'</th></tr></thead>'+
    '<tbody>'+linhasParticipantes+'</tbody></table>'+
    '<div style="font-size:9.5px;color:#555;margin:3px 0 8px">'+t('termos.nota_valor_pago')+'</div>'+
    '<h2>'+t('termos.h2_objeto')+'</h2>'+
    '<p>'+t('termos.p_objeto_a')+
    (concursosVinc.length?t('termos.nos_seguintes_concursos',{lista:esc(concursosVinc.join('; '))}):'.')+'</p>'+
    '<h2>'+t('termos.h2_responsabilidade_administrador')+'</h2>'+
    '<p>'+t('termos.p_responsabilidade_administrador')+'</p>'+
    '<h2>'+t('termos.h2_divisao_dos_premios')+'</h2>'+
    '<p>'+t(info.faixas_ativas===false?'termos.p_divisao_dos_premios_sem_faixas':'termos.p_divisao_dos_premios')+'</p>'+
    (info.faixas_ativas===false?'':_exemploFaixasHtmlEstatico(_faixa1PorCotaEstimada(info.faixa1_percentual,info.preco_cota),info.faixa2_teto,info.preco_cota,info.reserva_transferencia_auto,info.faixa1_percentual))+
    '<h2>'+t('termos.h2_declaracao_consentimento')+'</h2>'+
    '<p>'+t('termos.p_declaracao_consentimento')+'</p>'+
    '<h2>'+t('termos.h2_data_e_assinaturas')+'</h2>'+
    '<p>'+esc(info.bolao_nome||t('boloes.bolao_fallback'))+', '+dataEmissao+'.</p>'+
    (function(){
      var _pAdmin=_acharParticipanteQueEhAdmin(participantes, info.admin_cpf, info.admin_nome, function(p){return p.cpf;}, function(p){return p.nome;});
      return _htmlLinhasAssinaturas([{
        nome:(info.admin_nome||t('boloes.administrador'))+t('termos.administrador_parentese'),
        png:_pAdmin?(_pAdmin.termos_assinatura_png||null):null,
        data:_pAdmin&&_pAdmin.termos_aceitos_em?fmtData(_pAdmin.termos_aceitos_em):null
      }].concat(participantes.map(function(p){
        return {nome:p.nome, png:p.termos_assinatura_png||null, data:p.termos_aceitos_em?fmtData(p.termos_aceitos_em):null};
      })));
    })();
  corpo+=_docRodapeVersaoHtml();
  if(retornarHtml){ return {titulo:t('termos.titulo_doc_termo_constituicao',{nome:info.bolao_nome||t('boloes.bolao_fallback')}), corpo:corpo}; }
  var html=headStyle+printBar+corpo+'</body></html>';
  _abrirDocumento(html);
}
async function abrirDossiePremio(bolaoId){
  toast(t('boloes.gerando_dossie'));
  var termo, jogos, comprovantes;
  try{
    termo=await abrirTermoConstituicao(bolaoId, true);
    jogos=await _buildHtmlJogosPremiados(bolaoId);
    comprovantes=await _buildHtmlComprovantes(bolaoId);
  }catch(e){ console.warn('[abrirDossiePremio]',e.message); toast(t('boloes.erro_gerar_dossie_x',{msg:e.message})); return; }

  var bilhetesCorpo=await _dossSecaoSegura(function(){ return _dossDadosAoVivo(sb, bolaoId); }, esc, function(m){ return laConfirm(m, t('geral.confirmar')); });
  var secoes=[
    '<div class="dossie-sec sec-termo">'+(termo?termo.corpo:'<h1>'+t('termos.termo_constituicao_h1')+'</h1><p style="color:#999">'+t('geral.indisponivel_ponto')+'</p>')+'</div>',
    '<div class="dossie-sec sec-jogos">'+jogos.corpo+'</div>',
    '<div class="dossie-sec sec-comprovantes">'+comprovantes.corpo+'</div>',
    '<div class="dossie-sec sec-bilhetes">'+bilhetesCorpo+'</div>'
  ];
  var nomeBolao=(_ultimoInfoBolao&&_ultimoInfoBolao.bolao_nome)||t('boloes.bolao_fallback');
  var html='<html><head><meta charset="utf-8"><title>'+t('boloes.titulo_dossie_premio_x',{nome:esc(nomeBolao)})+'</title>'+
    '<style>@page{size:A4;margin:12mm}'+
    '*{-webkit-print-color-adjust:exact!important;print-color-adjust:exact!important;color-adjust:exact!important}'+
    'body{padding:0;margin:0;font-family:Arial,sans-serif;color:#111}'+
    '.dossie-sec{padding:10px 14px;page-break-before:always}.dossie-sec:first-child{page-break-before:auto}'+
    '.sec-termo{font-family:Georgia,\'Times New Roman\',serif;line-height:1.55;font-size:12.5px}'+
    '.sec-termo h1{font-size:16px;text-align:center;letter-spacing:.03em;margin:0 0 4px}'+
    '.sec-termo .sub{text-align:center;color:#666;font-size:10px;margin-bottom:18px}'+
    '.sec-termo h2{font-size:12.5px;margin:16px 0 6px;border-bottom:1px solid #ccc;padding-bottom:2px}'+
    '.sec-termo table{width:100%;border-collapse:collapse;font-size:11px;margin-top:4px}'+
    '.sec-termo th{background:#f0f0f0;text-align:left;padding:5px 7px;border-bottom:1px solid #999}'+
    '.sec-termo td{padding:5px 7px;border-bottom:1px solid #ddd}'+
    '.sec-termo .box{background:#f7f7f5;border:1px solid #e0e0dc;border-radius:5px;padding:8px 12px;margin-bottom:6px}'+
    '.sec-termo .assinaturas-linha{display:flex;justify-content:center;margin-top:34px}'+
    '.sec-termo .assinatura{flex:0 0 45%;text-align:center}'+
    '.sec-termo .assinatura+.assinatura{margin-left:10mm}'+
    '.sec-termo .assinatura .linha{border-top:1px solid #333;margin-top:32px;padding-top:4px;font-size:10.5px}'+
    _dossieCssJogos()+
    '.sec-comprovantes h1{margin:0 0 2px;font-size:18px}'+
    '.sec-comprovantes .sub{color:#555;font-size:11px;margin-bottom:10px}'+
    '.sec-comprovantes .grid{display:grid;grid-template-columns:repeat(4,1fr);gap:5mm}'+
    '.sec-comprovantes .item{border:1px solid #ddd;border-radius:4px;padding:3px;break-inside:avoid;page-break-inside:avoid}'+
    '.sec-comprovantes .item img{width:100%;height:58mm;object-fit:contain;display:block}'+
    '.sec-comprovantes .item-pdf{height:58mm;display:flex;align-items:center;justify-content:center;text-align:center;font-size:9px;color:#555;padding:4px}'+
    '.sec-comprovantes .cap{font-size:8px;color:#555;text-align:center;margin-top:2px;line-height:1.3}'+
    '@media print{#print-bar{display:none!important}#print-spacer{display:none!important}}</style></head><body>'+
    '<div id="print-bar" style="position:fixed;top:0;left:0;right:0;background:#1a1f2e;color:#fff;padding:10px 16px;display:flex;align-items:center;gap:12px;z-index:9999;box-shadow:0 2px 8px rgba(0,0,0,.3)">'+
      '<button onclick="window.print()" style="border:none;border-radius:11px;padding:9px 20px;background:#16a34a;color:#fff;font-size:14px;font-weight:700;cursor:pointer">'+_ic('impressora',16)+' '+t('geral.imprimir')+'</button>'+
      '<span style="font-size:12px;color:#ccc">'+t('boloes.termo_relatorio_comprovantes_documento_so')+'</span>'+
      '<button onclick="window.close()" style="margin-left:auto;border:1px solid #444;border-radius:11px;padding:9px 16px;background:transparent;color:#fff;font-size:13px;font-weight:600;cursor:pointer">'+t('geral.fechar')+'</button>'+
    '</div><div id="print-spacer" style="height:52px"></div>'+
    secoes.join('')+
    '</body></html>';
  _abrirDocumento(html);
}
async function _rbGerarRelatorioBolao(bolaoId, retornarHtml, soPremiados, fonte){
  if(!retornarHtml) toast(t('geral.carregando_pontos'));
  try{
    var [bolaoResp, participantesResp, dadosAoVivo, premiosTodos] = await Promise.all([
      fonte ? Promise.resolve({data:fonte.bolao}) : sb.from('boloes').select('nome,modalidade,ativado_em,arrecadacao_total,tipo_organizacao,admin_nome,admin_telefone,admin_pix,admin_pix_tipo,admin_cotas,admin_percentual_premio,valor_fixo_organizacao,semana_inicio,semana_fim,data_hora_encerramento').eq('id',bolaoId).maybeSingle(),
      fonte ? Promise.resolve({data:fonte.participantes}) : sb.from('bolao_participantes').select('nome,cotas,valor_cota,status_pag,status,is_admin').eq('bolao_id',bolaoId).is('deleted_at',null).order('created_at',{ascending:true}),
      _buscarDadosBolaoAoVivo(bolaoId),
      _buscarPremiosTodos()
    ]);
    if(bolaoResp.error||!bolaoResp.data) throw new Error(bolaoResp.error?bolaoResp.error.message:'—');
    var bolao=bolaoResp.data;
    var participantes=participantesResp.data||[];
    var ativos=participantes.filter(function(p){ return p.status!=='inativo'; });
    var todosJogos=(dadosAoVivo&&dadosAoVivo.jogos)||[];
    var rodadas=(dadosAoVivo&&dadosAoVivo.rodadas)||[];
    var jogosParaListagem = soPremiados ? todosJogos.filter(function(j){ return j.premiado; }) : todosJogos;

    // ── Financeiro (mesmas fórmulas do Desktop, _calcValorCotaAuto/_calcMeuSaldoPorParticipante) ──
    var tipoOrg=bolao.tipo_organizacao;
    var cotasAdmin=(tipoOrg==='cotas')?(bolao.admin_cotas==null?1:bolao.admin_cotas):0;
    var valorFixoOrg=(tipoOrg==='fixo')?(bolao.valor_fixo_organizacao||0):0;
    var fatorPercentual=(tipoOrg==='percentual')?(1-((bolao.admin_percentual_premio==null?10:bolao.admin_percentual_premio)/100)):1;
    var pagos=ativos.filter(function(p){ return p.status_pag==='pago'; });
    var cotasPagas=pagos.reduce(function(a,p){ return a+(p.cotas||0); },0)+cotasAdmin;
    var custoTotal=rodadas.reduce(function(a,r){ return a+Number(r.custo||0); },0);
    var valorCotaReal=cotasPagas>0?Math.round((custoTotal/cotasPagas)*100)/100:0;
    var arrecadacao=Number(bolao.arrecadacao_total||0);
    var saldoRestante=arrecadacao-custoTotal;
    var nAtivos=ativos.length;
    var valorRateioPorPart=tipoOrg==='fixo'
      ? (valorFixoOrg>0&&nAtivos>0?valorFixoOrg/nAtivos:0)
      : (cotasAdmin>0&&nAtivos>0?(cotasAdmin*valorCotaReal)/nAtivos:0);
    var pctPorCota=cotasPagas>0?(100/cotasPagas):0;
    var dataEmissao=new Date().toLocaleString('pt-BR');

    // ── Ficha financeira: linha do admin (isento) + 1 linha por COTA ──
    var refSeq=0, linhasFinanc='', totalValorPago=0, totalSaldo=0, totalContrib=0;
    if(cotasAdmin>0){
      linhasFinanc+='<tr style="background:#fff7e0"><td style="text-align:center">—</td><td>'+_ic('estrela','1.15em')+' '+esc(bolao.admin_nome||t('boloes.administrador_parenteses'))+'</td>'+
        '<td style="text-align:center">'+cotasAdmin+'</td><td style="text-align:right">—</td><td style="text-align:right">—</td><td style="text-align:right">—</td>'+
        '<td style="text-align:center">—</td><td style="text-align:right">—</td>'+
        '<td style="text-align:center;color:#b8860b;font-weight:700">'+t('boloes.isento_maiusc')+'</td></tr>';
    }
    ativos.forEach(function(p){
      var pago=p.status_pag==='pago';
      var qtd=Math.max(1,p.cotas||1);
      var orgRateioCota=(pago&&qtd>0)?(valorRateioPorPart/qtd):0;
      var valorPagoCota=pago?(valorCotaReal+orgRateioCota):0;
      var meuSaldoP=pago?((p.valor_cota||0)-valorCotaReal*qtd):0;
      totalValorPago+=pago?qtd*valorPagoCota:0; totalSaldo+=meuSaldoP; totalContrib+=pago?(p.valor_cota||0):0;
      for(var c=0;c<qtd;c++){
        refSeq++;
        var primeira=(c===0);
        linhasFinanc+='<tr>'+
          '<td style="text-align:center;color:#888">'+refSeq+'</td>'+
          '<td>'+(primeira?esc(p.nome):'<span style="color:#888;font-style:italic">'+esc(p.nome)+'</span>')+'</td>'+
          '<td style="text-align:center">'+(primeira?qtd:t('termos.cota_n',{n:c+1}))+'</td>'+
          '<td style="text-align:right">'+(primeira?_bMoney(pago?(p.valor_cota||0):0):'—')+'</td>'+
          '<td style="text-align:right">'+_bMoney(valorPagoCota)+'</td>'+
          '<td style="text-align:right;color:'+(primeira?(meuSaldoP>=0?'#16a34a':'#dc2626'):'#888')+';font-weight:700">'+(primeira?(meuSaldoP>=0?'':'-')+_bMoney(Math.abs(meuSaldoP)):'—')+'</td>'+
          '<td style="text-align:center;color:#16a34a">'+(orgRateioCota>0?'+ '+_bMoney(orgRateioCota):_bMoney(0))+'</td>'+
          '<td style="text-align:right">'+_bMoney(pago?valorCotaReal:0)+'</td>'+
          '<td style="text-align:center;color:'+(pago?'#16a34a':'#dc2626')+';font-weight:700">'+(pago?t('boloes.pago_maiusc'):t('boloes.pendente_maiusc'))+'</td>'+
        '</tr>';
      }
    });
    var totalCotasImp=ativos.reduce(function(a,p){ return a+(p.cotas||0); },0)+cotasAdmin;
    var corSaldoTotal=totalSaldo>=0?'#16a34a':'#dc2626';
    var tfootFinanc='<tfoot><tr><td style="text-align:center">'+refSeq+'</td><td>'+t('termos.total_n_mais_admin',{n:ativos.length})+'</td>'+
      '<td style="text-align:center">'+totalCotasImp+'</td><td style="text-align:right">'+_bMoney(totalContrib)+'</td><td style="text-align:right">'+_bMoney(totalValorPago)+'</td>'+
      '<td style="text-align:right;color:'+corSaldoTotal+'">'+(totalSaldo<0?'-':'')+_bMoney(Math.abs(totalSaldo))+'</td>'+
      '<td style="text-align:center">'+_bMoney(valorRateioPorPart*pagos.length)+'</td>'+
      '<td style="text-align:right">'+_bMoney(pagos.reduce(function(a,p){ return a+(p.cotas||0)*valorCotaReal; },0))+'</td><td></td></tr></tfoot>';

    // ── Resumo por loteria (topo): prêmio estimado/especial + concursos vinculados + legenda ──
    var statusPorCombo={};
    todosJogos.forEach(function(j){ statusPorCombo[j.loteria+'|'+j.concurso]=j.status; });
    var concursosPorLoteria={}, ordemLoteriaHeader=[];
    rodadas.forEach(function(r){
      if(!concursosPorLoteria[r.loteria]){ concursosPorLoteria[r.loteria]=[]; ordemLoteriaHeader.push(r.loteria); }
      concursosPorLoteria[r.loteria].push({concurso:r.concurso, status:statusPorCombo[r.loteria+'|'+r.concurso]||'vigente'});
    });
    // BUG real encontrado ao vivo (2026-09-17, relatado pelo usuário): um
    // bolão pode ter VÁRIOS concursos da mesma loteria vinculados ao longo
    // do tempo (ex.: 3777, 3780-Independência e 3782) — a versão antiga
    // checava se QUALQUER um deles era especial e usava esse valor pro
    // resumo inteiro, então um concurso especial já ENCERRADO (3780)
    // continuava aparecendo como "prêmio estimado" mesmo depois de a
    // loteria já ter avançado pro concurso 3782 (comum, sorteado por
    // último) — mostrava R$300 milhões pra um sorteio comum de verdade já
    // finalizado. Corrigido pra só aplicar o valor especial quando o
    // concurso MAIS RECENTE vinculado (concursosArr já vem ordenado
    // ascendente) é de fato o catalogado como especial.
    function _rbPremioEstimadoLoteria(lot,concursosArr){
      var especial=CONCURSOS_ESPECIAIS_PREMIO_PWA[lot];
      if(especial && concursosArr.length){
        var cnUltimo=parseInt(concursosArr[concursosArr.length-1].concurso,10);
        if(especial[cnUltimo]!=null) return _bMoney(especial[cnUltimo]);
      }
      var p=premiosTodos[lot];
      return p?(p.estimativa||'—'):'—';
    }
    var resumoLoteriaHtml=ordemLoteriaHeader.length
      ? ordemLoteriaHeader.map(function(lot){
          var concursosOrd=(concursosPorLoteria[lot]||[]).slice().sort(function(a,b){ return Number(a.concurso)-Number(b.concurso); });
          var lista=concursosOrd.map(function(c){ return c.concurso; }).join(',');
          return '<span style="color:'+((LOTERIA_COR[lot]&&LOTERIA_COR[lot].bg)||'#333')+';font-weight:700">'+esc(loterianome(lot))+'</span>: '+_rbPremioEstimadoLoteria(lot,concursosOrd)+
            ' <span style="color:#888;font-size:9px">'+t('termos.conc_dot',{lista:esc(lista)})+'</span>';
        }).join(' &nbsp;·&nbsp; ')
      : '<span style="color:#999">'+t('termos.nenhuma_loteria_vinculada_ainda')+'</span>';
    var legendaHtml=ordemLoteriaHeader.length
      ? '<div style="font-size:10px;color:#666;margin:2px 0 8px;display:flex;flex-wrap:wrap;align-items:center;gap:14px">'+
          '<span><span style="color:#dc2626">'+_ic('confirmado','1.15em')+'</span> <b>'+t('termos.legenda_concurso_ja_sorteado')+'</b></span>'+
          '<span><span style="display:inline-block;width:9px;height:9px;border-radius:50%;background:#16a34a;vertical-align:middle"></span> <b>'+t('termos.legenda_concurso_ainda_vigente')+'</b></span>'+
          '<span><span style="color:#b8860b">'+_ic('trofeu','1.15em')+'</span> <b style="color:#b8860b">'+t('termos.legenda_jogo_premiado')+'</b></span>'+
        '</div>'
      : '';
    var adminBoxHtml='<div class="admin-box"><b>'+t('termos.administrador_dois_pontos')+'</b> '+esc(bolao.admin_nome||'—')+
      ' &nbsp;·&nbsp; <b>'+t('termos.tel_dois_pontos')+'</b> '+esc(bolao.admin_telefone||'—')+
      ' &nbsp;·&nbsp; <b>PIX'+(bolao.admin_pix_tipo?(' ('+({cpf:'CPF',cnpj:'CNPJ',telefone:t('geral.telefone'),email:t('geral.email'),aleatoria:t('geral.aleatoria')}[bolao.admin_pix_tipo]||'')+')'):'')+':</b> '+esc(bolao.admin_pix||'—')+'</div>';

    // ── Tabelas por loteria (%/cota + prêmio apurado) — TODAS as loterias vinculadas ──
    var jogosPorLoteria={}, ordemLoteria=[];
    todosJogos.forEach(function(j){
      if(!jogosPorLoteria[j.loteria]){ jogosPorLoteria[j.loteria]={premioReal:0}; ordemLoteria.push(j.loteria); }
      if(j.premiado) jogosPorLoteria[j.loteria].premioReal+=(j.valor||0);
    });
    var tabelasPorLoteriaHtml='';
    if(ativos.length && pctPorCota>0){
      tabelasPorLoteriaHtml=ordemLoteria.map(function(lot){
        var L=jogosPorLoteria[lot];
        var linhasL='';
        if(cotasAdmin>0){
          var pctAdminL=pctPorCota*cotasAdmin;
          linhasL+='<tr style="background:#fff7e0"><td>'+_ic('estrela','1.15em')+' '+esc(bolao.admin_nome||t('boloes.administrador_parenteses'))+'</td><td style="text-align:center">'+pctAdminL.toFixed(2)+'%</td><td style="text-align:right">'+_bMoney(L.premioReal*pctAdminL/100)+'</td><td style="text-align:center;color:#b8860b;font-weight:700">'+t('boloes.isento_maiusc')+'</td></tr>';
        }
        linhasL+=pagos.map(function(p){
          var pctCotaP=pctPorCota*Math.max(1,p.cotas||1);
          return '<tr><td>'+esc(p.nome)+'</td><td style="text-align:center">'+pctCotaP.toFixed(2)+'%</td><td style="text-align:right">'+_bMoney(L.premioReal*pctCotaP/100*fatorPercentual)+'</td><td style="text-align:center;color:#16a34a;font-weight:700">'+t('boloes.pago_maiusc')+'</td></tr>';
        }).join('');
        return '<div class="grupo-loteria">'+t('boloes.loteria_premio_apurado',{nome:esc(loterianome(lot)),valor:_bMoney(L.premioReal)})+'</div>'+
          '<table><thead><tr><th>'+t('termos.th_participante')+'</th><th style="text-align:center">'+t('termos.th_pct_cota')+'</th><th style="text-align:right">'+t('boloes.th_premio')+'</th><th style="text-align:center">'+t('boloes.th_pagamento')+'</th></tr></thead><tbody>'+linhasL+'</tbody></table>';
      }).join('');
    }

    // ── Somatório dos Prêmios Recebidos (sempre só premiados, independe de soPremiados) ──
    var jogosPremiadosOnly=todosJogos.filter(function(j){ return j.premiado; });
    var totalPremio=jogosPremiadosOnly.reduce(function(a,j){ return a+(j.valor||0); },0);
    var somatorioHtml='';
    if(ativos.length && pctPorCota>0 && totalPremio>0){
      var linhasSom='';
      if(cotasAdmin>0){
        var pctAdminS=pctPorCota*cotasAdmin;
        linhasSom+='<tr style="background:#fff7e0"><td>'+_ic('estrela','1.15em')+' '+esc(bolao.admin_nome||t('boloes.administrador_parenteses'))+'</td><td style="text-align:center">'+pctAdminS.toFixed(2)+'%</td><td style="text-align:right;font-weight:700">'+_bMoney(totalPremio*pctAdminS/100)+'</td></tr>';
      }
      linhasSom+=pagos.map(function(p){
        var pctCotaP=pctPorCota*Math.max(1,p.cotas||1);
        return '<tr><td>'+esc(p.nome)+'</td><td style="text-align:center">'+pctCotaP.toFixed(2)+'%</td><td style="text-align:right;font-weight:700;color:#16a34a">'+_bMoney(totalPremio*pctCotaP/100*fatorPercentual)+'</td></tr>';
      }).join('');
      somatorioHtml='<div class="grupo-loteria">'+t('boloes.somatorio_premios_total_x',{valor:_bMoney(totalPremio),n:jogosPremiadosOnly.length,s:jogosPremiadosOnly.length!==1?'s':''})+'</div>'+
        '<table><thead><tr><th>'+t('termos.th_participante')+'</th><th style="text-align:center">'+t('termos.th_pct_cota')+'</th><th style="text-align:right">'+t('boloes.th_total_recebido')+'</th></tr></thead><tbody>'+linhasSom+'</tbody></table>';
    }

    // ── Jogos do Bolão / Jogos Premiados — TODOS os jogos por padrão
    // (status FINALIZADO/VIGENTE/🏆 inline), ou só premiados quando
    // soPremiados=true (chamado pelo Dossiê do Prêmio) ──
    // Achado ao vivo (2026-09-16, comparando com o relatório do Desktop):
    // agrupar por loteria+concurso (como a versão anterior fazia) espalhava
    // a MESMA loteria em vários pontos da lista, fora de ordem — o Desktop
    // agrupa só por LOTERIA (um bloco só por loteria, com TODOS os
    // concursos dela dentro), com um cabeçalho "Loteria — Concurso(s) ✓
    // 3050  ✓ 3051  ● 3059" listando o status de cada concurso vinculado,
    // e cada jogo individual mostra seu PRÓPRIO status inline (pode haver
    // jogos já sorteados e vigentes misturados na mesma loteria).
    var jogosHtml='';
    if(jogosParaListagem.length){
      var porLot={}, ordemLotJ=[];
      jogosParaListagem.forEach(function(j){
        if(!porLot[j.loteria]){ porLot[j.loteria]={itens:[]}; ordemLotJ.push(j.loteria); }
        porLot[j.loteria].itens.push(j);
      });
      jogosHtml=ordemLotJ.map(function(lot){
        var g=porLot[lot];
        var statusPorConcurso={};
        g.itens.forEach(function(j){ statusPorConcurso[j.concurso]=j.status; });
        var concursosOrdJ=Object.keys(statusPorConcurso).sort(function(a,b){ return Number(a)-Number(b); });
        var concursosStatusHtml=concursosOrdJ.map(function(cn){
          var sym=statusPorConcurso[cn]==='sorteado'
            ? '<span style="color:#dc2626;font-weight:900">'+_ic('confirmado','1.15em')+'</span>'
            : '<span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:#16a34a;vertical-align:middle"></span>';
          return sym+' '+esc(cn);
        }).join('&nbsp; ');
        // "Só premiados" (Dossiê): maior prêmio primeiro. Senão, concurso
        // mais recente primeiro — mesmo critério do Desktop nos dois casos.
        var itensOrdJ=g.itens.slice().sort(soPremiados
          ? function(a,b){ return (b.valor||0)-(a.valor||0); }
          : function(a,b){ return Number(b.concurso)-Number(a.concurso); });
        return '<div class="grupo-loteria">'+esc(loterianome(lot))+t('termos.concurso_s_dois_pontos')+concursosStatusHtml+'</div>'+
          itensOrdJ.map(function(j){
            var extrasJ=j.extras||{};
            var sorteadas=(j.dezenasSorteadas)?new Set(j.dezenasSorteadas.map(Number)):null;
            var trevosSort=(j.trevosSorteados)?new Set(j.trevosSorteados.map(Number)):null;
            var extraSort=(j.bolaExtraSorteada!=null)?Number(j.bolaExtraSorteada):null;
            var ssColsJ = j.loteria==='supersete' ? _ssColsResolver(extrasJ, j.numeros) : null;
            var dsDuplaJ = _duplaSorteios(j);
            var bolinhas = ssColsJ
              ? _ssColsBolinhasHtml(ssColsJ, j.loteria, j.dezenasSorteadas, true)
              : (dsDuplaJ ? _bolinhasDuplaHtml(j,dsDuplaJ,'#666') : (j.numeros||[]).map(function(n){ return bolinhaLoteria(n,j.loteria,sorteadas?sorteadas.has(Number(n)):false); }).join(''));
            var trevosHtml=(j.trevos&&j.trevos.length)?' <span style="font-size:10px;color:#888">'+t('jogo.trevo_abrev')+'</span> '+j.trevos.map(function(n){return bolinha(n,TREVO_COR,null,trevosSort?trevosSort.has(Number(n)):false);}).join(''):'';
            var extraHtml=(extrasJ.extra!=null)?' <span style="font-size:10px;color:#888">+</span> '+bolinha(extrasJ.extra,BOLA_EXTRA_COR[j.loteria]||'#00BCD4',null,extraSort!=null?extraSort===Number(extrasJ.extra):false):'';
            var mesTimeCor=_mesTimeCorRotulo(j.loteria, extrasJ, j);
            var mesTimeHtml=mesTimeCor?(' <span style="font-size:9px;padding:2px 6px;border-radius:11px;background:'+mesTimeCor.bg+';color:'+mesTimeCor.fg+'">'+esc(mesTimeCor.rotulo)+'</span>'):'';
            var statusHtml = j.premiado
              ? ' <span style="color:#b8860b;font-weight:800;font-size:12px;white-space:nowrap">'+_ic('trofeu',12,'#b8860b')+' '+_bMoney(j.valor)+'</span>'
              : (j.status==='sorteado'
                  ? ' <span style="margin-left:4px;white-space:nowrap"><span style="color:#dc2626;font-weight:900">'+_ic('confirmado','1.15em')+'</span> <span style="font-size:9px;color:#dc2626">'+t('termos.finalizado_maiusc')+'</span></span>'
                  : ' <span style="margin-left:4px;white-space:nowrap"><span style="display:inline-block;width:9px;height:9px;border-radius:50%;background:#16a34a;vertical-align:middle"></span> <span style="font-size:9px;color:#16a34a">'+t('termos.vigente_maiusc')+'</span></span>');
            if(j.provisorio && !j.premiado) statusHtml = _jogoProvisorioChip(j);
            var espelhoHtml = j.isEspelho ? ' <span style="font-size:9px;font-weight:800;color:#7c3aed">'+_iconizaTexto(t('boloes.badge_espelho'))+'</span>' : '';
            // Rótulo "#concurso" no início de cada linha (igual ao Desktop)
            // — necessário porque, agrupando por LOTERIA (não mais por
            // loteria+concurso), uma mesma loteria mistura jogos de vários
            // concursos numa lista só; sem isso não dava pra saber a qual
            // sorteio cada linha pertence.
            var concursoLabelJ='<b style="margin-right:4px;color:#666">#'+esc(j.concurso)+'</b>';
            return '<div class="linha-jogo">'+concursoLabelJ+bolinhas+trevosHtml+extraHtml+mesTimeHtml+espelhoHtml+statusHtml+'</div>';
          }).join('');
      }).join('');
    }
    var qtdJogosListagem=jogosParaListagem.length;
    var tituloSecaoJogosH2=qtdJogosListagem
      ? (soPremiados ? t('boloes.jogos_premiados_n',{n:qtdJogosListagem}) : t('boloes.jogos_do_bolao_n',{n:qtdJogosListagem}))
      : (soPremiados ? t('boloes.trofeu_jogos_premiados') : t('boloes.aba_jogos'));

    // ── Histórico de Rodadas + Gastos Diários (reuso 1:1 do padrão já usado no Dossiê do participante, _buildHtmlJogosPremiados) ──
    var historicoRodadasHtml='', gastosDiariosHtml='';
    if(rodadas.length){
      var rodadasOrdenadas=rodadas.slice().sort(function(a,b){ return new Date(b.vinculadoEm)-new Date(a.vinculadoEm); });
      var linhasRod=rodadasOrdenadas.map(function(r){
        var qtdJogosR=todosJogos.filter(function(j){ return j.loteria===r.loteria&&j.concurso===r.concurso; }).length;
        var vincFmt=r.vinculadoEm?new Date(r.vinculadoEm).toLocaleDateString('pt-BR'):'—';
        var sorteioFmt=r.data?esc(r.data):'—';
        return '<tr><td>'+esc(loterianome(r.loteria))+'</td><td style="text-align:center">'+esc(r.concurso)+'</td>'+
          '<td style="text-align:center">'+qtdJogosR+'</td><td style="text-align:right">'+_bMoney(r.custo)+'</td>'+
          '<td style="text-align:center">'+vincFmt+'</td><td style="text-align:center">'+sorteioFmt+'</td></tr>';
      }).join('');
      historicoRodadasHtml='<div class="grupo-loteria">'+t('termos.h2_historico_rodadas')+'</div>'+
        '<table><thead><tr><th>'+t('termos.th_loteria')+'</th><th style="text-align:center">'+t('termos.th_concurso')+'</th><th style="text-align:center">'+t('termos.th_jogos')+'</th><th style="text-align:right">'+t('termos.th_custo')+'</th><th style="text-align:center">'+t('termos.th_vinculado_em')+'</th><th style="text-align:center">'+t('termos.th_data_sorteio')+'</th></tr></thead><tbody>'+linhasRod+'</tbody></table>';
      var gastosPorDia={};
      rodadas.forEach(function(r){
        if(!r.vinculadoEm) return;
        var dia=_dataContabilVinculo(r.vinculadoEm,bolao.semana_inicio,bolao.semana_fim).toLocaleDateString('pt-BR');
        gastosPorDia[dia]=(gastosPorDia[dia]||0)+(r.custo||0);
      });
      var diasOrdenados=Object.keys(gastosPorDia).sort(function(a,b){
        var pa=a.split('/'),pb=b.split('/');
        return new Date(pb[2],pb[1]-1,pb[0])-new Date(pa[2],pa[1]-1,pa[0]);
      });
      if(diasOrdenados.length){
        gastosDiariosHtml='<div class="grupo-loteria">'+t('termos.h2_gastos_diarios')+'</div>'+
          '<table><thead><tr><th>'+t('termos.th_data')+'</th><th style="text-align:right">'+t('termos.th_total_gasto')+'</th></tr></thead><tbody>'+
          diasOrdenados.map(function(dia){ return '<tr><td>'+dia+'</td><td style="text-align:right;font-weight:700">'+_bMoney(gastosPorDia[dia])+'</td></tr>'; }).join('')+
          '</tbody></table>';
      }
    }

    var headStyle='<html><head><meta charset="utf-8"><title>'+esc(t('boloes.relatorio_do_bolao_h1')+' — '+bolao.nome)+'</title>'+
      '<style>@page{size:A4;margin:14mm} body{font-family:Arial,sans-serif;color:#111;font-size:12px;line-height:1.5;padding:0;margin:0}'+
      'h1{font-size:18px;margin:0 0 2px}h2{font-size:13px;margin:16px 0 4px}.sub{color:#666;font-size:11px;margin-bottom:14px}'+
      'table{width:100%;border-collapse:collapse;font-size:11px;margin:6px 0 14px}'+
      'th{background:#f0f0f0;text-align:left;padding:5px 7px;border-bottom:1px solid #999}'+
      'td{padding:5px 7px;border-bottom:1px solid #ddd}tfoot td{font-weight:700;border-top:2px solid #999}'+
      '.fin{background:#f7f7f5;border:1px solid #e0e0dc;border-radius:6px;padding:8px 12px}'+
      '.fin .row{display:flex;justify-content:space-between;padding:3px 0}'+
      '.admin-box{background:#f4f6f8;border-radius:6px;padding:6px 12px;margin-bottom:10px;font-size:11px}'+
      '.grupo-loteria{font-weight:700;font-size:10px;color:#666;margin:10px 0 4px}'+
      '.linha-jogo{display:flex;flex-wrap:wrap;align-items:center;gap:2px;padding:6px 8px;border:1px solid #ddd;border-radius:6px;margin-bottom:5px}'+
      '@media print{#print-bar{display:none!important}#print-spacer{display:none!important}}</style></head><body>';
    var printBar='<div id="print-bar" style="position:fixed;top:0;left:0;right:0;background:#1a1f2e;color:#fff;padding:10px 16px;display:flex;align-items:center;gap:12px;z-index:9999">'+
        '<button onclick="window.print()" style="border:none;border-radius:11px;padding:9px 20px;background:#16a34a;color:#fff;font-size:14px;font-weight:700;cursor:pointer">'+_ic('impressora',16)+' '+t('geral.imprimir')+'</button>'+
        '<button onclick="window.close()" style="margin-left:auto;border:1px solid #444;border-radius:11px;padding:9px 16px;background:transparent;color:#fff;font-size:13px;font-weight:600;cursor:pointer">'+t('geral.fechar')+'</button>'+
      '</div><div id="print-spacer" style="height:52px"></div>';
    var corpo='<h1>'+t('boloes.relatorio_do_bolao_h1')+'</h1>'+
      '<div class="sub">'+esc(bolao.nome)+' · '+dataEmissao+'</div>'+
      legendaHtml+
      '<div class="fin">'+resumoLoteriaHtml+
        '<br><b>'+t('termos.saldo_restante_dois_pontos')+'</b> <span style="color:'+(saldoRestante>=0?'#16a34a':'#dc2626')+';font-weight:700">'+_bMoney(saldoRestante)+'</span>'+
        ' <span style="color:#888;font-size:9px">'+t('termos.arrecadacao_custo_jogos',{arrec:_bMoney(arrecadacao),custo:_bMoney(custoTotal)})+'</span>'+
      '</div>'+
      adminBoxHtml+
      '<h2>'+t('boloes.participantes')+'</h2>'+
      '<table><thead><tr><th>'+t('boloes.th_refer')+'</th><th>'+t('geral.nome')+'</th><th style="text-align:center">'+t('boloes.th_qtd_cotas')+'</th><th style="text-align:right">'+t('termos.th_contribuicao_paga')+'</th><th style="text-align:right">'+t('termos.th_custo_por_cota')+'</th><th style="text-align:right">'+t('boloes.th_meu_saldo')+'</th><th style="text-align:center">'+t('termos.th_organizacao')+'</th><th style="text-align:right">'+t('termos.th_cota_simples')+'</th><th style="text-align:center">'+t('boloes.th_pagamento')+'</th></tr></thead><tbody>'+linhasFinanc+'</tbody>'+tfootFinanc+'</table>'+_docNotaConciliacaoHtml()+
      tabelasPorLoteriaHtml+somatorioHtml+
      '<h2 style="color:'+(soPremiados?'#b8860b':'#111')+'">'+esc(tituloSecaoJogosH2)+'</h2>'+
      (jogosHtml||'<p style="color:#999">'+t('boloes.nenhum_jogo_vinculado_bolao_ate_momento')+'</p>')+
      historicoRodadasHtml+gastosDiariosHtml;
    corpo+=_docRodapeVersaoHtml();
    var _resumoDoc={nome:bolao.nome, semanaInicio:bolao.semana_inicio, semanaFim:bolao.semana_fim, prazo:bolao.data_hora_encerramento, ativadoEm:bolao.ativado_em, nParticipantes:ativos.length, nPagos:pagos.length, cotasTotal:totalCotasImp, contribuicoes:totalContrib, arrecadacao:arrecadacao, custo:custoTotal, saldo:saldoRestante, nPremiados:jogosPremiadosOnly.length, totalPremio:totalPremio, nBilhetes:((dadosAoVivo&&dadosAoVivo.bilhetes)||[]).length};
    var _premiadosDoc=jogosPremiadosOnly.map(function(j){ return {loteria:j.loteria, concurso:j.concurso, numeros:j.numeros, resultado:j.dezenasSorteadas, acertos:j.acertos, valor:j.valor, data:j.dataSorteio}; });
    if(retornarHtml) return {titulo:t('boloes.relatorio_do_bolao_h1')+' — '+bolao.nome, corpo:corpo, resumo:_resumoDoc, premiados:_premiadosDoc};
    var html=headStyle+printBar+corpo+'</body></html>';
    _abrirDocumento(html);
  }catch(e){ toast(t('organizador.erro_gerar_relatorio',{msg:e.message})); }
}
async function _rbGerarTermoConstituicao(bolaoId, retornarHtml){
  toast(t('geral.carregando_pontos'));
  try{
    var [bolaoResp, participantesResp, concursosResp] = await Promise.all([
      sb.from('boloes').select('nome,admin_nome,admin_cpf,admin_cpf_tipo,tipo_organizacao,admin_cotas,semana_inicio,semana_fim,faixa1_teto,faixa1_percentual,faixa2_teto,preco_cota,reserva_transferencia_auto,faixas_ativas,ativado_em,data_hora_encerramento').eq('id',bolaoId).maybeSingle(),
      sb.from('bolao_participantes').select('nome,cpf,cotas,valor_cota,termos_assinatura_png,termos_aceitos_em').eq('bolao_id',bolaoId).eq('status','ativo').is('deleted_at',null).order('created_at',{ascending:true}),
      sb.from('bolao_concursos').select('loteria,concurso_ref,data').eq('bolao_id',bolaoId)
    ]);
    if(bolaoResp.error||!bolaoResp.data) throw new Error(bolaoResp.error?bolaoResp.error.message:'—');
    var info=bolaoResp.data;
    var participantes=participantesResp.data||[];
    var concursos=concursosResp.data||[];
    var totalCotas=participantes.reduce(function(a,p){ return a+(p.cotas||1); },0)
      + (info.tipo_organizacao==='cotas' ? (info.admin_cotas==null?1:info.admin_cotas) : 0);
    var pct=function(cotas){ return totalCotas>0?((cotas/totalCotas)*100).toFixed(2):'0,00'; };
    var v=function(x){ return x?esc(x):'<span style="color:#999">—</span>'; };
    var linhasParticipantes = participantes.map(function(p){
      var celAssinatura = p.termos_assinatura_png
        ? '<td style="text-align:center;padding:2px 7px"><img src="'+esc(p.termos_assinatura_png)+'" style="max-height:30px;max-width:120px"/><div style="font-size:8px;color:#888">'+t('termos.assinado_em',{data:fmtData(p.termos_aceitos_em)})+'</div></td>'
        : '<td style="border-bottom:1px solid #333;height:36px"></td>';
      return '<tr><td>'+esc(p.nome)+'</td><td>'+v(p.cpf)+'</td><td style="text-align:center">'+(p.cotas||1)+'</td>'+
        '<td style="text-align:center">'+pct(p.cotas||1)+'%</td><td style="text-align:right">'+_bMoney(p.valor_cota)+'</td>'+
        celAssinatura+'</tr>';
    }).join('');
    var concursosVinc = concursos.map(function(c){
      return esc(loterianome(c.loteria))+' — Concurso '+esc(c.concurso_ref)+(c.data?' ('+esc(c.data)+')':'');
    });
    var dataEmissao = new Date().toLocaleDateString('pt-BR');
    var headStyle='<html><head><meta charset="utf-8"><title>'+t('termos.titulo_doc_termo_constituicao',{nome:esc(info.nome||t('boloes.bolao_fallback'))})+'</title>'+
      '<style>@page{size:A4;margin:14mm}'+
      'body{font-family:Georgia,\'Times New Roman\',serif;color:#111;padding:0;line-height:1.55;font-size:12.5px}'+
      'h1{font-size:16px;text-align:center;letter-spacing:.03em;margin:0 0 4px}'+
      '.sub{text-align:center;color:#666;font-size:10px;margin-bottom:18px}'+
      'h2{font-size:12.5px;margin:16px 0 6px;border-bottom:1px solid #ccc;padding-bottom:2px}'+
      'table{width:100%;border-collapse:collapse;font-size:11px;margin-top:4px}'+
      'th{background:#f0f0f0;text-align:left;padding:5px 7px;border-bottom:1px solid #999}'+
      'td{padding:5px 7px;border-bottom:1px solid #ddd}'+
      '.box{background:#f7f7f5;border:1px solid #e0e0dc;border-radius:5px;padding:8px 12px;margin-bottom:6px}'+
      '.assinaturas-linha{display:flex;justify-content:center;margin-top:34px}'+
      '.assinatura{flex:0 0 45%;text-align:center}'+
      '.assinatura+.assinatura{margin-left:10mm}'+
      '.assinatura .linha{border-top:1px solid #333;margin-top:32px;padding-top:4px;font-size:10.5px}'+
      '@media print{#print-bar{display:none!important}#print-spacer{display:none!important}}</style></head><body>';
    var printBar='<div id="print-bar" style="position:fixed;top:0;left:0;right:0;background:#1a1f2e;color:#fff;padding:10px 16px;display:flex;align-items:center;gap:12px;z-index:9999;box-shadow:0 2px 8px rgba(0,0,0,.3)">'+
        '<button onclick="window.print()" style="border:none;border-radius:11px;padding:9px 20px;background:#16a34a;color:#fff;font-size:14px;font-weight:700;cursor:pointer">'+_ic('impressora',16)+' '+t('geral.imprimir')+'</button>'+
        '<span style="font-size:12px;color:#ccc">'+t('termos.documento_governanca_aviso')+'</span>'+
        '<button onclick="window.close()" style="margin-left:auto;border:1px solid #444;border-radius:11px;padding:9px 16px;background:transparent;color:#fff;font-size:13px;font-weight:600;cursor:pointer">'+t('geral.fechar')+'</button>'+
      '</div><div id="print-spacer" style="height:52px"></div>';
    var corpo='<h1>'+t('termos.termo_constituicao_titulo_maiusc')+'</h1>'+
      '<div class="sub">'+t('termos.sub_nome_emitido_em',{nome:esc(info.nome||t('boloes.bolao_fallback')),data:dataEmissao})+
        (info.semana_inicio&&info.semana_fim?t('termos.dot_periodo_bolao',{inicio:esc(info.semana_inicio),fim:esc(info.semana_fim)}):'')+
      '</div>'+
      '<p>'+t('termos.p_constituicao_intro')+'</p>'+
      '<h2>'+t('termos.h2_administrador_do_bolao')+'</h2>'+
      '<div class="box">'+t('termos.box_admin_nome_doc',{nome:v(info.admin_nome),tipoDoc:(info.admin_cpf_tipo||'cpf')==='cnpj'?'CNPJ':'CPF',doc:v(info.admin_cpf)})+'</div>'+
      '<h2>'+t('boloes.participantes')+'</h2>'+
      '<table><thead><tr><th>'+t('geral.nome')+'</th><th>'+t('termos.th_cpf')+'</th><th style="text-align:center">'+t('termos.th_cotas')+'</th><th style="text-align:center">'+t('termos.th_percentual')+'</th><th style="text-align:right">'+t('termos.th_valor_pago')+'</th><th>'+t('termos.th_assinatura')+'</th></tr></thead>'+
      '<tbody>'+linhasParticipantes+'</tbody></table>'+
      '<div style="font-size:9.5px;color:#555;margin:3px 0 8px">'+t('termos.nota_valor_pago')+'</div>'+
      _docRegistroDatasHtml({aceites:participantes.map(function(p){ return p.termos_aceitos_em; }), totalParticipantes:participantes.length, prazo:info.data_hora_encerramento, ativadoEm:info.ativado_em})+
      '<h2>'+t('termos.h2_objeto')+'</h2>'+
      '<p>'+t('termos.p_objeto_a')+
      (concursosVinc.length?t('termos.nos_seguintes_concursos',{lista:esc(concursosVinc.join('; '))}):'.')+'</p>'+
      '<h2>'+t('termos.h2_responsabilidade_administrador')+'</h2>'+
      '<p>'+t('termos.p_responsabilidade_administrador')+'</p>'+
      '<h2>'+t('termos.h2_divisao_dos_premios')+'</h2>'+
      '<p>'+t(info.faixas_ativas===false?'termos.p_divisao_dos_premios_sem_faixas':'termos.p_divisao_dos_premios')+'</p>'+
      (info.faixas_ativas===false?'':_exemploFaixasHtmlEstatico(_faixa1PorCotaEstimada(info.faixa1_percentual,info.preco_cota),info.faixa2_teto,info.preco_cota,info.reserva_transferencia_auto,info.faixa1_percentual))+
      '<h2>'+t('termos.h2_declaracao_consentimento')+'</h2>'+
      '<p>'+t('termos.p_declaracao_consentimento')+'</p>'+
      '<h2>'+t('termos.h2_data_e_assinaturas')+'</h2>'+
      '<p>'+esc(info.nome||t('boloes.bolao_fallback'))+', '+dataEmissao+'.</p>'+
      (function(){
        var _pAdmin=_acharParticipanteQueEhAdmin(participantes, info.admin_cpf, info.admin_nome, function(p){ return p.cpf; }, function(p){ return p.nome; });
        return _htmlLinhasAssinaturas([{
          nome:(info.admin_nome||t('boloes.administrador'))+t('termos.administrador_parentese'),
          png:_pAdmin?(_pAdmin.termos_assinatura_png||null):null,
          data:_pAdmin&&_pAdmin.termos_aceitos_em?fmtData(_pAdmin.termos_aceitos_em):null
        }].concat(participantes.map(function(p){
          return {nome:p.nome, png:p.termos_assinatura_png||null, data:p.termos_aceitos_em?fmtData(p.termos_aceitos_em):null};
        })));
      })();
    corpo+=_docRodapeVersaoHtml();
    if(retornarHtml) return {titulo:t('termos.titulo_doc_termo_constituicao',{nome:info.nome||t('boloes.bolao_fallback')}), corpo:corpo};
    var html=headStyle+printBar+corpo+'</body></html>';
    _abrirDocumento(html);
  }catch(e){ toast(t('geral.nao_carregou_termo_constituicao_x',{msg:e.message})); }
}
async function _rbGerarTermosCondicoes(bolaoId){
  toast(t('geral.carregando_pontos'));
  var { data:info, error } = await sb.from('boloes')
    .select('nome,admin_nome,admin_cpf,admin_cpf_tipo,data_hora_encerramento,tipo_organizacao,admin_percentual_premio,admin_cotas,valor_fixo_organizacao,faixa1_teto,faixa1_percentual,faixa2_teto,faixas_ativas')
    .eq('id',bolaoId).maybeSingle();
  if(error || !info){ toast(t('organizador.erro_gerar_relatorio',{msg:error?error.message:'—'})); return; }
  info.bolao_nome = info.nome;
  var v=function(x){ return x?esc(x):'<span style="color:#999">'+t('termos.a_preencher')+'</span>'; };
  var html='<html><head><meta charset="utf-8"><title>'+t('termos.titulo_doc',{nome:esc(info.bolao_nome||t('boloes.bolao_fallback'))})+'</title>'+
    '<style>@page{size:A4;margin:14mm}'+
    'body{font-family:Arial,Helvetica,sans-serif;color:#111;line-height:1.55;font-size:12px}'+
    'h1{font-size:17px;margin:0 0 4px}h2{font-size:12.5px;margin:16px 0 4px;color:#1a1a1a}'+
    '.sub{color:#666;font-size:10px;margin-bottom:16px}'+
    'ul{margin:4px 0;padding-left:20px}li{margin-bottom:2px}'+
    'p{margin:4px 0 10px}'+
    '@media print{#print-bar{display:none!important}#print-spacer{display:none!important}}</style></head><body>'+
    '<div id="print-bar" style="position:fixed;top:0;left:0;right:0;background:#1a1f2e;color:#fff;padding:10px 16px;display:flex;align-items:center;gap:12px;z-index:9999;box-shadow:0 2px 8px rgba(0,0,0,.3)">'+
      '<button onclick="window.print()" style="border:none;border-radius:11px;padding:9px 20px;background:#16a34a;color:#fff;font-size:14px;font-weight:700;cursor:pointer">'+_ic('impressora',16)+' '+t('geral.imprimir')+'</button>'+
      '<span style="font-size:12px;color:#ccc">'+t('termos.modelo_padrao_aviso')+'</span>'+
      '<button onclick="window.close()" style="margin-left:auto;border:1px solid #444;border-radius:11px;padding:9px 16px;background:transparent;color:#fff;font-size:13px;font-weight:600;cursor:pointer">'+t('geral.fechar')+'</button>'+
    '</div><div id="print-spacer" style="height:52px"></div>'+
    '<h1>'+t('termos.h1')+'</h1>'+
    '<div class="sub">'+t('termos.sub',{nome:esc(info.bolao_nome||t('boloes.bolao_fallback')),admNome:v(info.admin_nome),tipoDoc:(info.admin_cpf_tipo||'cpf')==='cnpj'?'CNPJ':'CPF',admCpf:v(info.admin_cpf)})+'</div>'+
    '<p>'+t('termos.intro')+'</p>'+
    '<h2>'+t('termos.h2_1')+'</h2>'+
    '<p>'+t('termos.p_1',{tipoPessoa:(info.admin_cpf_tipo||'cpf')==='cnpj'?t('termos.pessoa_juridica'):t('termos.pessoa_fisica'),admNome:v(info.admin_nome),tipoDoc:(info.admin_cpf_tipo||'cpf')==='cnpj'?'CNPJ':'CPF',admCpf:v(info.admin_cpf)})+'</p>'+
    '<h2>'+t('termos.h2_2')+'</h2>'+
    '<p>'+t('termos.p_2')+'</p>'+
    t('termos.p_2_lista')+
    '<h2>'+t('termos.h2_3')+'</h2>'+
    '<p>'+t('termos.p_3')+'</p>'+
    '<h2>'+t('termos.h2_4')+'</h2>'+
    '<p>'+t('termos.p_4_a')+
    (info.data_hora_encerramento ? t('termos.p_4_encerramento',{data:new Date(info.data_hora_encerramento).toLocaleDateString('pt-BR'),hora:new Date(info.data_hora_encerramento).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})}) : '')+
    t('termos.p_4_b')+'</p>'+
    '<h2>'+t('termos.h2_5')+'</h2>'+
    '<p>'+t('termos.p_5')+'</p>'+
    '<h2>'+t('termos.h2_6')+'</h2>'+
    '<p>'+t('termos.p_6')+'</p>'+
    '<h2>'+t('termos.h2_7')+'</h2>'+
    _clausulaTaxaAdministrativa(info)+
    '<h2>'+t('termos.h2_8')+'</h2>'+
    '<p>'+t(info.faixas_ativas===false?'termos.p_8_sem_faixas':'termos.p_8',{pct:_fmtPctPWA(info.faixa1_percentual),faixa2:(info.faixa2_teto==null?2428.80:info.faixa2_teto).toFixed(2).replace('.',',')})+'</p>'+
    '<h2>'+t('termos.h2_9')+'</h2>'+
    '<p>'+t('termos.p_9')+'</p>'+
    '<h2>'+t('termos.h2_10')+'</h2>'+
    '<p>'+t('termos.p_10')+'</p>'+
    '<h2>'+t('termos.h2_11')+'</h2>'+
    '<p>'+t('termos.p_11')+'</p>'+
    '<h2>'+t('termos.h2_12')+'</h2>'+
    '<p>'+t('termos.p_12')+'</p>'+
    '<h2>'+t('termos.h2_13')+'</h2>'+
    '<p>'+t('termos.p_13')+'</p>'+
    '<h2>'+t('termos.h2_14')+'</h2>'+
    '<p>'+t('termos.p_14')+'</p>'+
    '<h2>'+t('termos.h2_15')+'</h2>'+
    '<p>'+t('termos.p_15')+'</p>'+
    '<h2>'+t('termos.h2_16')+'</h2>'+
    '<p>'+t('termos.p_16')+'</p>'+
    '<h2>'+t('termos.h2_17')+'</h2>'+
    '<p>'+t('termos.p_17')+'</p>'+
    '<h2>'+t('termos.h2_18')+'</h2>'+
    '<p>'+t('termos.p_18')+'</p>'+
    '<h2>'+t('termos.h2_19')+'</h2>'+
    '<p>'+t('termos.p_19')+'</p>'+
    '<h2>'+t('termos.h2_20')+'</h2>'+
    '<p>'+t('termos.p_20')+'</p>'+
    '<h2>'+t('termos.h2_21')+'</h2>'+
    '<p>'+t('termos.p_21')+'</p>'+
    '<h2>'+t('termos.h2_22')+'</h2>'+
    '<p>'+t('termos.p_22')+'</p>'+
    '<h2>'+t('termos.h2_23')+'</h2>'+
    '<p>'+t('termos.p_23')+'</p>'+
    '<h2>'+t('termos.h2_24')+'</h2>'+
    '<p>'+t('termos.p_24')+'</p>'+
    '<h2>'+t('termos.h2_25')+'</h2>'+
    '<p>'+t('termos.p_25')+'</p>'+
    '<h2>'+t('termos.h2_26')+'</h2>'+
    '<p>'+t('termos.p_26')+'</p>'+
    '<h2>'+t('termos.h2_27')+'</h2>'+
    '<p>'+t('termos.p_27')+'</p>'+
    '<h2>'+t('termos.h2_28')+'</h2>'+
    '<p>'+t('termos.p_28')+'</p>'+_docRodapeVersaoHtml()+
  '</body></html>';
  _abrirDocumento(html);
}
async function _rbGerarDossiePremio(bolaoId, mascarado){
  toast(t('boloes.gerando_dossie'));
  var termo, relatorio, comprovantes;
  try{
    termo=await _rbGerarTermoConstituicao(bolaoId, true);
    // soPremiados=true: mesma diferença do Dossiê do Desktop — a ficha
    // financeira/tabelas por loteria saem completas, só a listagem de
    // jogos no fim mostra apenas os premiados (padrão confirmado
    // comparando "dossie do premio.pdf" com o relatório standalone).
    relatorio=await _rbGerarRelatorioBolao(bolaoId, true, true);
    comprovantes=await _rbGerarComprovantesBolao(bolaoId, true);
  }catch(e){ toast(t('boloes.erro_gerar_dossie_x',{msg:e.message})); return; }
  var bolaoResp = await sb.from('boloes').select('nome').eq('id',bolaoId).maybeSingle();
  var nomeBolao=(bolaoResp.data&&bolaoResp.data.nome)||t('boloes.bolao_fallback');
  var bilhetesCorpo=mascarado ? _docAnexosOmitidosHtml((relatorio.resumo&&relatorio.resumo.nBilhetes)||0,'bilhete(s)') : await _dossSecaoSegura(function(){ return _dossDadosAoVivo(sb, bolaoId); }, esc, function(m){ return laConfirm(m, t('geral.confirmar')); });
  var secoes=[
    '<div class="dossie-sec sec-capa">'+_docCapaConferenciaHtml(Object.assign({}, relatorio.resumo||{}, {nComprovantes:comprovantes.n}))+'</div>',
    '<div class="dossie-sec sec-termo">'+(termo?termo.corpo:'<h1>'+t('termos.termo_constituicao_h1')+'</h1><p style="color:#999">'+t('geral.indisponivel_ponto')+'</p>')+'</div>',
    '<div class="dossie-sec sec-jogos">'+relatorio.corpo+'</div>',
    '<div class="dossie-sec sec-premios">'+_docTabelaPremiosHtml(relatorio.premiados)+'</div>',
    '<div class="dossie-sec sec-comprovantes">'+(mascarado?_docAnexosOmitidosHtml(comprovantes.n||0,'comprovante(s) de depósito'):comprovantes.corpo)+'</div>',
    '<div class="dossie-sec sec-bilhetes">'+bilhetesCorpo+'</div>'
  ];
  var html='<html><head><meta charset="utf-8"><title>'+t('boloes.titulo_dossie_premio_x',{nome:esc(nomeBolao)})+'</title>'+
    '<style>@page{size:A4;margin:12mm}'+
    '*{-webkit-print-color-adjust:exact!important;print-color-adjust:exact!important;color-adjust:exact!important}'+
    'body{padding:0;margin:0;font-family:Arial,sans-serif;color:#111}'+
    '.dossie-sec{padding:10px 14px;page-break-before:always}.dossie-sec:first-child{page-break-before:auto}'+
    '.sec-termo{font-family:Georgia,\'Times New Roman\',serif;line-height:1.55;font-size:12.5px}'+
    '.sec-termo h1{font-size:16px;text-align:center;letter-spacing:.03em;margin:0 0 4px}'+
    '.sec-termo .sub{text-align:center;color:#666;font-size:10px;margin-bottom:18px}'+
    '.sec-termo h2{font-size:12.5px;margin:16px 0 6px;border-bottom:1px solid #ccc;padding-bottom:2px}'+
    '.sec-termo table{width:100%;border-collapse:collapse;font-size:11px;margin-top:4px}'+
    '.sec-termo th{background:#f0f0f0;text-align:left;padding:5px 7px;border-bottom:1px solid #999}'+
    '.sec-termo td{padding:5px 7px;border-bottom:1px solid #ddd}'+
    '.sec-termo .box{background:#f7f7f5;border:1px solid #e0e0dc;border-radius:5px;padding:8px 12px;margin-bottom:6px}'+
    '.sec-termo .assinaturas-linha{display:flex;justify-content:center;margin-top:34px}'+
    '.sec-termo .assinatura{flex:0 0 45%;text-align:center}'+
    '.sec-termo .assinatura+.assinatura{margin-left:10mm}'+
    '.sec-termo .assinatura .linha{border-top:1px solid #333;margin-top:32px;padding-top:4px;font-size:10.5px}'+
    _dossieCssJogos()+
    '.sec-comprovantes h1{margin:0 0 2px;font-size:18px}'+
    '.sec-comprovantes .sub{color:#555;font-size:11px;margin-bottom:10px}'+
    '.sec-comprovantes .grid{display:grid;grid-template-columns:repeat(4,1fr);gap:5mm}'+
    '.sec-comprovantes .item{border:1px solid #ddd;border-radius:4px;padding:3px;break-inside:avoid;page-break-inside:avoid}'+
    '.sec-comprovantes .item img{width:100%;height:58mm;object-fit:contain;display:block}'+
    '.sec-comprovantes .item-pdf{height:58mm;display:flex;align-items:center;justify-content:center;text-align:center;font-size:9px;color:#555;padding:4px}'+
    '.sec-comprovantes .cap{font-size:8px;color:#555;text-align:center;margin-top:2px;line-height:1.3}'+
    '@media print{#print-bar{display:none!important}#print-spacer{display:none!important}}</style></head><body>'+
    '<div id="print-bar" style="position:fixed;top:0;left:0;right:0;background:#1a1f2e;color:#fff;padding:10px 16px;display:flex;align-items:center;gap:12px;z-index:9999;box-shadow:0 2px 8px rgba(0,0,0,.3)">'+
      '<button onclick="window.print()" style="border:none;border-radius:11px;padding:9px 20px;background:#16a34a;color:#fff;font-size:14px;font-weight:700;cursor:pointer">'+_ic('impressora',16)+' '+t('geral.imprimir')+'</button>'+
      '<span style="font-size:12px;color:#ccc">'+t('boloes.termo_relatorio_comprovantes_documento_so')+'</span>'+
      '<button onclick="window.close()" style="margin-left:auto;border:1px solid #444;border-radius:11px;padding:9px 16px;background:transparent;color:#fff;font-size:13px;font-weight:600;cursor:pointer">'+t('geral.fechar')+'</button>'+
    '</div><div id="print-spacer" style="height:52px"></div>'+
    secoes.join('')+
    '</body></html>';
  _abrirDocumento(mascarado?_docMascararHtml(html):html);
}
function esc(s){ return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];}); }
function _ic(nome, tamanho, cor){
  tamanho = tamanho || 18;
  var svg = LA_ICONES[nome];
  if(!svg) return '';
  return '<svg viewBox="0 0 24 24" width="'+tamanho+'" height="'+tamanho+'" style="stroke:'+(cor||'currentColor')+';fill:none;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;vertical-align:middle;flex-shrink:0">'+svg+'</svg>';
}
function _clausulaTaxaAdministrativa(info){
  var tipo = info.tipo_organizacao;
  if(tipo==='percentual'){
    var pct = info.admin_percentual_premio==null?10:info.admin_percentual_premio;
    return '<p>'+t('termos.taxa_percentual',{pct:pct})+'</p>';
  }
  if(tipo==='cotas'){
    var qtd = info.admin_cotas==null?1:info.admin_cotas;
    return '<p>'+t('termos.taxa_cotas',{qtd:qtd,s:qtd>1?'s':''})+'</p>';
  }
  if(tipo==='fixo'){
    return '<p>'+t('termos.taxa_fixo',{valor:_bMoney(info.valor_fixo_organizacao)})+'</p>';
  }
  return '<p>'+t('termos.taxa_nenhuma')+'</p>';
}
function _fmtPctPWA(v){ var n=Number(v==null?25:v); return String(Math.round(n*100)/100).replace('.',','); }
function _docRodapeVersaoHtml(){
  return '<div style="margin-top:14px;padding-top:6px;border-top:1px solid #ccc;font-size:9px;color:#777;line-height:1.4">'+
    _docEsc(t('termos.doc_versao_linha',{v:LA_DOC_VERSAO,rev:LA_DOC_REVISAO,app:_docAppVersao()||'—',quando:_docDataHora(new Date())}))+'</div>';
}
function _abrirDocumento(html){
  // Achado ao vivo (2026-09-24, pedido do usuário): window.open('','_blank')
  // não é confiável no PWA instalado no celular — em modo standalone, o
  // navegador pode bloquear/ignorar o popup sem nem mostrar aviso, e o botão
  // "Imprimir" simplesmente parecia não fazer nada. Troca pra um overlay em
  // tela cheia com um <iframe> isolado (mesmo documento HTML completo, CSS
  // isolado do resto do app) — sem depender de nova aba/janela, funciona
  // igual em navegador comum e no app instalado. Cada documento já embute
  // seu próprio "print-bar" com botão Imprimir/Fechar; window.close() não
  // faz nada dentro de um iframe, então religamos ele pra fechar o overlay.
  var antigo=document.getElementById('doc-print-overlay'); if(antigo) antigo.remove();
  var overlay=document.createElement('div');
  overlay.id='doc-print-overlay';
  overlay.style.cssText='position:fixed;inset:0;z-index:99999;background:#fff;';
  var frame=document.createElement('iframe');
  frame.style.cssText='border:0;width:100%;height:100%;display:block;';
  overlay.appendChild(frame);
  document.body.appendChild(overlay);
  var doc=frame.contentWindow.document;
  doc.open(); doc.write(html); doc.close();
  try{ _iconizaDOM(doc.body); }catch(e){}
  frame.contentWindow.close=function(){ overlay.remove(); };
}
function fmtData(iso){
  if(!iso) return '';
  var d=new Date(iso);
  return d.toLocaleDateString('pt-BR')+' '+d.toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'});
}
function _bMoney(v){ return 'R$ '+Number(v||0).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2}); }
function loterianome(l){
  return {megasena:'Mega-Sena',lotofacil:'Lotofácil',quina:'Quina',lotomania:'Lotomania',
    duplasena:'Dupla Sena',diasorte:'Dia de Sorte',supersete:'Super Sete',timemania:'Timemania',
    maismilionaria:'+Milionária',powerball:'Powerball',megamillions:'Mega Millions'}[l]||l||'—';
}
function _exemploFaixasHtmlEstatico(faixa1, faixa2, precoCota, reservaAuto, pct){
  faixa1=Number(faixa1)||15; faixa2=Number(faixa2)||2428.80; precoCota=Number(precoCota)||0;
  var v1=Math.max(1,Math.round(faixa1*0.6));
  var v2=Math.round(faixa1+Math.max(1,precoCota*0.6));
  var v3=Math.round(Math.min(faixa2, Math.max(faixa1+precoCota+Math.max(10,precoCota), faixa1+precoCota*3)));
  var v4=Math.round(faixa2*2+1000);
  var valores=[v1,v2,v3,v4];
  var cenarios=valores.map(function(v){
    var fx=_calcFaixasPremioPorCota(v,faixa1,faixa2,precoCota);
    var tituloKey = (!(fx.reserva>0)&&!(fx.pix>0)) ? 'c1' : (!(fx.pix>0) ? 'c2' : (v>faixa2 ? 'c4' : 'c3'));
    return { titulo:t('organizador.faixas_exemplo_'+tituloKey+'_titulo'), notif:_montarCorpoNotifPremio(fx.credito,fx.reserva,fx.pix,reservaAuto) };
  });
  return '<div style="font-size:10.5px;color:#555;margin-bottom:6px">'+t('organizador.reserva_modo_linha',{modo:t(reservaAuto?'organizador.reserva_modo_auto':'organizador.reserva_modo_manual')})+'</div>'+
    '<div style="font-size:10.5px;color:#555;margin-bottom:6px">'+t('organizador.faixas_exemplo_titulo_dinamico',{pct:_fmtPctPWA(pct),faixa1:faixa1.toLocaleString('pt-BR',{minimumFractionDigits:2}),faixa2:faixa2.toLocaleString('pt-BR',{minimumFractionDigits:2}),cota:precoCota.toLocaleString('pt-BR',{minimumFractionDigits:2})})+'</div>'+
    cenarios.map(function(c){
      return '<div style="font-size:11px;font-weight:700;margin-bottom:3px">'+c.titulo+'</div>'+
        '<div class="box" style="white-space:pre-line;font-size:11px;margin-bottom:8px">'+esc(c.notif)+'</div>';
    }).join('');
}
function _faixa1PorCotaEstimada(pct, precoCota){
  var p=Number(precoCota||0), v=Number(pct==null?25:pct)/100*p;
  return v>0 ? v : (p>0 ? 0.01 : 15);
}
function _acharParticipanteQueEhAdmin(lista,cpfAdmin,nomeAdmin,getCpf,getNome){
  var cpfN=(cpfAdmin||'').replace(/\D/g,'');
  if(cpfN){
    var porCpf=(lista||[]).filter(function(p){ return (getCpf(p)||'').replace(/\D/g,'')===cpfN; })[0];
    if(porCpf) return porCpf;
  }
  var nomeN=(nomeAdmin||'').trim().toLowerCase();
  if(!nomeN) return null;
  return (lista||[]).filter(function(p){ return (getNome(p)||'').trim().toLowerCase()===nomeN; })[0]||null;
}
function _htmlLinhasAssinaturas(itens){
  var linhas=[];
  for(var i=0;i<itens.length;i+=2){
    var par=itens.slice(i,i+2);
    linhas.push('<div class="assinaturas-linha">'+
      par.map(function(it){
        return '<div class="assinatura">'+
          (it.png
            ? '<img src="'+esc(it.png)+'" style="max-height:34px;max-width:60%;display:block;margin:32px auto 4px"/>'+
              '<div class="linha" style="border-top:none;margin-top:0;padding-top:0">'+esc(it.nome)+' <span style="color:#888;font-size:9px">(assinado digitalmente'+(it.data?' em '+it.data:'')+')</span></div>'
            : '<div class="linha">'+esc(it.nome)+'</div>')+
        '</div>';
      }).join('')+
    '</div>');
  }
  return linhas.join('');
}
async function _buildHtmlJogosPremiados(bolaoId){
  var info=_ultimoInfoBolao||{};
  var lista={participantes:[]};
  try{
    var r=await sb.rpc('rpc_participante_lista_bolao',{p_bolao_id:bolaoId});
    if(!r.error && r.data) lista=r.data;
  }catch(e){ console.warn('[_buildHtmlJogosPremiados lista]',e.message); }
  var fonte={
    bolao:{ nome:info.bolao_nome||'', modalidade:info.modalidade||lista.modalidade||null, ativado_em:info.ativado_em||null, arrecadacao_total:info.arrecadacao_total||0,
      tipo_organizacao:info.tipo_organizacao||null, admin_nome:info.admin_nome||null, admin_telefone:info.admin_telefone||null, admin_pix:info.admin_pix||null, admin_pix_tipo:info.admin_pix_tipo||null,
      admin_cotas:info.admin_cotas==null?null:info.admin_cotas, admin_percentual_premio:info.admin_percentual_premio==null?null:info.admin_percentual_premio,
      valor_fixo_organizacao:info.valor_fixo_organizacao||0, semana_inicio:info.semana_inicio||lista.semana_inicio||null, semana_fim:info.semana_fim||lista.semana_fim||null },
    participantes:lista.participantes||[]
  };
  var rel=await _rbGerarRelatorioBolao(bolaoId, true, true, fonte);
  if(!rel) throw new Error(t('organizador.erro_gerar_relatorio',{msg:'—'}));
  return rel;
}
async function _buildHtmlComprovantes(bolaoId){
  var {data,error}=await sb.rpc('rpc_participante_comprovantes_bolao',{p_bolao_id:bolaoId});
  var lista=(!error&&data)?data:[];
  if(!lista.length){ var _fb=await _dossComprovantesViaTabela(sb,bolaoId); if(_fb.length) lista=_fb; }
  var gradeHtml=lista.length ? await _dossComprovantesGrade(lista.map(function(c){
    return {url:c.foto_url, nome:(c.nome||'—'), quando:new Date(c.created_at).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'})};
  }), esc) : '';
  var corpo='<h1>'+t('termos.comprovantes_de_deposito_titulo')+'</h1>'+
    '<div class="sub">'+t('termos.n_comprovante_anexado_bolao',{n:lista.length,s:lista.length!==1?'s':''})+'</div>'+
    (await _dossSaldoTransferidoHtml(sb,bolaoId,esc))+
    (lista.length ? gradeHtml : '<p style="color:#999">'+t('termos.nenhum_comprovante_deposito_anexado')+'</p>');
  return {titulo:t('termos.comprovantes_de_deposito_titulo'), corpo:corpo};
}
async function _dossSecaoSegura(dadosFn, escFn, perguntar, progresso) {
  try { var d = await dadosFn(); return (await _dossBilhetesSecao(d.bilhetes, d.jogos, escFn, perguntar, progresso)).corpo; }
  catch (e) { console.warn('[dossiê] bilhetes', e && e.message); return '<h1 style="font-size:18px;margin:0 0 4px">' + escFn(t('dossie.h1')) + '</h1><p style="color:#a00">' + escFn(t('dossie.erro')) + '</p>'; }
}
async function _dossDadosAoVivo(sbCli, bolaoId) {
  var sess = await sbCli.auth.getSession(), token = sess && sess.data && sess.data.session && sess.data.session.access_token;
  if (!token) throw new Error('Sessão expirada — entre de novo.');
  var r = await _dossTimeout(fetch(_fnAoVivoUrl(), { method: 'POST', headers: { 'Authorization': 'Bearer ' + token, 'Content-Type': 'application/json' }, body: JSON.stringify({ bolao_id: bolaoId }) }), 30000, 'servidor demorou demais');
  if (!r.ok) throw new Error('Servidor respondeu ' + r.status);
  var d = await r.json(); return { jogos: d.jogos || [], bilhetes: d.bilhetes || [] };
}
function _dossieCssJogos(){
  return '.sec-jogos h1{margin:0 0 2px;font-size:18px}'+
    '.sec-jogos h2{font-size:13px;margin:16px 0 4px}'+
    '.sec-jogos .sub{color:#666;font-size:11px;margin-bottom:14px}'+
    '.sec-jogos table{width:100%;border-collapse:collapse;font-size:11px;margin:6px 0 14px}'+
    '.sec-jogos th{background:#f0f0f0;text-align:left;padding:5px 7px;border-bottom:1px solid #999}'+
    '.sec-jogos td{padding:5px 7px;border-bottom:1px solid #ddd}'+
    '.sec-jogos tfoot td{font-weight:700;border-top:2px solid #999}'+
    '.sec-jogos .fin{background:#f7f7f5;border:1px solid #e0e0dc;border-radius:6px;padding:8px 12px}'+
    '.sec-jogos .fin .row{display:flex;justify-content:space-between;padding:3px 0}'+
    '.sec-jogos .admin-box{background:#f4f6f8;border-radius:6px;padding:6px 12px;margin-bottom:10px;font-size:11px}'+
    '.sec-jogos .grupo-loteria{font-weight:700;font-size:10px;color:#666;margin:10px 0 4px}'+
    '.sec-jogos .linha-jogo{display:flex;flex-wrap:wrap;align-items:center;gap:2px;padding:6px 8px;border:1px solid #ddd;border-radius:6px;margin-bottom:5px}';
}
async function _buscarDadosBolaoAoVivo(bolaoId){
  var { data: sessionData } = await sb.auth.getSession();
  var token = sessionData && sessionData.session && sessionData.session.access_token;
  if(!token) return null;
  try{
    var r = await fetch(_fnAoVivoUrl(), {
      method:'POST',
      headers:{ 'Authorization':'Bearer '+token, 'Content-Type':'application/json' },
      body: JSON.stringify({ bolao_id: bolaoId })
    });
    if(!r.ok) return null;
    var j = await r.json();
    // Rodadas de Powerball/Mega Millions chegam em dólar: converte aqui, na origem, pela cotação do dia — todo total (custo, saldo, gastos, relatórios) já sai em reais. custoUSD guarda o valor original.
    var rod = j.rodadas || null;
    if(rod && rod.some(function(x){ return _ehMoedaUSDPWA(x.loteria); })){
      var taxa = await _cambioUsdBrlPWA();
      if(taxa) rod = rod.map(function(x){ return _ehMoedaUSDPWA(x.loteria) ? Object.assign({}, x, { custoUSD:Number(x.custo||0), custo:_custoEmReaisPWA(x.loteria,x.custo,taxa), cambio:taxa }) : x; });
    }
    return { jogos: j.jogos || null, bilhetes: j.bilhetes || [], rodadas: rod };
  }catch(e){ console.warn('[dados bolão ao vivo]', e.message); return null; }
}
async function _buscarPremiosTodos(){
  var agora = Date.now();
  if(_premiosCache && (agora - _premiosCacheEm) < 5*60*1000) return _premiosCache;
  var mapa = {};
  try{
    var [rBr, rUs] = await Promise.all([
      sb.from('resultados').select('loteria,dados'),
      sb.from('us_jackpots').select('loteria,jackpot,cash')
    ]);
    (rBr.data||[]).forEach(function(r){
      var v = r.dados && r.dados.valorEstimadoProximoConcurso;
      if(v) mapa[r.loteria] = { estimativa: _fmtBRL(v), cash: null };
    });
    (rUs.data||[]).forEach(function(r){
      mapa[r.loteria] = { estimativa: r.jackpot||null, cash: r.cash||null };
    });
    _premiosCache = mapa; _premiosCacheEm = agora;
  }catch(e){ console.warn('[_buscarPremiosTodos]', e.message); }
  return mapa;
}
function _ssColsResolver(extras,numeros){
  if(extras && Array.isArray(extras.ssCols) && extras.ssCols.length) return extras.ssCols;
  var n=(numeros||[]).length;
  if(!n || n%7!==0) return null;
  var porCol=n/7, cols=[];
  for(var i=0;i<7;i++) cols.push(numeros.slice(i*porCol,(i+1)*porCol));
  return cols;
}
function _duplaSorteios(j){
  if(!j || j.loteria!=='duplasena' || (j.status!=='sorteado' && !j.provisorio)) return null;
  var d1=j.dezenasSorteadas||null, d2=j.dezenasSorteadas2||null;
  if(d1 && !(d2&&d2.length) && d1.length===12){ d2=d1.slice(6); d1=d1.slice(0,6); }
  if(!(d1&&d1.length) || !(d2&&d2.length)){
    if(j.concurso!=null){ if(_duplaHist[j.concurso]) return _duplaHist[j.concurso]; _duplaBuscarHist(j.concurso); }
    return null;
  }
  return {d1:d1.map(Number), d2:d2.map(Number)};
}
function _ssColsBolinhasHtml(ssCols,loteria,dezenasSorteadas,sorteado){
  return (ssCols||[]).map(function(colArr,ci){
    var bateu=!!(sorteado && dezenasSorteadas && dezenasSorteadas[ci]!=null &&
      (colArr||[]).some(function(d){ return Number(d)===Number(dezenasSorteadas[ci]); }));
    return (colArr||[]).map(function(n){ return bolinhaLoteria(n,loteria,bateu); }).join('');
  }).join('');
}
function _bolinhasDuplaHtml(j,ds,corRotulo){
  var rot=function(k){ return '<div style="width:100%;font-size:9.5px;font-weight:700;color:'+(corRotulo||'var(--text-dim)')+';margin:4px 0 0 2px">'+esc(t(k))+'</div>'; };
  var linha=function(arr){
    var set=new Set(arr);
    return '<div style="display:flex;flex-wrap:wrap;align-items:center;width:100%">'+(j.numeros||[]).map(function(n){ return bolinhaLoteria(n,j.loteria,set.has(Number(n))); }).join('')+'</div>';
  };
  return rot('resultado.primeiro_sorteio')+linha(ds.d1)+rot('resultado.segundo_sorteio')+linha(ds.d2);
}
function bolinhaLoteria(n,loteria,acertou){
  var c=LOTERIA_COR[loteria]||{bg:'#3a9b4e'};
  return bolinha(n,c.bg,c.fg,acertou);
}
function bolinha(n,corFundo,corTexto,acertou){
  var bg = acertou ? COR_ACERTO : corFundo;
  var fg = acertou ? '#fff' : (corTexto||'#fff');
  return '<span class="bolinha-la" style="display:inline-flex;align-items:center;justify-content:center;width:30px;height:30px;border-radius:50%;background:'+bg+';color:'+fg+';font-size:12px;font-weight:800;margin:2px;flex-shrink:0">'+String(n).padStart(2,'0')+'</span>';
}
function _mesTimeCorRotulo(loteria, extras, j){
  if(extras.mes==null && extras.time==null) return null;
  var cor=LOTERIA_COR[loteria]||{bg:'#3a9b4e'};
  var bg=cor.bg, fg=cor.fg||'#fff';
  var rotulo, sorteadoNome=null;
  if(extras.mes!=null){
    rotulo=MESES_PWA[extras.mes-1]||extras.mes;
    if(j&&(j.status==='sorteado'||j.provisorio)) sorteadoNome=j.mesSorteado;
  } else {
    rotulo=nomeTimeCoracao(extras.time);
    if(j&&(j.status==='sorteado'||j.provisorio)) sorteadoNome=j.timeSorteado;
  }
  var bateu=sorteadoNome!=null && String(sorteadoNome).trim().toLowerCase()===String(rotulo).trim().toLowerCase();
  if(bateu){ bg=COR_ACERTO; fg='#fff'; }
  return {rotulo:rotulo, bg:bg, fg:fg};
}
function _jogoProvisorioChip(j){
  if(!j || !j.provisorio) return '';
  if(j.premiadoProvisorio) return ' <span title="'+esc(t('jogo.valor_a_confirmar'))+'" style="display:inline-flex;align-items:center;gap:3px;white-space:nowrap;color:#b8860b;font-weight:800;font-size:10px;vertical-align:middle">'+_ic('trofeu',12,'#b8860b')+esc(t('jogo.valor_a_confirmar'))+'</span>';
  return ' <span title="'+esc(t('jogo.status_sorteado_tt'))+'" style="display:inline-block;color:var(--err);font-weight:900;font-size:15px;transform:scaleX(1.35);vertical-align:middle">'+_ic('confirmado','1.15em')+'</span>';
}
function _iconizaTexto(html, tam){
  if(html==null) return '';
  return String(html).replace(_LA_EMOJI_RE, function(m,e){ return _ic(LA_EMOJI_ICONE[e], tam||'1.15em'); });
}
function _dataContabilVinculo(ts, inicioStr, fimStr){
  var d=new Date(ts); if(isNaN(d.getTime())) return d;
  var dia=new Date(d.getFullYear(),d.getMonth(),d.getDate());
  var ini=_parseDataBR(inicioStr), fim=_parseDataBR(fimStr);
  if(ini && dia<ini) return ini;
  if(dia.getDay()===0 && !(fim && dia>=fim)) return new Date(dia.getFullYear(),dia.getMonth(),dia.getDate()+1);
  return dia;
}
function _docNotaConciliacaoHtml(){ return '<div style="font-size:9.5px;color:#555;margin:6px 0 12px;line-height:1.45">'+t('termos.rel_nota_conciliacao')+'</div>'; }
function _docRegistroDatasHtml(o){
  var aceites=(o.aceites||[]).filter(Boolean).map(function(x){ return new Date(x); }).filter(function(d){ return !isNaN(d.getTime()); }).sort(function(a,b){ return a-b; });
  var txtAceites=aceites.length
    ? _docDataHora(aceites[0])+(aceites.length>1?' → '+_docDataHora(aceites[aceites.length-1]):'')+' ('+aceites.length+(o.totalParticipantes?'/'+o.totalParticipantes:'')+')'
    : t('termos.rd_sem_aceites');
  var linhas=[
    [t('termos.rd_aceites'), txtAceites],
    [t('termos.rd_prazo'), o.prazo?_docDataHora(o.prazo):'—'],
    [t('termos.rd_ativacao'), o.ativadoEm?_docDataHora(o.ativadoEm):t('termos.rd_nao_ativado')],
    [t('termos.rd_emissao'), _docDataHora(new Date())]
  ];
  return '<h2>'+t('termos.rd_titulo')+'</h2>'+
    '<table><tbody>'+linhas.map(function(l){ return '<tr><td style="width:46%"><b>'+l[0]+'</b></td><td>'+_docEsc(l[1])+'</td></tr>'; }).join('')+'</tbody></table>'+
    '<div style="font-size:9.5px;color:#666;margin-top:3px">'+t('termos.rd_nota')+'</div>';
}
async function _rbGerarComprovantesBolao(bolaoId, retornarHtml){
  var [comprovantesResp, participantesResp] = await Promise.all([
    sb.from('bolao_comprovantes_pix').select('id,foto_url,created_at,bolao_participante_id').eq('bolao_id',bolaoId).order('created_at',{ascending:false}),
    sb.from('bolao_participantes').select('id,nome').eq('bolao_id',bolaoId).is('deleted_at',null)
  ]);
  var lista=comprovantesResp.data||[];
  var nomesPorPart={};
  (participantesResp.data||[]).forEach(function(p){ nomesPorPart[p.id]=p.nome; });
  if(!lista.length){ var _fb=await _dossComprovantesViaRpc(sb,bolaoId); if(_fb.length) lista=_fb; }
  var gradeHtml=lista.length ? await _dossComprovantesGrade(lista.map(function(c){
    return {url:c.foto_url, nome:(nomesPorPart[c.bolao_participante_id]||c.nome||'—'), quando:new Date(c.created_at).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'})};
  }), esc) : '';
  var corpo='<h1>'+t('termos.comprovantes_de_deposito_titulo')+'</h1>'+
    '<div class="sub">'+t('termos.n_comprovante_anexado_bolao',{n:lista.length,s:lista.length!==1?'s':''})+'</div>'+
    (await _dossSaldoTransferidoHtml(sb,bolaoId,esc))+
    (lista.length ? gradeHtml : '<p style="color:#999">'+t('termos.nenhum_comprovante_deposito_anexado')+'</p>');
  if(retornarHtml) return {titulo:t('termos.comprovantes_de_deposito_titulo'), corpo:corpo, n:lista.length};
  var html='<html><head><meta charset="utf-8"><title>'+t('termos.comprovantes_de_deposito_titulo')+'</title>'+
    '<style>@page{size:A4;margin:12mm} body{font-family:Arial,sans-serif;color:#111;padding:0;margin:0}'+
    'h1{font-size:18px;margin:0 0 2px}.sub{color:#555;font-size:11px;margin-bottom:10px}'+
    '.grid{display:grid;grid-template-columns:repeat(4,1fr);gap:5mm}'+
    '.item{border:1px solid #ddd;border-radius:4px;padding:3px;break-inside:avoid;page-break-inside:avoid}'+
    '.item img{width:100%;height:58mm;object-fit:contain;display:block}'+
    '.item-pdf{height:58mm;display:flex;align-items:center;justify-content:center;text-align:center;font-size:9px;color:#555;padding:4px}'+
    '.cap{font-size:8px;color:#555;text-align:center;margin-top:2px;line-height:1.3}'+
    '@media print{#print-bar{display:none!important}#print-spacer{display:none!important}}</style></head><body>'+
    '<div id="print-bar" style="position:fixed;top:0;left:0;right:0;background:#1a1f2e;color:#fff;padding:10px 16px;display:flex;align-items:center;gap:12px;z-index:9999">'+
      '<button onclick="window.print()" style="border:none;border-radius:11px;padding:9px 20px;background:#16a34a;color:#fff;font-size:14px;font-weight:700;cursor:pointer">'+_ic('impressora',16)+' '+t('geral.imprimir')+'</button>'+
      '<button onclick="window.close()" style="margin-left:auto;border:1px solid #444;border-radius:11px;padding:9px 16px;background:transparent;color:#fff;font-size:13px;font-weight:600;cursor:pointer">'+t('geral.fechar')+'</button>'+
    '</div><div id="print-spacer" style="height:52px"></div>'+corpo+'</body></html>';
  _abrirDocumento(html);
}
function _docAnexosOmitidosHtml(n,tipo){ return '<div style="font-family:Arial,sans-serif;color:#555;font-size:12px;border:1px dashed #bbb;border-radius:8px;padding:14px;margin-top:6px">'+_docEsc(t('termos.anexos_omitidos',{n:n,tipo:tipo}))+'</div>'; }
function _docCapaConferenciaHtml(r){
  r=r||{};
  var linhas=[
    [t('termos.capa_l_bolao'), r.nome||'—'],
    [t('termos.capa_l_periodo'), (r.semanaInicio&&r.semanaFim)?(r.semanaInicio+' a '+r.semanaFim):'—'],
    [t('termos.capa_l_prazo'), r.prazo?_docDataHora(r.prazo):'—'],
    [t('termos.capa_l_ativacao'), r.ativadoEm?_docDataHora(r.ativadoEm):t('termos.rd_nao_ativado')],
    [t('termos.capa_l_participantes'), r.nParticipantes!=null?r.nParticipantes:'—'],
    [t('termos.capa_l_pagos'), r.nPagos!=null?r.nPagos:'—'],
    [t('termos.capa_l_cotas'), r.cotasTotal!=null?r.cotasTotal:'—'],
    [t('termos.capa_l_contribuicoes'), _docMoney(r.contribuicoes)],
    [t('termos.capa_l_arrecadacao'), _docMoney(r.arrecadacao)],
    [t('termos.capa_l_custo'), _docMoney(r.custo)],
    [t('termos.capa_l_saldo'), _docMoney(r.saldo)],
    [t('termos.capa_l_premiados'), r.nPremiados!=null?r.nPremiados:'—'],
    [t('termos.capa_l_premio'), _docMoney(r.totalPremio)],
    [t('termos.capa_l_anexos'), (r.nComprovantes!=null?r.nComprovantes:'—')+' comprovante(s) de depósito · '+(r.nBilhetes!=null?r.nBilhetes:'—')+' bilhete(s)']
  ];
  return '<div style="font-family:Arial,sans-serif;color:#111">'+
    '<h1 style="font-size:20px;margin:0 0 4px">'+t('termos.capa_titulo')+'</h1>'+
    '<div style="color:#666;font-size:11px;margin-bottom:14px">'+_docEsc(r.nome||'')+' · '+_docDataHora(new Date())+'</div>'+
    '<table style="width:100%;border-collapse:collapse;font-size:12px">'+linhas.map(function(l){ return '<tr><td style="padding:6px 8px;border-bottom:1px solid #ddd;width:52%"><b>'+l[0]+'</b></td><td style="padding:6px 8px;border-bottom:1px solid #ddd;text-align:right">'+_docEsc(l[1])+'</td></tr>'; }).join('')+'</table>'+
    '<p style="font-size:11px;color:#444;margin-top:14px;line-height:1.5">'+t('termos.capa_leia')+'</p>'+
    _docRodapeVersaoHtml()+'</div>';
}
function _docTabelaPremiosHtml(jogos){
  var lista=(jogos||[]).filter(function(j){ return j; });
  var cab='<h1 style="font-size:18px;margin:0 0 4px">'+t('termos.tp_titulo')+'</h1>';
  if(!lista.length) return '<div style="font-family:Arial,sans-serif;color:#111">'+cab+'<p style="color:#999">'+t('termos.tp_nenhum')+'</p></div>';
  var total=lista.reduce(function(a,j){ return a+(Number(j.valor)||0); },0);
  var fmtNums=function(a){ return (a||[]).map(function(n){ return String(n).padStart(2,'0'); }).join(' '); };
  return '<div style="font-family:Arial,sans-serif;color:#111">'+cab+
    '<table style="width:100%;border-collapse:collapse;font-size:10.5px;margin-top:6px"><thead><tr style="background:#f0f0f0">'+
      ['tp_col_loteria','tp_col_concurso','tp_col_jogo','tp_col_resultado','tp_col_acertos','tp_col_premio'].map(function(k,i){ return '<th style="padding:5px 6px;text-align:'+(i>=4?'right':'left')+';border-bottom:1px solid #999">'+t('termos.'+k)+'</th>'; }).join('')+
    '</tr></thead><tbody>'+
    lista.map(function(j){
      return '<tr><td style="padding:5px 6px;border-bottom:1px solid #ddd">'+_docEsc(_docNomeLoteria(j.loteria))+'</td>'+
        '<td style="padding:5px 6px;border-bottom:1px solid #ddd">'+_docEsc(j.concurso!=null?j.concurso:'—')+(j.data?' <span style="color:#888">('+_docEsc(j.data)+')</span>':'')+'</td>'+
        '<td style="padding:5px 6px;border-bottom:1px solid #ddd;font-family:monospace">'+_docEsc(fmtNums(j.numeros))+'</td>'+
        '<td style="padding:5px 6px;border-bottom:1px solid #ddd;font-family:monospace">'+(j.resultado&&j.resultado.length?_docEsc(fmtNums(j.resultado)):'—')+'</td>'+
        '<td style="padding:5px 6px;border-bottom:1px solid #ddd;text-align:right">'+(j.acertos!=null?j.acertos:'—')+'</td>'+
        '<td style="padding:5px 6px;border-bottom:1px solid #ddd;text-align:right;font-weight:700">'+_docMoney(j.valor)+'</td></tr>';
    }).join('')+
    '</tbody><tfoot><tr><td colspan="5" style="padding:6px;border-top:2px solid #999;font-weight:700">'+t('termos.tp_total')+' ('+lista.length+')</td><td style="padding:6px;border-top:2px solid #999;text-align:right;font-weight:700">'+_docMoney(total)+'</td></tr></tfoot></table>'+
    '<p style="font-size:10px;color:#555;margin-top:10px;line-height:1.5">'+t('termos.tp_nota')+'</p>'+_docRodapeVersaoHtml()+'</div>';
}
function _docMascararHtml(html){
  var s=String(html);
  s=s.replace(/<img\b[^>]*>/gi,'<span style="color:#999;font-size:9px">[imagem omitida]</span>');
  s=s.replace(/\b(\d{3})\.(\d{3})\.(\d{3})-(\d{2})\b/g,'***.$2.***-**');
  s=s.replace(/\b(\d{2})\.(\d{3})\.(\d{3})\/(\d{4})-(\d{2})\b/g,'**.$2.***/****-**');
  s=s.replace(/([A-Za-z0-9._%+-])[A-Za-z0-9._%+-]*@([A-Za-z0-9-])[A-Za-z0-9.-]*(\.[A-Za-z]{2,})/g,'$1***@$2***$3');
  s=s.replace(/(\(\d{2}\)\s?)\d{4,5}-(\d{4})/g,'$1*****-$2');
  var aviso='<div style="background:#fff3cd;border:1px solid #e0c36a;border-radius:6px;padding:8px 12px;margin:8px 0;font-family:Arial,sans-serif;font-size:11px;color:#664d03;font-weight:700">'+_docEsc(t('termos.copia_mascarada_aviso'))+'</div>';
  return s.replace(/(<div id="print-spacer"[^>]*><\/div>)/,'$1'+aviso);
}
function _docEsc(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
function _docAppVersao(){ try{ if(typeof APP_BUILD!=='undefined') return APP_BUILD; var el=document.querySelector('.app-versao-num'); return el?String(el.textContent||'').trim():''; }catch(e){ return ''; } }
function _docDataHora(v){ if(!v) return '—'; var d=(v instanceof Date)?v:new Date(v); if(isNaN(d.getTime())) return '—'; return d.toLocaleDateString('pt-BR')+' '+d.toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}); }
function _iconizaDOM(raiz){
  if(!raiz) return;
  if(raiz.nodeType===3){ _iconizaNoTexto(raiz); return; }
  if(raiz.nodeType!==1&&raiz.nodeType!==9&&raiz.nodeType!==11) return;
  var doc=raiz.ownerDocument||raiz;
  var alvo=raiz.nodeType===9?raiz.body:raiz;
  if(!alvo) return;
  if(!_LA_EMOJI_TESTE.test(alvo.textContent||'')) return;
  var w=doc.createTreeWalker(alvo,4,null), lista=[], n;
  while((n=w.nextNode())){ if(_LA_EMOJI_TESTE.test(n.nodeValue)) lista.push(n); }
  for(var i=0;i<lista.length;i++) _iconizaNoTexto(lista[i]);
}
function _calcFaixasPremioPorCota(valorPorCota, faixa1Teto, faixa2Teto, precoCota){
  var f1=Math.min(valorPorCota, faixa1Teto);
  var f2Fatia=Math.max(Math.min(valorPorCota, faixa2Teto)-faixa1Teto, 0);
  var f2Reserva=Math.min(f2Fatia, precoCota||0);
  var f2Pix=f2Fatia-f2Reserva;
  var f3Pix=Math.max(valorPorCota-faixa2Teto, 0);
  return {credito:f1, reserva:f2Reserva, pix:f2Pix+f3Pix};
}
function _montarCorpoNotifPremio(valorCredito, valorReserva, valorPix, reservaAuto){
  var fmt=function(v){ return (v||0).toLocaleString('pt-BR',{minimumFractionDigits:2}); };
  if(!(valorReserva>0) && !(valorPix>0)){
    return t('boloes.notif_premio_corpo_simples',{valor:fmt(valorCredito)});
  }
  var linhas=[t('boloes.notif_premio_intro_dividido',{valor:fmt((valorCredito||0)+(valorReserva||0)+(valorPix||0))})];
  // Faixa 1 acumulada: com o teto já atingido, nada vai ao saldo — não mostra a linha de crédito zerada.
  if(valorCredito>0) linhas.push(t('boloes.notif_premio_linha_credito',{valor:fmt(valorCredito)}));
  if(valorReserva>0) linhas.push(t(reservaAuto?'boloes.notif_premio_linha_reserva_auto':'boloes.notif_premio_linha_reserva',{valor:fmt(valorReserva)}));
  if(valorPix>0) linhas.push(t('boloes.notif_premio_linha_pix',{valor:fmt(valorPix)}));
  return linhas.join('\n');
}
async function _dossComprovantesViaTabela(sbCli, bolaoId) {
  try {
    var a = await sbCli.from('bolao_comprovantes_pix').select('foto_url,created_at,bolao_participante_id').eq('bolao_id', bolaoId).order('created_at', { ascending: true });
    var b = await sbCli.from('bolao_participantes').select('id,nome').eq('bolao_id', bolaoId), n = {};
    ((b && b.data) || []).forEach(function (p) { n[p.id] = p.nome; });
    return ((a && a.data) || []).map(function (c) { return { foto_url: c.foto_url, created_at: c.created_at, nome: n[c.bolao_participante_id] || '—', bolao_participante_id: c.bolao_participante_id }; });
  } catch (e) { return []; }
}
async function _dossComprovantesGrade(lista, escFn) {
  // lista: [{url, nome, quando}]
  var itens = [];
  for (var i = 0; i < lista.length; i++) {
    var c = lista[i], pdf = _dossEhPdf(c.url), m = await _dossMidiaHtml(c.url, escFn);
    itens.push('<div style="' + (pdf ? 'grid-column:1/-1;' : '') + 'border:1px solid #ddd;border-radius:4px;padding:4px;break-inside:avoid;page-break-inside:avoid">' + m + '<div style="font-size:9px;color:#444;text-align:center;margin-top:3px;line-height:1.3">' + escFn(c.nome || '—') + '<br>' + escFn(c.quando || '') + '</div></div>');
  }
  return '<div style="display:grid;grid-template-columns:repeat(2,1fr);gap:6mm">' + itens.join('') + '</div>';
}
async function _dossSaldoTransferidoHtml(cli, bolaoId, escFn){
  var linhas=[];
  try{ var r=await cli.rpc('rpc_bolao_saldos_transferidos',{p_bolao_id:bolaoId}); if(!r.error && r.data) linhas=r.data; }catch(e){ console.warn('[dossie saldo transferido]',e.message); }
  if(!linhas.length) return '';
  var f=function(x){ return 'R$ '+Number(x||0).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2}); };
  var th='style="background:#f0f0f0;text-align:left;padding:5px 7px;border-bottom:1px solid #999"', td='padding:5px 7px;border-bottom:1px solid #ddd';
  return '<h2 style="font-size:13px;margin:6px 0 2px">'+t('boloes.dossie_saldo_titulo')+'</h2>'+
    '<div style="color:#555;font-size:11px;margin-bottom:6px">'+t('boloes.dossie_saldo_sub')+'</div>'+
    '<table style="width:100%;border-collapse:collapse;font-size:11px;margin:0 0 14px"><thead><tr>'+
      '<th '+th+'>'+t('boloes.dossie_saldo_th_nome')+'</th><th '+th+'>'+t('boloes.dossie_saldo_th_cotas')+'</th><th '+th+'>'+t('boloes.dossie_saldo_th_integral')+'</th><th '+th+'>'+t('boloes.dossie_saldo_th_saldo')+'</th><th '+th+'>'+t('boloes.dossie_saldo_th_proc')+'</th><th '+th+'>'+t('boloes.dossie_saldo_th_pix')+'</th>'+
    '</tr></thead><tbody>'+linhas.map(function(l){
      return '<tr><td style="'+td+'">'+escFn(l.nome)+'</td><td style="'+td+';text-align:center">'+escFn(String(l.cotas))+'</td><td style="'+td+'">'+f(l.valor_integral)+'</td>'+
        '<td style="'+td+'">'+f(l.saldo_recebido)+'</td><td style="'+td+'">'+_dossProcedenciaHtml(l.procedencia,escFn)+'</td><td style="'+td+'">'+f(l.pix_esperado)+'</td></tr>';
    }).join('')+'</tbody></table>';
}
async function _dossBilhetesSecao(bilhetes, jogos, escFn, perguntar, progresso) {
  var premiados = (jogos || []).filter(function (j) { return j && j.premiado; }), corpo = '<h1 style="font-size:18px;margin:0 0 4px">' + escFn(t('dossie.h1')) + '</h1>';
  if (!premiados.length) return { corpo: corpo + '<p style="color:#999">' + escFn(t('dossie.semPremio')) + '</p>' };
  if (!(bilhetes || []).length) return { corpo: corpo + '<p style="color:#999">' + escFn(t('dossie.semBilhete')) + '</p>' };
  var ident = [], nao = [], i, res = new Array(bilhetes.length), feitos = 0, prox = 0;
  // Lê o texto de cada PDF em paralelo (6 por vez); o resultado fica na posição do bilhete, então a ordem final não muda.
  async function trabalha() {
    while (prox < bilhetes.length) {
      var k = prox++, bk = bilhetes[k], uk = bk.fotoUrl || bk.foto_url, hk = [];
      if (_dossEhPdf(uk)) { try { var tx = await _dossPdfTexto(uk); if (tx && tx.replace(/\s/g, '').length > 20) hk = _dossCasa(tx, premiados); else hk = null; } catch (e) { hk = null; } } else hk = null;
      res[k] = hk; feitos++;
      if (progresso) { try { progresso(feitos, bilhetes.length); } catch (e) {} }
    }
  }
  var pool = []; for (i = 0; i < Math.min(6, bilhetes.length); i++) pool.push(trabalha());
  await Promise.all(pool);
  for (i = 0; i < bilhetes.length; i++) {
    var b = bilhetes[i], url = b.fotoUrl || b.foto_url, quando = b.criadoEm || b.created_at, hits = res[i];
    if (hits && hits.length) ident.push({ url: url, quando: quando, hits: hits }); else if (hits === null) nao.push({ url: url, quando: quando }); // PDF sem texto/foto: não dá pra conferir
  }
  var incluirNao = false;
  if (nao.length) { try { incluirNao = !!(await perguntar(t('dossie.pergunta', { n: nao.length }))); } catch (e) { incluirNao = false; } }
  var q = function (iso) { try { return new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }); } catch (e) { return ''; } };
  corpo += '<div style="color:#555;font-size:11px;margin-bottom:10px">' + escFn(t('dossie.ident', { n: ident.length })) + (nao.length ? '. ' + escFn(t('dossie.naoIdent', { n: nao.length }) + (incluirNao ? t('dossie.incluidosTodos') : t('dossie.omitidos'))) + '.' : '') + '</div>';
  if (!ident.length && !(nao.length && incluirNao)) corpo += '<p style="color:#999">' + escFn(t('dossie.nenhumIdent')) + '</p>';
  for (i = 0; i < ident.length; i++) {
    var it = ident[i], m = await _dossMidiaHtml(it.url, escFn);
    corpo += '<div style="' + _dossQuebra(i) + 'border:1px solid #ccc;border-radius:5px;padding:5px;page-break-inside:avoid;break-inside:avoid">' + m + '<div style="font-size:10px;color:#222;margin-top:4px"><b>' + escFn(t('dossie.contem', { l: it.hits.map(_dossRotuloJogo).join(' · ') })) + '</b><br><span style="color:#666">' + escFn(t('dossie.enviado', { q: q(it.quando) })) + '</span></div></div>';
  }
  if (incluirNao) for (i = 0; i < nao.length; i++) {
    var nb = nao[i], m2 = await _dossMidiaHtml(nb.url, escFn);
    corpo += '<div style="' + _dossQuebra(ident.length + i) + 'border:1px dashed #aaa;border-radius:5px;padding:5px;page-break-inside:avoid;break-inside:avoid">' + m2 + '<div style="font-size:10px;color:#666;margin-top:4px">' + escFn(t('dossie.naoConf')) + '<br>' + escFn(t('dossie.enviado', { q: q(nb.quando) })) + '</div></div>';
  }
  return { corpo: corpo };
}
function _dossTimeout(p, ms, msg) { return new Promise(function (res, rej) { var t0 = setTimeout(function () { rej(new Error(msg || "tempo esgotado")); }, ms); Promise.resolve(p).then(function (v) { clearTimeout(t0); res(v); }, function (e) { clearTimeout(t0); rej(e); }); }); }
function _fnAoVivoUrl(){ return SUPABASE_CONFIG.url+'/functions/v1/publicar-resultados-automatico?forceFunctionRegion=us-west-2'; }
function _ehMoedaUSDPWA(loteria){ var c=LOTERIA_CFG_PWA[loteria]; return !!(c&&c.moeda==='USD'); }
async function _cambioUsdBrlPWA(){
  var lerCache=function(){ try{ var c=JSON.parse(localStorage.getItem('la_cambio_cache')||'null'); return (c&&c.rates&&c.rates.BRL)?c:null; }catch(e){ return null; } };
  var c0=lerCache(); if(c0 && (Date.now()-c0.at)<21600000) return c0.rates.BRL;
  try{
    var ctrl=new AbortController(), tm=setTimeout(function(){ ctrl.abort(); },6000);
    var r=await fetch('https://open.er-api.com/v6/latest/USD',{signal:ctrl.signal}); clearTimeout(tm);
    var d=await r.json();
    if(d&&d.result==='success'&&d.rates&&d.rates.BRL){ try{ localStorage.setItem('la_cambio_cache',JSON.stringify({at:Date.now(),rates:{BRL:d.rates.BRL,EUR:d.rates.EUR}})); }catch(e){} return d.rates.BRL; }
  }catch(e){}
  var c1=lerCache(); return c1?c1.rates.BRL:null;
}
function _custoEmReaisPWA(loteria, custo, taxa){
  var v=Number(custo||0);
  return (taxa && _ehMoedaUSDPWA(loteria)) ? Math.round(v*taxa*100)/100 : v;
}
function _fmtBRL(v){ return 'R$ '+Number(v||0).toLocaleString('pt-BR',{minimumFractionDigits:2}); }
function _duplaBuscarHist(conc){
  if(_duplaPedido[conc]) return; _duplaPedido[conc]=1;
  try{
    sb.from('historico').select('dados').eq('loteria','duplasena').eq('concurso',String(conc)).maybeSingle().then(function(r){
      var dd=r&&r.data&&r.data.dados; if(!dd || dd.provisorio) return;
      var x=_normalizarResultadoBr(dd)||{}, d1=x.dezenas, d2=x.dezenas2;
      if(d1 && d1.length===12 && !(d2&&d2.length)){ d2=d1.slice(6); d1=d1.slice(0,6); }
      if(!(d1&&d1.length) || !(d2&&d2.length)) return;
      _duplaHist[conc]={d1:d1.map(Number), d2:d2.map(Number)};
      document.querySelectorAll('[id^="secao-jogos-"]').forEach(function(el){
        var chave=el.id.slice('secao-jogos-'.length);
        var chip=document.querySelector('.chip-filtro.active[data-chave="'+chave+'"]');
        if(chip){ _filtrarSecaoJogos(chip); }
        else if(_jogosPorSecao[chave]){ _jbOrgBolao=_jbSecaoOrg[chave]?_jbBolaoAtual:null; el.innerHTML=renderJogosAgrupados(_jogosPorSecao[chave]); _jbOrgBolao=null; }
      });
    }).catch(function(){});
  }catch(e){}
}
function nomeTimeCoracao(idx){ return (idx!=null && LA_TIMEMANIA_TIMES[idx]) || ('Time #'+idx); }
function _parseDataBR(str){
  if(!str) return null;
  var m=String(str).match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if(!m) return null;
  var dt=new Date(+m[3],+m[2]-1,+m[1]);
  return isNaN(dt.getTime())?null:dt;
}
async function _dossComprovantesViaRpc(sbCli, bolaoId) {
  try { var r = await sbCli.rpc('rpc_participante_comprovantes_bolao', { p_bolao_id: bolaoId }); return (r && r.data) || []; } catch (e) { return []; }
}
function _docMoney(v){ return 'R$ '+(Number(v)||0).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2}); }
function _docNomeLoteria(l){ try{ if(typeof loterianome==='function') return loterianome(l); if(typeof CFG!=='undefined'&&CFG[l]) return CFG[l].nome; }catch(e){} return String(l||'—'); }
function _iconizaNoTexto(no){
  var pai=no.parentNode;
  if(!pai||pai.nodeType!==1) return;
  if(_LA_ICONIZA_PULA[pai.nodeName]) return;
  if(pai.namespaceURI!=='http://www.w3.org/1999/xhtml') return;
  if(pai.isContentEditable) return;
  var txt=no.nodeValue;
  if(!_LA_EMOJI_TESTE.test(txt)) return;
  var html='', ult=0, m;
  _LA_EMOJI_RE.lastIndex=0;
  while((m=_LA_EMOJI_RE.exec(txt))){
    html+=_laEscHtml(txt.slice(ult,m.index))+_ic(LA_EMOJI_ICONE[m[1]],'1.15em');
    ult=m.index+m[0].length;
  }
  html+=_laEscHtml(txt.slice(ult));
  var doc=no.ownerDocument, r=doc.createRange();
  r.selectNode(no);
  pai.replaceChild(r.createContextualFragment(html),no);
}
function _dossEhPdf(url) { return /\.pdf(\?|$)/i.test(url || ''); }
async function _dossMidiaHtml(url, escFn) {
  if (!_dossEhPdf(url)) return '<img src="' + escFn(url) + '" style="width:100%;max-width:186mm;height:auto;max-height:235mm;object-fit:contain;display:block;margin:0 auto"/>';
  try {
    var r = await _dossPdfImagens(url, 4, 1.8), h = '';
    r.imagens.forEach(function (src, i) { h += '<img src="' + src + '" style="width:auto;height:auto;max-width:min(100%,186mm);max-height:228mm;display:block;margin:0 auto 2mm;border:1px solid #ddd;break-inside:avoid"/>' + (r.total > 1 ? '<div style="font-size:8px;color:#777;text-align:center;margin-bottom:3mm">' + t('dossie.pagina', { i: i + 1, n: r.total }) + '</div>' : ''); });
    if (r.total > r.imagens.length) h += '<div style="font-size:9px;color:#555;text-align:center">' + t('dossie.maisPag', { n: r.total - r.imagens.length }) + '</div>';
    return h;
  } catch (e) { console.warn('[dossiê] PDF não renderizado', e && e.message); return '<div style="padding:10px;font-size:11px;color:#a00;text-align:center">' + escFn(t('dossie.falha')) + '</div>'; }
}
function _dossProcedenciaHtml(itens, escFn){
  if(!itens || !itens.length) return '—';
  return itens.map(function(it){
    var d=it.em?new Date(it.em).toLocaleDateString('pt-BR'):'';
    return '<div>'+t('boloes.dossie_saldo_de',{bolao:escFn(it.bolao||'—')})+'<span style="color:#555"> · R$ '+Number(it.valor||0).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2})+(d?' · '+d:'')+'</span></div>';
  }).join('');
}
async function _dossPdfTexto(url) {
  var pdf = await _dossAbrirPdf(url), partes = [], i;
  for (i = 1; i <= pdf.numPages; i++) { var pg = await pdf.getPage(i), tc = await pg.getTextContent(); partes.push(tc.items.map(function (it) { return it.str; }).join(' ')); }
  return partes.join(' ');
}
function _dossCasa(texto, premiados) {
  var toks = {}; (texto.match(/\b\d{1,2}\b/g) || []).forEach(function (x) { toks[parseInt(x, 10)] = 1; });
  return premiados.filter(function (p) {
    var nums = _dossNums(p); if (!nums.length) return false;
    if (p.loteria === 'supersete') { if (!_dossCasaSuperSete(texto, nums)) return false; }
    else if (!nums.every(function (n) { return toks[n]; })) return false;
    // Teimosinha: o bilhete cita só o 1º concurso (ex.: "Concurso: 3061", "Teimosinha: Sim (3)"), mas o app guarda um jogo por concurso (3061, 3062, 3063).
    var c = String(p.concurso || ''), cands = [c].concat(((p.extras && p.extras.teimosinhaConcursos) || []).map(String)).filter(function (x) { return /^\d{3,}$/.test(x); });
    if (cands.length && !cands.some(function (x) { return new RegExp('(^|\\D)' + x + '(\\D|$)').test(texto); })) return false;
    return true;
  });
}
function _dossQuebra(i) { return i > 0 ? 'page-break-before:always;break-before:page;' : ''; }
function _normalizarResultadoBr(dd){
  var ambig = _normEspacoTimeMes(dd.nomeTimeCoracaoMesSorte);
  var faixasCaixa = Array.isArray(dd.listaRateioPremio) ? dd.listaRateioPremio.map(function(f){
    return {descricao:f.descricaoFaixa, ganhadores:f.numeroDeGanhadores, valorPremio:f.valorPremio};
  }) : null;
  var faixasHeroku = Array.isArray(dd.premiacoes) ? dd.premiacoes.map(function(f){
    return {descricao:f.descricao, ganhadores:f.ganhadores, valorPremio:f.valorPremio};
  }) : null;
  // Campos extras (pedido do usuário, 2026-09-01): local do sorteio,
  // arrecadação, próximo concurso e os dois acumulados especiais que a
  // própria API da Caixa já manda em TODA loteria (numeroConcursoFinal_0_5/
  // valorAcumuladoConcurso_0_5 pro concurso de final 0 ou 5; valorAcumuladoConcursoEspecial
  // pro sorteio especial vigente daquela loteria, seja qual for). Nenhum
  // nome de evento é hardcoded aqui (tipo "São João"/"Mega da Virada") —
  // a API já devolve 0 nas loterias/épocas em que não se aplica, então o
  // card só precisa decidir se mostra a linha ou não pelo valor, sem
  // precisar saber o nome do evento.
  // Dupla Sena: são DOIS sorteios por concurso. Os espelhos Heroku mandam
  // as 12 dezenas num array só (sem listaDezenasSegundoSorteio) e as 8
  // faixas numa lista só (4 do 1º sorteio + 4 do 2º) — sem separar aqui o
  // modal mostrava tudo junto, sem indicar qual sorteio é qual.
  var dz1 = dd.listaDezenas || dd.dezenas || [];
  var dz2 = dd.listaDezenasSegundoSorteio || null;
  if(!(dz2&&dz2.length) && dz1.length===12){ dz2 = dz1.slice(6); dz1 = dz1.slice(0,6); }
  var faixasTodas = faixasCaixa || faixasHeroku;
  var faixas1 = faixasTodas, faixas2 = null;
  if(dz2&&dz2.length && Array.isArray(faixasTodas) && faixasTodas.length>1){
    // O 2º sorteio começa onde a descrição da 1ª faixa se repete (6 acertos);
    // sem repetição, divide ao meio quando a lista tem tamanho par.
    var corte = -1;
    for(var i=1;i<faixasTodas.length;i++){ if(faixasTodas[i].descricao===faixasTodas[0].descricao){ corte=i; break; } }
    if(corte<0 && faixasTodas.length%2===0) corte = faixasTodas.length/2;
    if(corte>0){ faixas1 = faixasTodas.slice(0,corte); faixas2 = faixasTodas.slice(corte); }
  }
  var localBase = dd.local || dd.localSorteio || null;
  var municipioUf = dd.nomeMunicipioUFSorteio || null;
  return {
    concurso: dd.numero!=null ? dd.numero : dd.concurso,
    data: dd.dataApuracao || dd.data,
    dezenas: dz1,
    dezenas2: dz2,
    trevos: dd.trevosSorteados || dd.listaTrevos || dd.trevos || null,
    mes: _normEspacoTimeMes(dd.mesSorte) || ambig,
    time: _normEspacoTimeMes(dd.timeCoracao) || ambig,
    acumulado: dd.acumulado!=null ? dd.acumulado : !!dd.acumulou,
    faixas: faixas1,
    faixas2: faixas2,
    local: localBase ? (municipioUf ? localBase+' ('+municipioUf.replace(/,\s*/,'/')+')' : localBase) : null,
    valorArrecadado: dd.valorArrecadado!=null ? dd.valorArrecadado : null,
    proximoConcurso: dd.numeroConcursoProximo!=null ? dd.numeroConcursoProximo : dd.proximoConcurso,
    dataProximoConcurso: dd.dataProximoConcurso || null,
    valorEstimadoProximoConcurso: dd.valorEstimadoProximoConcurso!=null ? dd.valorEstimadoProximoConcurso : null,
    valorAcumuladoProximoConcurso: dd.valorAcumuladoProximoConcurso!=null ? dd.valorAcumuladoProximoConcurso : null,
    concursoFinal05: dd.numeroConcursoFinal_0_5 || null,
    valorAcumuladoFinal05: dd.valorAcumuladoConcurso_0_5 || null,
    valorAcumuladoEspecial: dd.valorAcumuladoConcursoEspecial || null,
    locais: dd.listaMunicipioUFGanhadores || dd.localGanhadores || null
  };
}
function _filtrarSecaoJogos(btn){
  var chave=btn.dataset.chave, modo=btn.dataset.modo;
  var jogos=_jogosPorSecao[chave]||[];
  var filtrados = modo==='premiados' ? jogos.filter(function(j){ return j.premiado; }) : jogos;
  var el=document.getElementById('secao-jogos-'+chave);
  _jbOrgBolao=_jbSecaoOrg[chave]?_jbBolaoAtual:null;
  if(el) el.innerHTML = filtrados.length ? renderJogosAgrupados(filtrados) : '<div class="empty" style="font-size:11px;padding:8px 0">'+t('boloes.nenhum_premiado_ainda')+'</div>';
  _jbOrgBolao=null;
  Array.prototype.forEach.call(btn.parentElement.children, function(b){ b.classList.toggle('active', b===btn); });
}
function renderJogosAgrupados(jogos){
  // 1ª passada: agrupa por ASSINATURA da aposta (não pelo concurso) — se
  // a mesma assinatura aparecer em mais de um concurso da mesma loteria,
  // vira família teimosinha; se aparecer numa única, é avulsa mesmo.
  var porAssinatura={}, ordemAssinatura=[];
  jogos.forEach(function(j){
    var chave=_assinaturaAposta(j);
    if(!porAssinatura[chave]){ porAssinatura[chave]={loteria:j.loteria,numeros:j.numeros,trevos:j.trevos,extras:j.extras,concursos:[],porConcurso:{}}; ordemAssinatura.push(chave); }
    var fam=porAssinatura[chave];
    if(!fam.porConcurso[j.concurso]) fam.concursos.push(j.concurso);
    fam.porConcurso[j.concurso]=j;
  });
  var itensTeim=[], avulsos=[];
  ordemAssinatura.forEach(function(chave){
    var fam=porAssinatura[chave];
    if(fam.concursos.length>1){
      // Cada concurso da teimosinha vai para o lugar do SEU status, em qualquer loteria: o concurso que já saiu (com ou sem prêmio) sai do card
      // da teimosinha e passa a ser um concurso finalizado normal, com os acertos dele em dourado e sem mesclar com os outros concursos.
      // Na área principal ficam só os concursos ainda ativos; o card da teimosinha continua enquanto restarem 2 ou mais.
      var vigC=[];
      fam.concursos.forEach(function(c){
        var jr=fam.porConcurso[c];
        if(jr.status==='vigente') vigC.push(c); else avulsos.push(jr);
      });
      if(vigC.length>1){
        var porC={}; vigC.forEach(function(c){ porC[c]=fam.porConcurso[c]; });
        itensTeim.push(Object.assign({},fam,{tipo:'teimosinha',status:'vigente',concursos:vigC,porConcurso:porC,
          concursoOrdenacao:Math.max.apply(null,vigC.map(function(c){return parseInt(c,10)||0;}))}));
      } else if(vigC.length===1){
        avulsos.push(fam.porConcurso[vigC[0]]);
      }
    } else {
      avulsos.push(fam.porConcurso[fam.concursos[0]]);
    }
  });
  var gruposAvulsos={}, ordemAvulsos=[];
  avulsos.forEach(function(j){
    var chave=j.loteria+'|'+j.concurso;
    if(!gruposAvulsos[chave]){ gruposAvulsos[chave]={tipo:'avulso',loteria:j.loteria,concurso:j.concurso,status:j.status,itens:[]}; ordemAvulsos.push(chave); }
    gruposAvulsos[chave].itens.push(j);
  });
  var todosItens=ordemAvulsos.map(function(c){ return gruposAvulsos[c]; }).concat(itensTeim);
  todosItens.sort(function(a,b){
    if(a.loteria!==b.loteria) return a.loteria<b.loteria ? -1 : 1;
    var ca=a.tipo==='teimosinha' ? a.concursoOrdenacao : parseInt(a.concurso,10);
    var cb=b.tipo==='teimosinha' ? b.concursoOrdenacao : parseInt(b.concurso,10);
    return cb-ca;
  });
  var vigentes=todosItens.filter(function(it){ return it.status==='vigente'; });
  var finalizados=todosItens.filter(function(it){ return it.status!=='vigente'; });
  function _render(it,idx){ return it.tipo==='teimosinha' ? _renderFamiliaTeimosinha(it,idx) : _renderGrupoJogos(it); }
  var html=vigentes.map(_render).join('');
  if(finalizados.length){
    html += '<details><summary class="encerrados-toggle">'+t('boloes.concursos_finalizados_n',{n:finalizados.length})+'</summary>'+
      finalizados.map(_render).join('')+
    '</details>';
  }
  return html;
}
function _laEscHtml(s){ return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }
async function _dossPdfImagens(url, maxPag, escala) {
  var pdf = await _dossAbrirPdf(url), n = Math.min(pdf.numPages, maxPag || 4), out = [], i;
  for (i = 1; i <= n; i++) {
    var page = await pdf.getPage(i), vp = page.getViewport({ scale: escala || 1.8 }), cv = document.createElement('canvas');
    cv.width = Math.floor(vp.width); cv.height = Math.floor(vp.height);
    await page.render({ canvasContext: cv.getContext('2d'), viewport: vp }).promise;
    out.push(cv.toDataURL('image/jpeg', 0.88));
  }
  return { imagens: out, total: pdf.numPages };
}
async function _dossAbrirPdf(url) {
  if (typeof pdfjsLib === 'undefined') {
    if (!_dossLib || (_dossLibFalhou && Date.now() - _dossLibFalhou > 60000)) {
      _dossLibFalhou = 0;
      _dossLib = _dossTimeout(_dossCarregaScript('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js'), 20000, 'pdf.js não carregou').then(function () { pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js'; });
      _dossLib.catch(function () { _dossLibFalhou = Date.now(); });
    }
    await _dossLib;
  }
  if (!_dossPdfs[url]) { _dossPdfs[url] = _dossTimeout((async function () { var buf = await (await fetch(url)).arrayBuffer(); return pdfjsLib.getDocument({ data: buf }).promise; })(), 30000, 'PDF demorou demais'); _dossPdfs[url].catch(function () { delete _dossPdfs[url]; }); }
  return _dossPdfs[url];
}
function _dossNums(j) { return (j.numeros || []).map(function (x) { return parseInt(x, 10); }).filter(function (x) { return !isNaN(x); }); }
function _dossCasaSuperSete(texto, nums) {
  var re = /1\s+2\s+3\s+4\s+5\s+6\s+7\s+(\d)\s+(\d)\s+(\d)\s+(\d)\s+(\d)\s+(\d)\s+(\d)(?!\d)/g, m;
  while ((m = re.exec(texto))) { var seq = m.slice(1).map(Number); if (seq.length === nums.length && seq.every(function (d, i) { return d === nums[i]; })) return true; }
  return false;
}
function _normEspacoTimeMes(s){
  return s ? s.replace(/\s+\//g,'/').replace(/\s+/g,' ').trim() : null;
}
function _assinaturaAposta(j){
  var e=j.extras||{};
  return [j.loteria, JSON.stringify(j.numeros||[]), JSON.stringify(j.trevos||null), e.mes||'', e.time||'', e.extra||'', JSON.stringify(e.ssCols||null)].join('§');
}
function _renderFamiliaTeimosinha(fam,idx){
  var loteria=fam.loteria, extras=fam.extras||{};
  var ssCols = loteria==='supersete' ? _ssColsResolver(extras, fam.numeros) : null;
  var bolinhas = ssCols
    ? _ssColsBolinhasHtml(ssCols, loteria, null, false)
    : (fam.numeros||[]).map(function(n){ return bolinhaLoteria(n,loteria,false); }).join('');
  var trevos=(fam.trevos&&fam.trevos.length) ? ' <span style="font-size:10px;color:var(--text-dim)">'+t('jogo.trevo_abrev')+'</span> '+fam.trevos.map(function(n){return bolinha(n,TREVO_COR,null,false);}).join('') : '';
  var extra=(extras.extra!=null) ? ' <span style="font-size:10px;color:var(--text-dim)">+</span> '+bolinha(extras.extra,BOLA_EXTRA_COR[loteria]||'#00BCD4',null,false) : '';
  var mesTime=_mesTimeChipHtml(loteria, extras, null);
  var ordenados=fam.concursos.slice().sort(function(a,b){ return parseInt(b,10)-parseInt(a,10); });
  var celulas=ordenados.map(function(c){
    return '<span style="display:flex;align-items:center;justify-content:center;gap:4px;min-width:0;border:1px solid var(--border);border-radius:8px;padding:3px 2px;font-size:10px;white-space:nowrap">'+
      '<span style="font-weight:700">'+esc(c)+'</span>'+_statusConcursoHtml(fam.porConcurso[c])+'</span>';
  }).join('');
  var premios=ordenados.filter(function(c){ var jr=fam.porConcurso[c]; return jr&&jr.premiado; }).map(function(c){
    var jr=fam.porConcurso[c];
    return '<div style="display:flex;justify-content:flex-end;align-items:center;gap:6px;width:100%;margin-top:4px">'+
      '<span style="font-size:9.5px;font-weight:400;color:var(--text-dim)">'+esc(c)+(jr.dataSorteio?' · '+esc(jr.dataSorteio):'')+'</span>'+
      '<span style="color:#b8860b;font-weight:800;font-size:11px;white-space:nowrap">'+_ic('trofeu',12,'#b8860b')+' R$ '+Number(jr.valor||0).toLocaleString('pt-BR',{minimumFractionDigits:2})+'</span>'+
    '</div>';
  }).join('');
  var vincIso=null;
  ordenados.forEach(function(c){ var jr=fam.porConcurso[c]; if(jr&&jr.vinculadoEm&&(!vincIso||String(jr.vinculadoEm)<vincIso)) vincIso=String(jr.vinculadoEm); });
  return '<div style="padding:10px'+(_jbOrgBolao?';position:relative;padding-right:40px':'')+';border:1px solid var(--border);border-radius:12px;background:var(--bg2);margin-bottom:6px;font-size:11px">'+
    '<div style="display:flex;flex-wrap:wrap;align-items:center;gap:2px">'+
      '<span style="color:var(--text-dim);margin-right:4px;font-weight:700">'+(idx+1)+'.</span>'+bolinhas+trevos+extra+mesTime+
    '</div>'+
    '<div style="display:flex;flex-wrap:wrap;align-items:center;gap:2px;margin-top:6px">'+
      '<span class="chip" style="background:color-mix(in srgb, var(--accent) 14%, transparent);color:var(--accent);border-color:color-mix(in srgb, var(--accent) 35%, transparent)">'+_ic('sincronizar','1.15em')+' '+esc((loteria==='powerball'||loteria==='megamillions')?t('jogo.multidraw'):t('jogo.teimosinha'))+' ('+fam.concursos.length+')</span>'+
    '</div>'+
    '<div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px;margin-top:6px">'+celulas+'</div>'+
    premios+_vincEmHtml(vincIso)+
    _jbLixeiraHtml(ordenados.filter(function(c){ var jr=fam.porConcurso[c]; return jr&&jr.status==='vigente'&&jr.id; }).map(function(c){ return fam.porConcurso[c].id; }))+
  '</div>';
}
function _renderGrupoJogos(g){
  return '<div style="font-size:10px;font-weight:700;color:var(--text-dim);margin:8px 0 2px">'+t('boloes.concurso_esc_loteria',{nome:esc(loterianome(g.loteria)),n:esc(g.concurso)})+'</div>'+
    g.itens.map(function(j,idx){ return renderJogo(j,idx); }).join('');
}
function _dossCarregaScript(src) { return new Promise(function (res, rej) { var s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = function () { rej(new Error('Falha ao carregar ' + src)); }; document.head.appendChild(s); }); }
function _mesTimeChipHtml(loteria, extras, j){
  var d=_mesTimeCorRotulo(loteria, extras, j);
  if(!d) return '';
  return ' <span class="chip" style="background:'+d.bg+';color:'+d.fg+';border-color:'+d.bg+'">'+esc(d.rotulo)+'</span>';
}
function _statusConcursoHtml(jRow){
  if(!jRow) return '';
  if(jRow.provisorio && !jRow.premiado) return jRow.premiadoProvisorio ? '<span title="'+esc(t('jogo.valor_a_confirmar'))+'" style="display:inline-flex;align-items:center">'+_ic('trofeu',12,'#b8860b')+'</span>' : '<span title="'+esc(t('jogo.status_sorteado_tt'))+'" style="display:inline-flex;align-items:center;color:var(--err)">'+_ic('confirmado','1.1em')+'</span>';
  if(jRow.premiado) return '<span title="'+esc(t('jogo.legenda_premiado'))+'" style="display:inline-flex;align-items:center">'+_ic('trofeu',12,'#b8860b')+'</span>';
  if(jRow.status==='sorteado') return '<span title="'+esc(t('jogo.status_sorteado_tt'))+'" style="display:inline-flex;align-items:center;color:var(--err)">'+_ic('confirmado','1.1em')+'</span>';
  return '<span title="'+esc(t('jogo.status_vigente_tt'))+'" style="display:inline-block;width:9px;height:9px;border-radius:50%;background:var(--ok)"></span>';
}
function _vincEmHtml(iso){
  var q=iso?fmtData(iso):'';
  if(!q) return '';
  return '<div style="width:100%;margin-top:4px;font-size:9px;font-weight:400;color:var(--text-dim)">'+esc(t('jogo.vinculado_em',{quando:q}))+'</div>';
}
function _jbLixeiraHtml(ids){
  if(!_jbOrgBolao || !ids || !ids.length) return '';
  return '<button type="button" class="link" style="position:absolute;right:6px;top:6px;width:auto;margin:0;padding:4px;color:var(--err)" title="'+esc(t('organizador.jb_excluir'))+'" onclick="_jbApagar(\''+ids.join(',')+'\')">'+_ic('lixeira',16)+'</button>';
}
function renderJogo(j,idx){
  var loteria=j.loteria;
  var extras=j.extras||{};
  // Só marca acerto quando o concurso já saiu (dezenasSorteadas vem
  // preenchido pelo backend nesse caso) — jogo ainda vigente mostra as
  // bolinhas todas na cor normal da loteria, igual ao Desktop antes do
  // sorteio sair.
  var sorteado = j.status==='sorteado' || j.provisorio===true;
  var sorteadas = (sorteado && j.dezenasSorteadas) ? new Set(j.dezenasSorteadas.map(Number)) : null;
  var trevosSort = (sorteado && j.trevosSorteados) ? new Set(j.trevosSorteados.map(Number)) : null;
  var extraSort = (sorteado && j.bolaExtraSorteada!=null) ? Number(j.bolaExtraSorteada) : null;
  var ssCols = loteria==='supersete' ? _ssColsResolver(extras, j.numeros) : null;
  var dsDupla = _duplaSorteios(j);
  var bolinhas = ssCols
    ? _ssColsBolinhasHtml(ssCols, loteria, j.dezenasSorteadas, sorteado)
    : (dsDupla ? _bolinhasDuplaHtml(j,dsDupla) : (j.numeros||[]).map(function(n){ return bolinhaLoteria(n,loteria, sorteadas ? sorteadas.has(Number(n)) : false); }).join(''));
  var trevos=(j.trevos&&j.trevos.length) ? ' <span style="font-size:10px;color:var(--text-dim)">'+t('jogo.trevo_abrev')+'</span> '+j.trevos.map(function(n){return bolinha(n,TREVO_COR,null, trevosSort ? trevosSort.has(Number(n)) : false);}).join('') : '';
  var extra=(extras.extra!=null) ? ' <span style="font-size:10px;color:var(--text-dim)">+</span> '+bolinha(extras.extra,BOLA_EXTRA_COR[loteria]||'#00BCD4',null, extraSort!=null ? extraSort===Number(extras.extra) : false) : '';
  var mesTime=_mesTimeChipHtml(loteria, extras, j);
  var status=statusJogoChip(j);
  // Data do sorteio + valor do prêmio ficam juntos no rodapé do card,
  // alinhados à direita (pedido do usuário, 2026-09-03) — em vez de
  // misturados na linha de bolinhas, que já é bem cheia. width:100% força
  // essa div pra própria linha dentro do container flex-wrap do card.
  var rodape = j.premiado ? '<div style="display:flex;justify-content:flex-end;align-items:center;gap:6px;width:100%;margin-top:6px;padding-top:6px;border-top:1px dashed var(--border)">'+
    (j.dataSorteio ? '<span style="font-size:9.5px;font-weight:400;color:var(--text-dim)">'+esc(j.dataSorteio)+'</span>' : '')+
    '<span style="color:#b8860b;font-weight:800;font-size:11px;white-space:nowrap">'+_ic('trofeu',12,'#b8860b')+' R$ '+Number(j.valor||0).toLocaleString('pt-BR',{minimumFractionDigits:2})+'</span>'+
  '</div>' : '';
  return '<div style="display:flex;flex-wrap:wrap;align-items:center;gap:2px;padding:10px'+(_jbOrgBolao?';position:relative;padding-right:40px':'')+';border:1px solid var(--border);border-radius:12px;background:var(--bg2);margin-bottom:6px;font-size:11px">'+
    '<span style="color:var(--text-dim);margin-right:4px;font-weight:700">'+(idx+1)+'.</span>'+bolinhas+trevos+extra+mesTime+status+_acertosLinhaHtml(j,sorteadas,ssCols,dsDupla,trevosSort,extraSort)+rodape+_vincEmHtml(j.vinculadoEm)+_jbLixeiraHtml(j.id?[j.id]:null)+
  '</div>';
}
function statusJogoChip(j){
  if(j.provisorio) return _jogoProvisorioChip(j);
  if(j.status==='sorteado') return ' <span title="'+esc(t('jogo.status_sorteado_tt'))+'" style="display:inline-block;color:var(--err);font-weight:900;font-size:15px;transform:scaleX(1.35);vertical-align:middle">'+_ic('confirmado','1.15em')+'</span>';
  if(j.status==='vigente') return ' <span title="'+esc(t('jogo.status_vigente_tt'))+'" style="display:inline-block;width:10px;height:10px;border-radius:50%;background:var(--ok);vertical-align:middle"></span>';
  return '';
}
function _acertosLinhaHtml(j,sorteadas,ssCols,dsDupla,trevosSort,extraSort){
  if(j.status!=='sorteado' && !j.provisorio) return '';
  var rot=esc(t('jogo.acertos_label'));
  var box=function(inner){ return '<div style="width:100%;font-size:12px;color:var(--text);margin:6px 0 0 2px">'+inner+'</div>'; };
  if(dsDupla){
    var c=function(arr){ var st=new Set(arr); return (j.numeros||[]).filter(function(n){ return st.has(Number(n)); }).length; };
    return box(esc(t('resultado.primeiro_sorteio'))+' — '+rot+' '+_acertosTxtHtml(c(dsDupla.d1),'jogo.numero_um','jogo.numero_varios','',j.loteria))+
           box(esc(t('resultado.segundo_sorteio'))+' — '+rot+' '+_acertosTxtHtml(c(dsDupla.d2),'jogo.numero_um','jogo.numero_varios','',j.loteria));
  }
  var n=0;
  if(ssCols){
    (ssCols||[]).forEach(function(colArr,ci){ if(j.dezenasSorteadas && j.dezenasSorteadas[ci]!=null && (colArr||[]).some(function(d){ return Number(d)===Number(j.dezenasSorteadas[ci]); })) n++; });
  } else if(sorteadas){
    n=(j.numeros||[]).filter(function(x){ return sorteadas.has(Number(x)); }).length;
  } else return '';
  var ex='';
  if(trevosSort && j.trevos && j.trevos.length){
    var nt=j.trevos.filter(function(x){ return trevosSort.has(Number(x)); }).length;
    ex+=' + <span style="display:inline-block;background:'+TREVO_COR+';color:#fff;padding:1px 9px;border-radius:999px;font-weight:800">'+nt+' '+esc(nt===1?t('jogo.trevo_um'):t('jogo.trevo_varios'))+'</span>';
  }
  if(extraSort!=null && j.extras && j.extras.extra!=null && Number(j.extras.extra)===extraSort) ex+=' + <span style="display:inline-block;background:'+(BOLA_EXTRA_COR[j.loteria]||'#00BCD4')+';color:#fff;padding:1px 9px;border-radius:999px;font-weight:800">'+esc(t('jogo.bola_extra_acertou'))+'</span>';
  return box(rot+' '+_acertosTxtHtml(n,'jogo.numero_um','jogo.numero_varios',ex,j.loteria));
}
function _acertosTxtHtml(n,um,varios,extraTxt,loteria){
  var c=LOTERIA_COR[loteria]||{bg:'#3a9b4e',fg:'#fff'};
  return '<span style="display:inline-block;background:'+c.bg+';color:'+(c.fg||'#fff')+';padding:1px 9px;border-radius:999px;font-weight:800">'+n+' '+esc(n===1?t(um):t(varios))+'</span>'+(extraTxt||'');
}
  var todas = { abrirTermosCondicoes, abrirTermoConstituicao, abrirDossiePremio, _rbGerarRelatorioBolao, _rbGerarTermoConstituicao, _rbGerarTermosCondicoes, _rbGerarDossiePremio, esc, _ic, _clausulaTaxaAdministrativa, _fmtPctPWA, _docRodapeVersaoHtml, _abrirDocumento, fmtData, _bMoney, loterianome, _exemploFaixasHtmlEstatico, _faixa1PorCotaEstimada, _acharParticipanteQueEhAdmin, _htmlLinhasAssinaturas, _buildHtmlJogosPremiados, _buildHtmlComprovantes, _dossSecaoSegura, _dossDadosAoVivo, _dossieCssJogos, _buscarDadosBolaoAoVivo, _buscarPremiosTodos, _ssColsResolver, _duplaSorteios, _ssColsBolinhasHtml, _bolinhasDuplaHtml, bolinhaLoteria, bolinha, _mesTimeCorRotulo, _jogoProvisorioChip, _iconizaTexto, _dataContabilVinculo, _docNotaConciliacaoHtml, _docRegistroDatasHtml, _rbGerarComprovantesBolao, _docAnexosOmitidosHtml, _docCapaConferenciaHtml, _docTabelaPremiosHtml, _docMascararHtml, _docEsc, _docAppVersao, _docDataHora, _iconizaDOM, _calcFaixasPremioPorCota, _montarCorpoNotifPremio, _dossComprovantesViaTabela, _dossComprovantesGrade, _dossSaldoTransferidoHtml, _dossBilhetesSecao, _dossTimeout, _fnAoVivoUrl, _ehMoedaUSDPWA, _cambioUsdBrlPWA, _custoEmReaisPWA, _fmtBRL, _duplaBuscarHist, nomeTimeCoracao, _parseDataBR, _dossComprovantesViaRpc, _docMoney, _docNomeLoteria, _iconizaNoTexto, _dossEhPdf, _dossMidiaHtml, _dossProcedenciaHtml, _dossPdfTexto, _dossCasa, _dossQuebra, _normalizarResultadoBr, _filtrarSecaoJogos, renderJogosAgrupados, _laEscHtml, _dossPdfImagens, _dossAbrirPdf, _dossNums, _dossCasaSuperSete, _normEspacoTimeMes, _assinaturaAposta, _renderFamiliaTeimosinha, _renderGrupoJogos, _dossCarregaScript, _mesTimeChipHtml, _statusConcursoHtml, _vincEmHtml, _jbLixeiraHtml, renderJogo, statusJogoChip, _acertosLinhaHtml, _acertosTxtHtml };
  // Todas as funções ficam também na janela: os documentos gerados têm botões que as chamam pelo nome.
  Object.keys(todas).forEach(function (k) { window[k] = todas[k]; });
  return Object.assign({ definirInfo: function (info) { _ultimoInfoBolao = info; } }, todas);
}
