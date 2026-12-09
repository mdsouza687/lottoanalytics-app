// GERADO por scripts/extrair-legado.mjs jogos a partir do app ativo — NÃO editar à mão.
// 68 funções e 19 constantes copiadas. O app novo fornece: t, sb, toast, laConfirm, laAlerta, _idiomaAtual, LA_I18N, AN_I18N, SUPABASE_CONFIG, app, navBar, renderHome.
/* eslint-disable */
export function instalarJogos(amb) {
  var { t, sb, toast, laConfirm, laAlerta, _idiomaAtual, SUPABASE_CONFIG } = amb;
  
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
var LOTERIA_TEIMOSINHA_IMP = {megasena:[2,4,8], lotofacil:[3,6,12,18,24], quina:[3,6,12,18,24], lotomania:[3,6,9,12], timemania:[3,6,9,12], duplasena:[3,6,9,12], diasorte:[3,6,9,12], supersete:[3,6,9,12], maismilionaria:[2,3,4,5]};
var MESES_PWA=[t('meses.janeiro'),t('meses.fevereiro'),t('meses.marco'),t('meses.abril'),t('meses.maio'),t('meses.junho'),t('meses.julho'),t('meses.agosto'),t('meses.setembro'),t('meses.outubro'),t('meses.novembro'),t('meses.dezembro')];
var _gjSorteadosCachePWA = null;
var PRIMOS_PWA = new Set([2,3,5,7,11,13,17,19,23,29,31,37,41,43,47,53,59,61,67,71,73,79,83,89,97]);
var FIBONACCI_PWA = new Set([1,2,3,5,8,13,21,34,55,89]);
var BR_SEED_PWA = {"megasena":{"modo":"full","padroes":["2-1-2-1","2-1-1-2","1-2-2-1","1-1-2-2","2-2-1-1","1-2-1-2","1-1-3-1","1-3-1-1","1-1-1-3","3-1-1-1","2-0-2-2","2-2-2-0","2-2-0-2","0-2-2-2","2-0-1-3","3-2-0-1","2-3-1-0","1-3-2-0","2-1-3-0","0-2-1-3"],"pares":[1,2,3,4,5],"reps":[0,1,2],"consec":[1,2],"somaLow":138,"somaHigh":228},"quina":{"modo":"spread","padroes":["4-2","5-1","3-2"],"pares":[1,2,3,4],"reps":[0,1],"consec":[1,2],"somaLow":147,"somaHigh":258},"lotofacil":{"modo":"full","padroes":["5-6-4","6-6-3","6-5-4","5-7-3","4-7-4","5-5-5","7-5-3","4-6-5","6-7-2","7-6-2","4-8-3","7-4-4"],"pares":[5,6,7,8,9],"reps":[7,8,9,10,11],"consec":[3,4,5,6],"somaLow":175,"somaHigh":215},"lotomania":{"modo":"spread","padroes":["4-7","4-6","4-8","4-9"],"pares":[8,9,10,11,12,13],"reps":[2,3,4,5,6,7],"consec":[2,3,4],"somaLow":862,"somaHigh":1118},"timemania":{"modo":"full","padroes":["1-2-2-2","2-2-1-2","2-1-2-2","2-2-2-1","2-1-3-1","3-1-1-2","1-3-1-2","1-2-1-3","1-1-3-2","3-1-2-1","1-3-2-1","2-3-1-1","1-1-2-3","3-2-1-1","1-2-3-1","2-1-1-3","2-0-3-2","2-2-0-3","2-3-0-2","3-2-2-0"],"pares":[2,3,4,5,6],"reps":[0,1,2],"consec":[1,2],"somaLow":219,"somaHigh":348},"duplasena":{"modo":"spread","padroes":["4-2","3-3","4-3","5-2"],"pares":[1,2,3,4,5],"reps":[0,1,2],"consec":[1,2],"somaLow":116,"somaHigh":190},"diadesorte":{"modo":"full","padroes":["2-2-3-0","2-3-2-0","3-2-2-0","2-2-2-1","1-3-3-0","3-3-1-0","3-1-3-0","1-3-2-1","1-2-3-1","2-3-1-1","2-1-3-1","1-4-2-0","1-2-4-0","2-1-4-0","3-2-1-1","2-4-1-0","3-1-2-1","4-2-1-0","4-1-2-0","1-1-4-1"],"pares":[1,2,3,4,5],"reps":[0,1,2,3],"consec":[1,2,3],"somaLow":89,"somaHigh":135},"maismilionaria":{"modo":"spread","padroes":["4-2","3-3","4-3","5-2"],"pares":[1,2,3,4,5],"reps":[0,1,2],"consec":[1,2],"somaLow":116,"somaHigh":190},"powerball":{"modo":"spread","padroes":["4-2","3-2","5-1"],"pares":[1,2,3,4],"reps":[0,1],"consec":[1,2],"somaLow":127,"somaHigh":223},"megamillions":{"modo":"spread","padroes":["4-2","3-2","5-1"],"pares":[1,2,3,4],"reps":[0,1],"consec":[1,2],"somaLow":129,"somaHigh":226}};
var SS_SEED_PWA = {
  N: 857,
  colFreq: [
    [447,236,98,45,20,7,2,2,0,0],
    [133,224,206,157,84,35,14,4,0,0],
    [27,86,165,204,176,116,64,17,2,0],
    [1,18,81,142,185,185,138,81,26,0],
    [0,0,18,57,108,181,200,168,103,22],
    [0,0,2,8,33,79,160,229,206,140],
    [0,0,0,0,3,17,40,125,229,443]
  ],
  colAtraso: [
    [1,0,8,16,3,42,111,202,857,857],
    [18,0,9,2,3,42,53,111,857,857],
    [20,10,14,0,1,3,16,13,111,857],
    [52,20,11,0,2,1,3,13,80,857],
    [857,857,32,15,0,2,1,3,13,35],
    [857,857,121,32,11,7,2,0,4,6],
    [857,857,857,857,20,11,7,9,0,3]
  ],
  somaLow: 22, somaHigh: 41, somaMed: 31.7,
  crossValid: [2, 3, 1],
  seqValid: [1, 2, 0, 3],
  adjValid: [2, 3, 4]
};
var _BRSEED_KEY_PWA = { diasorte: 'diadesorte' };
var _gjFiltrosCachePWA = null;
var DIAS_SORTEIO_NUM_PWA={
  megasena:[2,4,0], lotofacil:[1,2,3,4,5,0], quina:[1,2,3,4,5,0],
  lotomania:[1,3,5], duplasena:[1,3,5], diasorte:[1,2,3,4,5,0],
  supersete:[1,3,5], timemania:[2,4,0], maismilionaria:[3,5],
};
var US_DIAS_SORTEIO_PWA={powerball:[1,3,6], megamillions:[2,5]};
var _concursoVigenteErroPWA=null;
var _concursoVigenteCache={};
function _custoApostaPWA(loteria, nNum, nExtra, ssCols){
  var cfg=LOTERIA_CFG_PWA[loteria]; if(!cfg) return 0;
  if(cfg.superSete){ var p=1; (ssCols||[]).forEach(function(c){ if(c && c.length) p*=c.length; }); return cfg.preco*p; }
  if(cfg.hasTrevo){ return _comboSimples(nNum,cfg.min)*_comboSimples(Math.max(nExtra||0,cfg.trevosMin),cfg.trevosMin)*cfg.preco; }
  return _calcCustoJogoPWA(loteria, nNum);
}
function _calcCustoJogoPWA(loteria, numDezenas){
  var cfg=LOTERIA_CFG_PWA[loteria]; if(!cfg) return 0;
  if(cfg.fixo) return cfg.preco;
  return _comboSimples(numDezenas, cfg.min) * cfg.preco;
}
function _bMoneyLot(loteria, v){
  var cfg=LOTERIA_CFG_PWA[loteria];
  if(cfg && cfg.moeda==='USD') return 'US$ '+Number(v||0).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
  return _bMoney(v);
}
function _validarDezenasPWA(numeros, cfg){
  if(numeros.length<cfg.min || numeros.length>cfg.max) return {ok:false, msg:t('organizador.quantidade_invalida',{min:cfg.min,max:cfg.max})};
  if(new Set(numeros).size!==numeros.length) return {ok:false, msg:t('organizador.numero_repetido')};
  var minV=cfg.start, maxV=cfg.start+cfg.universe-1;
  for(var i=0;i<numeros.length;i++){ if(numeros[i]<minV||numeros[i]>maxV) return {ok:false, msg:t('organizador.numero_fora_faixa',{min:minV,max:maxV})}; }
  return {ok:true};
}
function _teimosinhaOpcoes(loteria, tipo){
  var cfg=LOTERIA_CFG_PWA[loteria]; if(!cfg || !cfg.teimosinha || !cfg.teimosinha.length) return [];
  if(tipo==='online'){ var mx=Math.max.apply(null,cfg.teimosinha), o=[]; for(var i=2;i<=mx;i++) o.push(i); return o; }
  return (LOTERIA_TEIMOSINHA_IMP[loteria]||cfg.teimosinha).slice();
}
async function _concursoJaRealizadoPWA(loteria, concursoNum){
  if(!loteria || !concursoNum) return { realizado:false };
  try{
    var { data } = await sb.from('resultados').select('dados').eq('loteria', loteria).maybeSingle();
    var d = _aliasResultadoPWA(data && data.dados);
    var c2 = d && parseInt(d.numero, 10);
    if(!d || !c2) return { realizado:false };
    var c1 = parseInt(concursoNum, 10);
    if(!c1) return { realizado:false };
    var vigente = d.numeroConcursoProximo ? parseInt(d.numeroConcursoProximo, 10) : (c2+1);
    if(c1 < c2) return { realizado:true, vigente:vigente };
    if(c1 === c2){
      if(d.listaDezenas && d.listaDezenas.length) return { realizado:true, vigente:vigente };
      var dataSorteio=_parseDataBR(d.dataApuracao);
      if(dataSorteio){
        var hoje=new Date(); hoje.setHours(0,0,0,0); dataSorteio.setHours(0,0,0,0);
        if(hoje>dataSorteio) return { realizado:true, vigente:vigente };
      }
    }
    // Muito à frente do vigente (ex.: número de OUTRA loteria que ficou no campo): sinaliza para quem chama pedir confirmação.
    if(c1 > vigente + 10) return { realizado:false, distante:true, vigente:vigente };
    return { realizado:false };
  }catch(e){ console.warn('[_concursoJaRealizadoPWA]', e.message); return { realizado:false }; }
}
async function _concursoVigenteCachePWA(loteria){
  var c=_concursoVigenteCache[loteria];
  if(c && Date.now()-c.ts<60000) return c.v;
  var v=await _concursoVigentePWA(loteria);
  if(v && v.concursoNum) _concursoVigenteCache[loteria]={ts:Date.now(), v:v};
  return v;
}
function _ijAvisoAcimaInfo(loteria, nNum, nExtra, ssCols){
  var cfg=LOTERIA_CFG_PWA[loteria]; if(!cfg || (cfg.fixo && !cfg.superSete)) return null;
  var custo=_custoApostaPWA(loteria,nNum,nExtra,ssCols), minimo=cfg.preco;
  if(!(custo>minimo+0.001)) return null;
  var prox=null;
  if(!cfg.superSete && !cfg.hasTrevo && nNum<cfg.max) prox={n:nNum+1, valor:_custoApostaPWA(loteria,nNum+1,nExtra,null)};
  return {n:nNum, custo:custo, minimo:minimo, minN:cfg.min, extra:custo-minimo, prox:prox};
}
function _ijAvisoAcimaTexto(loteria, i){
  var cfg=LOTERIA_CFG_PWA[loteria], m=function(v){ return _bMoneyLot(loteria,v); };
  if(cfg.superSete || cfg.hasTrevo) return t('ij.aviso_acima_generico',{min:m(i.minimo),valor:m(i.custo),extra:m(i.extra)});
  return t('ij.aviso_acima',{minN:i.minN,min:m(i.minimo),n:i.n,valor:m(i.custo),extra:m(i.extra)})+(i.prox?' '+t('ij.aviso_proximo',{n1:i.prox.n,valor1:m(i.prox.valor)}):'');
}
async function _palpitesAtivos(bolaoId){
  try{ var r=await sb.rpc('rpc_palpites_uso',{p_bolao_id:bolaoId}); if(r && !r.error && r.data && r.data.ativo===false) return false; }catch(e){}
  return true;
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
function _ssColsBolinhasHtml(ssCols,loteria,dezenasSorteadas,sorteado){
  return (ssCols||[]).map(function(colArr,ci){
    var bateu=!!(sorteado && dezenasSorteadas && dezenasSorteadas[ci]!=null &&
      (colArr||[]).some(function(d){ return Number(d)===Number(dezenasSorteadas[ci]); }));
    return (colArr||[]).map(function(n){ return bolinhaLoteria(n,loteria,bateu); }).join('');
  }).join('');
}
function _mesTimeChipHtml(loteria, extras, j){
  var d=_mesTimeCorRotulo(loteria, extras, j);
  if(!d) return '';
  return ' <span class="chip" style="background:'+d.bg+';color:'+d.fg+';border-color:'+d.bg+'">'+esc(d.rotulo)+'</span>';
}
async function _gjObterSorteadosCacheadoPWA(loteria){
  if(_gjSorteadosCachePWA && _gjSorteadosCachePWA.loteria===loteria) return _gjSorteadosCachePWA.set;
  var lote=await _historicoBuscarLotePWA(loteria, 3000); // mesmo teto do "histórica" do Desktop
  var set=_gjObterSorteadosSetPWA(lote, !!LOTERIA_CFG_PWA[loteria].superSete);
  _gjSorteadosCachePWA={loteria:loteria, set:set};
  return set;
}
async function _gjCalcFiltrosEstatCacheadoPWA(loteria, qtdHist, numDez){
  var chave=loteria+'|'+qtdHist+'|'+numDez;
  if(_gjFiltrosCachePWA && _gjFiltrosCachePWA.chave===chave) return _gjFiltrosCachePWA.filtros;
  var historico=(qtdHist==='historica') ? await _historicoBuscarLotePWA(loteria,3000) : await _historicoBuscarLotePWA(loteria, parseInt(qtdHist,10));
  var filtros=historico.length ? _calcFiltrosEstatCorePWA(historico, loteria, numDez) : null;
  _gjFiltrosCachePWA={chave:chave, filtros:filtros, historico:historico};
  return filtros;
}
function _gjGerarEstatPWA(loteria, numDez, fixos, excluidos, qty, filtros, sorteadosSet){
  var cfg=LOTERIA_CFG_PWA[loteria];
  sorteadosSet = sorteadosSet||new Set();

  var universe=[];
  if(cfg.universe===100){ for(var iu=0;iu<100;iu++) universe.push(iu); }
  else if(cfg.superSete){ for(var iu2=0;iu2<10;iu2++) universe.push(iu2); }
  else { for(var iu3=cfg.start;iu3<=cfg.start+cfg.universe-1;iu3++) universe.push(iu3); }

  if(!cfg.superSete){
    var exclFiltrado=excluidos.filter(function(n){return fixos.indexOf(n)===-1;});
    if(exclFiltrado.length){ var exSet={}; exclFiltrado.forEach(function(n){exSet[n]=true;}); universe=universe.filter(function(n){return !exSet[n];}); }
    if(universe.filter(function(n){return fixos.indexOf(n)===-1;}).length < numDez-fixos.length) return null;
  }

  var seen={};
  var jogos=[];
  var MAX=Math.max(qty*1000,5000);
  var _relax1=Math.min(MAX*0.5,30000);
  var _relax2=Math.min(MAX*0.7,40000);
  var _relax3=Math.min(MAX*0.8,35000);
  var tries=0;

  var minDiff=(!cfg.superSete && numDez>=4 && qty<=1500) ? Math.max(1, Math.ceil((numDez-fixos.length)/3)) : 0;
  var _idxDezena={};
  function _registrarIndice(jogo, idx){
    if(!minDiff) return;
    jogo.slice(0,numDez).forEach(function(n){
      if(!_idxDezena[n]) _idxDezena[n]=[];
      _idxDezena[n].push(idx);
    });
  }
  function _difereSuficiente(jogoNovo){
    if(!minDiff) return true;
    var contagem={};
    jogoNovo.slice(0,numDez).forEach(function(n){
      var lista=_idxDezena[n];
      if(!lista) return;
      lista.forEach(function(idx){ contagem[idx]=(contagem[idx]||0)+1; });
    });
    for(var k in contagem){
      if((numDez-contagem[k])<minDiff) return false;
    }
    return true;
  }

  while(jogos.length<qty && tries<MAX){
    tries++;
    var jogo=null, valido=true;

    if(cfg.superSete){
      var sseed=SS_SEED_PWA;
      var cfSS=(filtros&&filtros.colFreq)?filtros.colFreq:sseed.colFreq;
      var caSS=(filtros&&filtros.colAtraso)?filtros.colAtraso:sseed.colAtraso;
      var fixCol=[[],[],[],[],[],[],[]];
      fixos.forEach(function(v){ var c=Math.floor(v/10); if(c>=0&&c<7) fixCol[c].push(v%10); });
      var exGlobal={}; excluidos.filter(function(v){return v<10;}).forEach(function(v){exGlobal[v]=true;});
      var porColuna = numDez<=7?1:numDez<=14?2:3;
      var cols=[];
      for(var col=0; col<7; col++){
        var escolhidosSet={}; var escolhidos=[];
        fixCol[col].filter(function(dg){return !exGlobal[dg];}).slice(0,porColuna).forEach(function(dg){ if(!escolhidosSet[dg]){escolhidosSet[dg]=true; escolhidos.push(dg);} });
        var guard=0;
        while(escolhidos.length<porColuna && guard<60){
          guard++;
          var dig=null;
          if(cfSS && cfSS[col]){
            var cf=cfSS[col], ca=caSS?caSS[col]:null;
            var totCf=cf.reduce(function(a,b){return a+b;},0)||1;
            var maxCa=ca?Math.max.apply(null,ca.concat([1])):1;
            var pesosD=[];
            for(var dd=0; dd<10; dd++){
              if(exGlobal[dd]||escolhidosSet[dd]){ pesosD.push(0); continue; }
              var pBase=(cf[dd]||0)/totCf;
              if(pBase<0.015){ pesosD.push(0); continue; }
              var at2=ca?((ca[dd]!=null?ca[dd]:maxCa)/maxCa):0.5;
              pesosD.push(pBase*(0.8+0.4*at2)*(0.9+Math.random()*0.2));
            }
            var totD=pesosD.reduce(function(a,b){return a+b;},0);
            if(totD<=0){
              var poss=[]; for(var dd2=0;dd2<10;dd2++){ if(!exGlobal[dd2]&&!escolhidosSet[dd2]) poss.push(dd2); }
              dig=poss.length?poss[Math.floor(Math.random()*poss.length)]:null;
            } else {
              var r=Math.random()*totD; dig=0;
              for(var dd3=0; dd3<10; dd3++){ if(pesosD[dd3]<=0) continue; r-=pesosD[dd3]; dig=dd3; if(r<=0) break; }
            }
          } else {
            var poss2=[]; for(var dd4=0;dd4<10;dd4++){ if(!exGlobal[dd4]&&!escolhidosSet[dd4]) poss2.push(dd4); }
            dig=poss2.length?poss2[Math.floor(Math.random()*poss2.length)]:null;
          }
          if(dig===null) break;
          escolhidosSet[dig]=true; escolhidos.push(dig);
        }
        cols.push(escolhidos.slice().sort(function(a,b){return a-b;}));
      }
      jogo=[]; cols.forEach(function(c){ jogo=jogo.concat(c); });
      jogo._ssCols=cols;
      if(sseed && porColuna===1 && tries<=_relax2){
        var somaD=jogo.reduce(function(a,v){return a+v%10;},0);
        if(somaD<sseed.somaLow||somaD>sseed.somaHigh) valido=false;
      }
    } else if(cfg.americano){
      jogo=_gerarJogoSimplesPWA(universe,numDez,fixos);
    } else if(filtros && tries<=_relax2){
      try{
        var r=_gerarJogoEstatPWA(universe,numDez,fixos,filtros,loteria);
        jogo=r.jogo; valido=r.valido;
      }catch(e){ jogo=_gerarJogoSimplesPWA(universe,numDez,fixos); valido=true; }
    } else {
      jogo=_gerarJogoSimplesPWA(universe,numDez,fixos);
      valido=true;
    }

    if(!jogo||jogo.length<numDez) continue;
    var k=jogo.slice(0,numDez).join(',');
    if(seen[k]) continue;
    seen[k]=true;
    if(sorteadosSet.has(k)) continue;

    if(valido||tries>_relax1){
      if(minDiff && tries<=_relax3 && !_difereSuficiente(jogo)) continue;
      _registrarIndice(jogo, jogos.length);
      jogos.push(jogo);
    }
  }

  if(jogos.length<qty && !cfg.superSete){
    var guard2=0;
    var GMAX=qty*2000+10000;
    while(jogos.length<qty && guard2<GMAX){
      guard2++;
      var jogoF=_gerarJogoSimplesPWA(universe,numDez,fixos);
      if(!jogoF||jogoF.length<numDez) continue;
      var kF=jogoF.slice(0,numDez).join(',');
      if(seen[kF]) continue;
      if(minDiff && guard2<=GMAX*0.8 && !_difereSuficiente(jogoF)) continue;
      seen[kF]=true;
      _registrarIndice(jogoF, jogos.length);
      jogos.push(jogoF);
    }
  }

  return jogos.length?jogos:null;
}
function _calcularScoreRankingPWA(loteria, filtros, excluidos, topN){
  var cfg=LOTERIA_CFG_PWA[loteria];
  if(!filtros||!filtros.scoreGlobalPorNum) return null;
  var universo=[];
  if(cfg.universe===100){ for(var i=0;i<100;i++) universo.push(i); }
  else { for(var i2=0;i2<cfg.universe;i2++) universo.push(i2+cfg.start); }
  var exclSet={}; (excluidos||[]).forEach(function(n){exclSet[n]=true;});
  var candidatos=universo.filter(function(n){return !exclSet[n];});
  var ranking=candidatos.slice().sort(function(a,b){ return (filtros.scoreGlobalPorNum[b]||0)-(filtros.scoreGlobalPorNum[a]||0); });
  var topDez=ranking.slice(0, Math.min(topN, candidatos.length));
  return {ranking:ranking, topDez:topDez};
}
function _topCombosPWA(grupo, qty, numDez, fixos, filtros){
  var sorted=grupo.slice().sort(function(a,b){ return (filtros.scoreGlobalPorNum[b]||0)-(filtros.scoreGlobalPorNum[a]||0); });
  var livres=sorted.filter(function(n){ return fixos.indexOf(n)===-1; });
  var fixG=fixos.filter(function(n){ return grupo.indexOf(n)!==-1; });
  var need=numDez-fixG.length;
  if(need<0||livres.length<need) return [];
  var minDiff=Math.max(2, Math.ceil(numDez/3));
  var TARGET=Math.min(qty*20, 3000);
  var X=need;
  while(X<livres.length && _combPWA(X,need)<TARGET) X++;
  X=Math.min(X, livres.length);
  var pool=livres.slice(0,X);
  var all=[];
  function gen(start,cur){
    if(all.length>=TARGET) return;
    if(cur.length===need){ all.push(fixG.concat(cur).sort(function(a,b){return a-b;})); return; }
    for(var i=start;i<pool.length&&cur.length+(pool.length-i)>=need;i++){ cur.push(pool[i]); gen(i+1,cur); cur.pop(); }
  }
  gen(0,[]);
  all.sort(function(a,b){ return _scoreComboPWA(b,filtros)-_scoreComboPWA(a,filtros); });
  var sel=[];
  var _idxSel={};
  function _diversoOk(combo){
    var contagem={};
    combo.forEach(function(n){
      var lista=_idxSel[n];
      if(!lista) return;
      lista.forEach(function(idx){ contagem[idx]=(contagem[idx]||0)+1; });
    });
    for(var k in contagem){
      if((numDez-contagem[k])<minDiff) return false;
    }
    return true;
  }
  for(var ci=0; ci<all.length && sel.length<qty; ci++){
    var combo=all[ci];
    if(_diversoOk(combo)){
      combo.forEach(function(n){
        if(!_idxSel[n]) _idxSel[n]=[];
        _idxSel[n].push(sel.length);
      });
      sel.push(combo);
    }
  }
  if(sel.length<qty){
    var selSet={}; sel.forEach(function(c){selSet[c.join(',')]=true;});
    for(var ci2=0; ci2<all.length && sel.length<qty; ci2++){
      var combo2=all[ci2];
      if(!selSet[combo2.join(',')]) sel.push(combo2);
    }
  }
  return sel;
}
function _gjHistoricoDoCachePWA(){ return (_gjFiltrosCachePWA&&_gjFiltrosCachePWA.historico)||[]; }
function _gerarComIAPWA(loteria, numDez, fixos, excluidos, qty, historico, sorteadosSet){
  var cfg=LOTERIA_CFG_PWA[loteria];
  sorteadosSet = sorteadosSet||new Set();

  var universe=[];
  if(cfg.universe===100){ for(var iu=0;iu<100;iu++) universe.push(iu); }
  else if(cfg.superSete){ for(var iu2=0;iu2<10;iu2++) universe.push(iu2); }
  else { for(var iu3=cfg.start;iu3<=cfg.start+cfg.universe-1;iu3++) universe.push(iu3); }

  if(!cfg.superSete){
    var exclFiltrado=excluidos.filter(function(n){return fixos.indexOf(n)===-1;});
    if(exclFiltrado.length){ var exSet={}; exclFiltrado.forEach(function(n){exSet[n]=true;}); universe=universe.filter(function(n){return !exSet[n];}); }
  }

  var N=historico.length;
  var histOrd=historico.slice().sort(function(a,b){ return parseInt(b.concurso||0)-parseInt(a.concurso||0); });

  var freq={};
  universe.forEach(function(n){freq[n]=0;});
  historico.forEach(function(h){ h.dezenas.forEach(function(n){ if(freq[n]!==undefined) freq[n]++; }); });

  var atraso={};
  universe.forEach(function(n){atraso[n]=N;});
  histOrd.forEach(function(h,pos){ h.dezenas.forEach(function(n){ if(atraso[n]===N) atraso[n]=pos; }); });

  var POOL_SHARE=0.94;
  var scores_pool={};
  var mf=N/universe.length;
  universe.forEach(function(n){
    var f=freq[n]||0;
    var at=atraso[n];
    scores_pool[n]=(f/mf)*0.5 + Math.min(at,20)/20*0.5;
  });
  var sorted_pool=universe.slice().sort(function(a,b){ return scores_pool[b]-scores_pool[a]; });
  var poolSize=Math.ceil(universe.length*POOL_SHARE);
  var poolSet={}; sorted_pool.slice(0,poolSize).forEach(function(n){poolSet[n]=true;});

  var filtros = (N>=5) ? (_calcFiltrosEstatCorePWA(historico, loteria, numDez)||{}) : {};
  var ssFiltrosIA = cfg.superSete ? _calcFiltrosEstatCorePWA(historico, loteria, numDez) : null;

  function scoreNum(n, mode){
    var f=freq[n]||0;
    var at=atraso[n];
    var fNorm=f/mf;
    var atN=at/N;
    var fj10=(filtros.janelaMovel&&filtros.janelaMovel[10]&&filtros.janelaMovel[10][n])||0;
    var fjNorm=fj10/Math.max(Math.min(10,N)*numDez/(universe.length||1),0.1);
    var tend=(filtros.tendencia&&filtros.tendencia[n]);
    var tendScore=tend==='hot'?1.5:(tend==='cold'?0.3:1.0);
    var corScore=(filtros.topCooc&&filtros.topCooc[n]) ? ((filtros.topCooc[n][0].v+(filtros.topCooc[n][1]?filtros.topCooc[n][1].v:0))/2) : 0.5;
    var cicloBonus=(filtros.cicloAtual&&filtros.cicloAtual.ausentes&&filtros.cicloAtual.ausentes.indexOf(n)!==-1)?1.5:0.8;
    var modeScore;
    if(mode==='hot') modeScore=fNorm*2.5 + Math.max(0,1-at/10)*0.5 + Math.random()*0.2;
    else if(mode==='overdue') modeScore=atN*3.0 + (1-fNorm)*0.5 + Math.random()*0.2;
    else if(mode==='balanced') modeScore=fNorm*1.0 + atN*1.0 + (1-Math.abs(fNorm-1))*0.5 + Math.random()*0.3;
    else if(mode==='random') modeScore=Math.random();
    else { var recentScore=at<=3?1.5:(at<=6?1.0:(at<=10?0.6:0.3)); modeScore=recentScore*1.5 + fNorm*0.8 + Math.random()*0.2; }
    return fNorm*0.20 + atN*0.20 + fjNorm*tendScore*0.15 + corScore*0.10 + cicloBonus*0.10 + modeScore*0.25;
  }

  function gerarJogoPorTipo(mode, _depth){
    if(cfg.superSete){
      var cfA=ssFiltrosIA?ssFiltrosIA.colFreq:null;
      var caA=ssFiltrosIA?ssFiltrosIA.colAtraso:null;
      var sseed=SS_SEED_PWA;
      var fixCol=[[],[],[],[],[],[],[]];
      fixos.forEach(function(v){ var c=Math.floor(v/10); if(c>=0&&c<7) fixCol[c].push(v%10); });
      var exGlobal={}; excluidos.filter(function(v){return v<10;}).forEach(function(v){exGlobal[v]=true;});
      var porColuna = numDez<=7?1:numDez<=14?2:3;
      var cols=[];
      for(var col=0; col<7; col++){
        var cf=cfA?cfA[col]:sseed.colFreq[col];
        var ca=caA?caA[col]:sseed.colAtraso[col];
        var escolhidosSet={}; var escolhidos=[];
        fixCol[col].filter(function(dg){return !exGlobal[dg];}).slice(0,porColuna).forEach(function(dg){ if(!escolhidosSet[dg]){escolhidosSet[dg]=true; escolhidos.push(dg);} });
        var guard=0;
        while(escolhidos.length<porColuna && guard<60){
          guard++;
          var dig=null;
          if(cf){
            var totCf=cf.reduce(function(a,b){return a+b;},0)||1;
            var maxCa=ca?Math.max.apply(null,ca.concat([1])):1;
            var pesosD=[];
            for(var dd=0; dd<10; dd++){
              if(exGlobal[dd]||escolhidosSet[dd]){ pesosD.push(0); continue; }
              var pBase=(cf[dd]||0)/totCf;
              if(pBase<0.015){ pesosD.push(0); continue; }
              var at2=ca?((ca[dd]!=null?ca[dd]:maxCa)/maxCa):0.5;
              var sc;
              if(mode==='hot') sc=Math.pow(pBase,1.5);
              else if(mode==='overdue') sc=pBase*(0.5+at2);
              else if(mode==='random') sc=pBase;
              else if(mode==='balanced') sc=pBase*(0.8+0.3*at2);
              else sc=pBase*(1.0+0.25*at2);
              pesosD.push(sc*(0.9+Math.random()*0.2));
            }
            var totD=pesosD.reduce(function(a,b){return a+b;},0);
            if(totD<=0){
              var poss=[]; for(var dd2=0;dd2<10;dd2++){ if(!exGlobal[dd2]&&!escolhidosSet[dd2]) poss.push(dd2); }
              dig=poss.length?poss[Math.floor(Math.random()*poss.length)]:null;
            } else {
              var r=Math.random()*totD; dig=0;
              for(var dd3=0;dd3<10;dd3++){ if(pesosD[dd3]<=0) continue; r-=pesosD[dd3]; dig=dd3; if(r<=0) break; }
            }
          } else {
            var poss2=[]; for(var dd4=0;dd4<10;dd4++){ if(!exGlobal[dd4]&&!escolhidosSet[dd4]) poss2.push(dd4); }
            dig=poss2.length?poss2[Math.floor(Math.random()*poss2.length)]:null;
          }
          if(dig===null) break;
          escolhidosSet[dig]=true; escolhidos.push(dig);
        }
        cols.push(escolhidos.slice().sort(function(a,b){return a-b;}));
      }
      var jogoSS=[]; cols.forEach(function(c){ jogoSS=jogoSS.concat(c); });
      jogoSS._ssCols=cols;
      var depth=_depth||0;
      if(sseed && porColuna===1 && depth<25){
        var somaD=jogoSS.reduce(function(a,v){return a+v%10;},0);
        if(somaD<sseed.somaLow||somaD>sseed.somaHigh) return gerarJogoPorTipo(mode, depth+1);
      }
      return jogoSS;
    }

    var livres=universe.filter(function(n){ return poolSet[n]&&fixos.indexOf(n)===-1; });
    var needed=numDez-fixos.length;
    var melhorJogo=null, melhorScore=-1;
    var _att=qty>500?6:(qty>100?16:80);
    for(var attempt=0; attempt<_att; attempt++){
      var tempPool=livres.slice();
      var jogo=[];
      while(jogo.length<needed && tempPool.length>0){
        var scores_map=tempPool.map(function(n){ return {n:n, s:Math.max(scoreNum(n,mode),0.01)}; });
        var tot=scores_map.reduce(function(a,x){return a+x.s;},0);
        var r=Math.random()*tot;
        var idx=0;
        for(;idx<scores_map.length-1;idx++){ r-=scores_map[idx].s; if(r<=0) break; }
        jogo.push(scores_map[idx].n);
        tempPool.splice(idx,1);
      }
      var jogoFinal=fixos.concat(jogo).sort(function(a,b){return a-b;});
      if(jogoFinal.length===numDez && _validarJogoIAPWA(jogoFinal, filtros, loteria)){
        var sc=jogoFinal.reduce(function(a,n){return a+scoreNum(n,mode);},0);
        if(sc>melhorScore){ melhorScore=sc; melhorJogo=jogoFinal; }
      }
    }
    return melhorJogo || fixos.concat(livres.slice().sort(function(){return Math.random()-0.5;}).slice(0,needed)).sort(function(a,b){return a-b;});
  }

  var tipos=['main','hot','overdue','balanced','random'];
  var jogosIA=[];
  var seen={};
  var iter=0;
  while(jogosIA.length<qty && iter<qty*20){
    iter++;
    var mode=tipos[iter%tipos.length];
    var jogo=gerarJogoPorTipo(mode);
    var key=jogo.join('-');
    if(seen[key]) continue;
    seen[key]=true;
    if(sorteadosSet.has(jogo.slice(0,numDez).join(','))) continue;
    jogosIA.push({jogo:jogo, mode:mode});
  }

  if(!jogosIA.length) return null;

  jogosIA.forEach(function(item){ item.jogo._scoreJogo=_calcScoreJogoPWA(item.jogo, filtros, loteria); });
  var porModo={};
  jogosIA.forEach(function(item){ if(!porModo[item.mode]) porModo[item.mode]=[]; porModo[item.mode].push(item); });
  Object.keys(porModo).forEach(function(m){ porModo[m].sort(function(a,b){ return (b.jogo._scoreJogo||0)-(a.jogo._scoreJogo||0); }); });
  var reordenado=[]; var idx2=0;
  while(reordenado.length<jogosIA.length){
    var m=tipos[idx2%tipos.length]; idx2++;
    if(porModo[m]&&porModo[m].length) reordenado.push(porModo[m].shift());
  }

  return reordenado.map(function(item){ return item.jogo; });
}
function _gjGerarUrna(loteria, numDez, fixos, excluidos, qty, shuffleFn, sorteadosSet){
  var cfg=LOTERIA_CFG_PWA[loteria];
  var sSet=sorteadosSet||new Set();
  var MAX_TENT=30;
  var jogos=[];
  if(cfg.superSete){
    var porColuna = numDez<=7?1:numDez<=14?2:3;
    var fixCol=[[],[],[],[],[],[],[]];
    fixos.forEach(function(v){ var c=Math.floor(v/10); if(c>=0&&c<7) fixCol[c].push(v%10); });
    var exGlobal=new Set(excluidos.filter(function(v){ return v<10; }));
    var baseCol=fixCol.map(function(fc){ var fx=new Set(fc); var arr=[]; for(var d=0;d<10;d++) if(!exGlobal.has(d)&&!fx.has(d)) arr.push(d); return arr; });
    var bags=[[],[],[],[],[],[],[]];
    for(var g=0; g<qty; g++){
      var jogo, tentSS=0;
      do{
        var cols=[];
        for(var c=0;c<7;c++){
          var escolhidos=Array.from(new Set(fixCol[c])).slice(0,porColuna);
          var cur=new Set(escolhidos);
          var guard=0;
          while(escolhidos.length<porColuna && guard++<60){
            if(!bags[c].length) bags[c]=shuffleFn(baseCol[c].slice());
            if(!bags[c].length) break;
            var dg=bags[c].pop();
            if(cur.has(dg)) continue;
            cur.add(dg); escolhidos.push(dg);
          }
          cols.push(escolhidos.sort(function(a,b){ return a-b; }));
        }
        jogo=cols.reduce(function(a,c){ return a.concat(c); },[]);
        jogo._ssCols=cols;
        tentSS++;
      }while(sSet.has(jogo.join(',')) && tentSS<MAX_TENT);
      jogos.push(jogo);
    }
  } else {
    var fixoSet=new Set(fixos);
    var univArr=[]; for(var n=cfg.start;n<=cfg.start+cfg.universe-1;n++) if(excluidos.indexOf(n)===-1) univArr.push(n);
    var bagSource=univArr.filter(function(x){ return !fixoSet.has(x); });
    var needPerGame=numDez-fixos.length;
    if(bagSource.length<needPerGame) return null;
    var bag=[];
    var refill=function(){ bag=shuffleFn(bagSource.slice()); };
    for(var g2=0; g2<qty; g2++){
      var jogoFinal, tent2=0;
      do{
        var cur2=new Set(fixos);
        var drawn=[];
        var holdBack=[];
        var guard2=0;
        while(drawn.length<needPerGame && guard2++<bagSource.length*4+50){
          if(!bag.length) refill();
          var num=bag.pop();
          if(cur2.has(num)){ holdBack.push(num); continue; }
          cur2.add(num); drawn.push(num);
        }
        if(holdBack.length){ holdBack.forEach(function(h){ bag.push(h); }); shuffleFn(bag); }
        jogoFinal=fixos.concat(drawn).sort(function(a,b){ return a-b; });
        tent2++;
        if(sSet.has(jogoFinal.join(','))){ jogoFinal.forEach(function(n){ if(!fixoSet.has(n)) bag.push(n); }); shuffleFn(bag); }
      }while(sSet.has(jogoFinal.join(',')) && tent2<MAX_TENT);
      jogos.push(jogoFinal);
    }
  }
  return jogos;
}
function _gjSortearExtras(loteria, shuffleFn){
  var cfg=LOTERIA_CFG_PWA[loteria];
  var extras={mes:null,time:null,extra:null,ssCols:null,teimosinhaConcursos:null};
  if(cfg.temMes) extras.mes = shuffleFn([1,2,3,4,5,6,7,8,9,10,11,12])[0];
  if(cfg.temTime) extras.time = shuffleFn(Array.from({length:LA_TIMEMANIA_TIMES.length},function(_,i){ return i; }))[0];
  if(cfg.americano) extras.extra = 1+shuffleFn(Array.from({length:cfg.bolaExtraMax},function(_,i){ return i; }))[0];
  return extras;
}
function _gjSortearTrevos(cfg, shuffleFn){
  if(!cfg.hasTrevo) return null;
  var pool=[]; for(var i=1;i<=cfg.trevosUniverse;i++) pool.push(i);
  return shuffleFn(pool.slice()).slice(0,cfg.trevosMin).sort(function(a,b){ return a-b; });
}
function _shuffleCryptoPWA(a){ for(var i=a.length-1;i>0;i--){ var j=_cryptoRandomIntPWA(i+1); var t=a[i];a[i]=a[j];a[j]=t; } return a; }
function _seedFromStringPWA(str){ var h=2166136261>>>0; for(var i=0;i<str.length;i++){ h^=str.charCodeAt(i); h=Math.imul(h,16777619); } return h>>>0; }
function _mulberry32PWA(seed){ var a=seed>>>0; return function(){ a=a+0x6D2B79F5|0; var t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }
function _shuffleSeededPWA(a,rng){ for(var i=a.length-1;i>0;i--){ var j=Math.floor(rng()*(i+1)); var t=a[i];a[i]=a[j];a[j]=t; } return a; }
function _shuffleArr(a){ for(var i=a.length-1;i>0;i--){ var j=Math.floor(Math.random()*(i+1)); var t=a[i];a[i]=a[j];a[j]=t; } return a; }
function loterianome(l){
  return {megasena:'Mega-Sena',lotofacil:'Lotofácil',quina:'Quina',lotomania:'Lotomania',
    duplasena:'Dupla Sena',diasorte:'Dia de Sorte',supersete:'Super Sete',timemania:'Timemania',
    maismilionaria:'+Milionária',powerball:'Powerball',megamillions:'Mega Millions'}[l]||l||'—';
}
function _bMoney(v){ return 'R$ '+Number(v||0).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2}); }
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
function _comboSimples(n,k){ if(k>n||k<0) return 0; if(k===0||k===n) return 1; var r=1; for(var i=0;i<k;i++){ r=r*(n-i)/(i+1); } return Math.round(r); }
function _aliasResultadoPWA(d){
  if(!d || typeof d!=='object') return d;
  var o=Object.assign({},d);
  if(o.numero==null && o.concurso!=null) o.numero=o.concurso;
  if(!o.dataApuracao && o.data) o.dataApuracao=o.data;
  if(!o.listaDezenas && o.dezenas) o.listaDezenas=o.dezenas;
  if(o.numeroConcursoProximo==null && o.proximoConcurso!=null) o.numeroConcursoProximo=o.proximoConcurso;
  return o;
}
function _parseDataBR(str){
  if(!str) return null;
  var m=String(str).match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if(!m) return null;
  var dt=new Date(+m[3],+m[2]-1,+m[1]);
  return isNaN(dt.getTime())?null:dt;
}
async function _concursoVigentePWA(loteria){
  var v=null;
  for(var tent=0;tent<3;tent++){
    v=await _concursoVigenteUmaVezPWA(loteria);
    if(v&&v.concursoNum){ _concursoVigenteErroPWA=null; return v; }
    if(tent<2) await new Promise(function(r){ setTimeout(r,700*(tent+1)); });
  }
  return v||{concursoNum:null, concursoData:null};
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
function esc(s){ return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];}); }
async function _historicoBuscarLotePWA(loteria, qtd){
  var { data, error } = await sb.rpc('rpc_historico_lote', { p_loteria: loteria, p_limite: qtd });
  if(error || !data) return [];
  return data.map(function(row){ return _historicoRowParaStatsPWA(row.concurso, row.dados); })
             .filter(function(h){ return h && h.dezenas.length>0; });
}
function _gjObterSorteadosSetPWA(historicoLote, superSete){
  var s=new Set();
  var mk=function(dz){ var nums=dz.map(Number); return superSete?nums.join(','):nums.slice().sort(function(a,b){return a-b;}).join(','); };
  (historicoLote||[]).forEach(function(h){
    if(h.dezenas&&h.dezenas.length) s.add(mk(h.dezenas));
    if(h.dezenas2&&h.dezenas2.length) s.add(mk(h.dezenas2));
  });
  return s;
}
function _calcFiltrosEstatCorePWA(historico, loteria, numDez){
  if(!historico.length) return null;
  var cfg=LOTERIA_CFG_PWA[loteria];
  var n=historico.length;
  var moldura=_getMolduraPWA(loteria);
  if(cfg.superSete){
    var hoSS=historico.slice().sort(function(a,b){ return parseInt(b.concurso||0)-parseInt(a.concurso||0); });
    var seedSS=SS_SEED_PWA;
    var cfSS=seedSS.colFreq.map(function(r){ return r.slice(); });
    var caSS=[];
    for(var col=0; col<7; col++){
      var base=seedSS.colAtraso[col];
      caSS.push(base.map(function(a,dig){
        for(var i=0;i<hoSS.length;i++){ if((hoSS[i].dezenas[col]%10)===dig) return i; }
        return Math.max(a,n);
      }));
    }
    hoSS.slice(0,50).forEach(function(h){
      h.dezenas.forEach(function(v,c){ if(c<7) cfSS[c][v%10]=(cfSS[c][v%10]||0)+3; });
    });
    return {
      superSete:true, colFreq:cfSS, colAtraso:caSS,
      lastDigsSS: hoSS.length>0?hoSS[0].dezenas:null,
      somaLow: seedSS.somaLow, somaHigh: seedSS.somaHigh, somaMedia: seedSS.somaMed,
      ultimasDezenas: hoSS.length>0?new Set(hoSS[0].dezenas):new Set(),
      penultimaDezenas: hoSS.length>1?new Set(hoSS[1].dezenas):new Set(),
      freq:{}, atraso:{}, maxAtraso:n, mediaAtraso:1, mediaFreq:1,
      paresValidos:[], primosValidos:[], fibValidos:[], moldura:new Set(),
      molduraValidos:[], repValidos:[], consecValidos:[], cicloScore:null,
      linhasValidas:[], colsValidas:[], mult3Validos:[], quadrantesValidos:[], padFaixas:null
    };
  }

  var freq={};
  historico.forEach(function(h){ h.dezenas.forEach(function(x){ freq[x]=(freq[x]||0)+1; }); });
  var freqVals=Object.keys(freq).map(function(k){ return freq[k]; });
  var mediaFreq=freqVals.reduce(function(a,b){return a+b;},0)/Math.max(freqVals.length,1);
  var atraso={};
  var histOrd=historico.slice().sort(function(a,b){ return parseInt(b.concurso||0)-parseInt(a.concurso||0); });
  histOrd.forEach(function(h,pos){ h.dezenas.forEach(function(x){ if(atraso[x]===undefined) atraso[x]=pos; }); });
  var atrasoVals=Object.keys(atraso).map(function(k){ return atraso[k]; });
  var maxAtraso=Math.max.apply(null, atrasoVals.concat([1]));
  var mediaAtraso=atrasoVals.reduce(function(a,b){return a+b;},0)/Math.max(atrasoVals.length,1);
  var distPI={};
  historico.forEach(function(h){ var p=h.dezenas.filter(function(x){return x%2===0;}).length; distPI[p]=(distPI[p]||0)+1; });
  var paresValidos=_topEntriesPWA(distPI,4).map(function(k){return parseInt(k);});
  var somas=historico.map(function(h){ return h.dezenas.reduce(function(a,b){return a+b;},0); });
  var somaMedia=somas.reduce(function(a,b){return a+b;},0)/n;
  var somaStd=Math.sqrt(somas.map(function(s){return Math.pow(s-somaMedia,2);}).reduce(function(a,b){return a+b;},0)/n)||1;
  var somaLow=Math.round(somaMedia-somaStd);
  var somaHigh=Math.round(somaMedia+somaStd);
  var distPrimos={};
  historico.forEach(function(h){ var p=h.dezenas.filter(function(x){return PRIMOS_PWA.has(x);}).length; distPrimos[p]=(distPrimos[p]||0)+1; });
  var primosValidos=_topEntriesPWA(distPrimos,3).map(function(k){return parseInt(k);});
  var distFib={};
  historico.forEach(function(h){ var f=h.dezenas.filter(function(x){return FIBONACCI_PWA.has(x);}).length; distFib[f]=(distFib[f]||0)+1; });
  var fibValidos=_topEntriesPWA(distFib,3).map(function(k){return parseInt(k);});
  var distMoldura={};
  historico.forEach(function(h){ var m=h.dezenas.filter(function(x){return moldura.has(x);}).length; distMoldura[m]=(distMoldura[m]||0)+1; });
  var molduraValidos=_topEntriesPWA(distMoldura,4).map(function(k){return parseInt(k);});
  var distRep={};
  histOrd.forEach(function(h,i){ if(i===0) return; var prev=new Set(histOrd[i-1].dezenas); var rep=h.dezenas.filter(function(x){return prev.has(x);}).length; distRep[rep]=(distRep[rep]||0)+1; });
  var repValidos=_topEntriesPWA(distRep,4).map(function(k){return parseInt(k);});
  var ultimasDezenas=histOrd.length>0?new Set(histOrd[0].dezenas):new Set();
  function maxConsecPWA(dezenas){
    var s=dezenas.slice().sort(function(a,b){return a-b;});
    var max=1, cur=1;
    for(var i=1;i<s.length;i++){ if(s[i]===s[i-1]+1) cur++; else cur=1; if(cur>max) max=cur; }
    return max;
  }
  var distConsec={};
  historico.forEach(function(h){ var c=maxConsecPWA(h.dezenas); distConsec[c]=(distConsec[c]||0)+1; });
  var consecValidos=_topEntriesPWA(distConsec,4).map(function(k){return parseInt(k);});
  var cicloScore=null;
  if(loteria==='lotofacil'){
    var ult6=histOrd.slice(0,6);
    cicloScore={};
    for(var ci=1;ci<=25;ci++) cicloScore[ci]=0;
    ult6.forEach(function(h){ h.dezenas.forEach(function(x){ if(cicloScore[x]!==undefined) cicloScore[x]++; }); });
  }

  var padFaixas2=_getPadraoFaixasPWA(loteria);
  var padModo2=_getPadraoModoPWA(loteria);
  var seedBR2=_brSeedDe(loteria);
  var quadrantesValidos2=[];
  if(padFaixas2){
    var locais2=n>=60?_topPadroesPWA(historico,padFaixas2,0.6,12,padModo2):[];
    var setQ={};
    (seedBR2?seedBR2.padroes:[]).forEach(function(p){setQ[p]=true;});
    locais2.forEach(function(p){setQ[p]=true;});
    quadrantesValidos2=Object.keys(setQ);
  }

  var _us2=!!(seedBR2&&n<60);

  var janelaMovel={};
  var histOrdJM=histOrd;
  [5,10,20,50].forEach(function(janela){
    var jSlice=histOrdJM.slice(0,Math.min(janela,n));
    var fj={};
    jSlice.forEach(function(h){ h.dezenas.forEach(function(x){ fj[x]=(fj[x]||0)+1; }); });
    janelaMovel[janela]=fj;
  });

  var _uniArr;
  if(cfg.universe===100){ _uniArr=[]; for(var iu=0;iu<100;iu++) _uniArr.push(iu); }
  else { _uniArr=[]; for(var iu2=0;iu2<cfg.universe;iu2++) _uniArr.push(iu2+cfg.start); }

  var tendencia={};
  _uniArr.forEach(function(x){
    var f5=(janelaMovel[5]&&janelaMovel[5][x])||0;
    var f20=(janelaMovel[20]&&janelaMovel[20][x])||0;
    var ratio=f5/Math.max(f20/4,0.1);
    if(ratio>1.4) tendencia[x]='hot';
    else if(ratio<0.6) tendencia[x]='cold';
    else tendencia[x]='stable';
  });

  var cooc={};
  var freqPorDezena={};
  historico.forEach(function(h){
    h.dezenas.forEach(function(a){
      freqPorDezena[a]=(freqPorDezena[a]||0)+1;
      h.dezenas.forEach(function(b){ if(a<b){ var k=a+'-'+b; cooc[k]=(cooc[k]||0)+1; } });
    });
  });
  var coocNorm={};
  Object.keys(cooc).forEach(function(k){
    var parts=k.split('-').map(Number);
    var a=parts[0], b=parts[1];
    var minF=Math.min(freqPorDezena[a]||1, freqPorDezena[b]||1);
    coocNorm[k]=cooc[k]/minF;
  });
  var topCooc={};
  _uniArr.forEach(function(x){
    var pares=_uniArr.filter(function(y){return y!==x;}).map(function(y){
      var k=Math.min(x,y)+'-'+Math.max(x,y);
      return {n:y, v:coocNorm[k]||0};
    }).sort(function(a,b){return b.v-a.v;}).slice(0,5);
    topCooc[x]=pares;
  });

  var _dispersoes=historico.map(function(h){
    var s=h.dezenas.slice().sort(function(a,b){return a-b;});
    var m=s.reduce(function(a,b){return a+b;},0)/s.length;
    var std=Math.sqrt(s.map(function(v){return Math.pow(v-m,2);}).reduce(function(a,b){return a+b;},0)/s.length);
    var amp=s[s.length-1]-s[0];
    return {std:std, amp:amp};
  });
  var dispStdMedia=_dispersoes.reduce(function(a,b){return a+b.std;},0)/Math.max(_dispersoes.length,1);
  var dispStdStd=Math.sqrt(_dispersoes.map(function(d2){return Math.pow(d2.std-dispStdMedia,2);}).reduce(function(a,b){return a+b;},0)/Math.max(_dispersoes.length,1));
  var dispAmpMedia=_dispersoes.reduce(function(a,b){return a+b.amp;},0)/Math.max(_dispersoes.length,1);
  var dispLimites={stdLow:Math.max(dispStdMedia-dispStdStd*1.2,2), stdHigh:dispStdMedia+dispStdStd*1.2, ampLow:Math.max(dispAmpMedia*0.5,3), ampHigh:dispAmpMedia*1.6};

  var penultimaDezenas=histOrd.length>1?new Set(histOrd[1].dezenas):new Set();
  var ant3Dezenas=(function(){ var s=new Set(); histOrd.slice(0,Math.min(3,histOrd.length)).forEach(function(h){ h.dezenas.forEach(function(x){s.add(x);}); }); return s; })();
  var ant5Dezenas=(function(){ var s=new Set(); histOrd.slice(0,Math.min(5,histOrd.length)).forEach(function(h){ h.dezenas.forEach(function(x){s.add(x);}); }); return s; })();

  var distRep2={}, distRep3={}, distRep5={};
  histOrd.forEach(function(h,i){
    if(i<1) return;
    var prev2=new Set(); histOrd.slice(Math.max(0,i-2),i).forEach(function(hh){ hh.dezenas.forEach(function(x){prev2.add(x);}); });
    var prev3=new Set(); histOrd.slice(Math.max(0,i-3),i).forEach(function(hh){ hh.dezenas.forEach(function(x){prev3.add(x);}); });
    var prev5=new Set(); histOrd.slice(Math.max(0,i-5),i).forEach(function(hh){ hh.dezenas.forEach(function(x){prev5.add(x);}); });
    var r2=h.dezenas.filter(function(x){return prev2.has(x);}).length;
    var r3=h.dezenas.filter(function(x){return prev3.has(x);}).length;
    var r5=h.dezenas.filter(function(x){return prev5.has(x);}).length;
    distRep2[r2]=(distRep2[r2]||0)+1;
    distRep3[r3]=(distRep3[r3]||0)+1;
    distRep5[r5]=(distRep5[r5]||0)+1;
  });
  var rep2Validos=_topEntriesPWA(distRep2,4).map(function(k){return parseInt(k);});
  var rep3Validos=_topEntriesPWA(distRep3,4).map(function(k){return parseInt(k);});
  var rep5Validos=_topEntriesPWA(distRep5,4).map(function(k){return parseInt(k);});

  var cicloAtual=null;
  if(!cfg.superSete){
    var apareceram=new Set();
    var cicloLen=0;
    for(var hi=0; hi<histOrd.length; hi++){
      histOrd[hi].dezenas.forEach(function(x){apareceram.add(x);});
      cicloLen++;
      if(apareceram.size>=_uniArr.length){ apareceram.clear(); cicloLen=0; }
    }
    var dezenasAusentes=_uniArr.filter(function(x){return !apareceram.has(x);});
    cicloAtual={apareceram:new Set(apareceram), ausentes:dezenasAusentes, idadeCiclo:cicloLen};
  }

  function scoreGlobalPWA(x){
    if(!x && x!==0) return 50;
    var f=freq[x]||0; var fN=f/Math.max(mediaFreq,0.01);
    var at=atraso[x]||0; var atN=at/Math.max(maxAtraso,1);
    var tend=tendencia[x]==='hot'?1.5:(tendencia[x]==='cold'?0.3:1.0);
    var fj20=(janelaMovel[20]&&janelaMovel[20][x])||0;
    var fjN=fj20/Math.max(Math.min(20,n)*numDez/(_uniArr.length||1),0.1);
    var corScore=topCooc[x]?((topCooc[x][0].v+topCooc[x][1].v)/2):0.5;
    var s = fN*0.20 + atN*0.20 + (fjN*tend)*0.15 + corScore*0.10 + (cicloAtual&&cicloAtual.ausentes.indexOf(x)!==-1?1.5:0.8)*0.10 + 0.25*0.25;
    return Math.min(Math.round(s*100),100);
  }
  var scoreGlobalPorNum={};
  _uniArr.forEach(function(x){ scoreGlobalPorNum[x]=scoreGlobalPWA(x); });

  var scoreGlobalBolaExtra=null;
  if(cfg.americano && cfg.bolaExtraMax){
    var exMax=cfg.bolaExtraMax;
    var exFreq={}; for(var ie=1;ie<=exMax;ie++) exFreq[ie]=0;
    var exTotal=0;
    historico.forEach(function(h){ var b=parseInt(h.bolaExtra)||0; if(b>=1&&b<=exMax){ exFreq[b]++; exTotal++; } });
    if(exTotal>=3){
      var histOrdExtra=historico.slice().sort(function(a,b){ return parseInt(b.concurso||0)-parseInt(a.concurso||0); });
      var exAtraso={}; for(var ie2=1;ie2<=exMax;ie2++) exAtraso[ie2]=exTotal;
      var exPos=0;
      histOrdExtra.forEach(function(h){ var b=parseInt(h.bolaExtra)||0; if(b>=1&&b<=exMax){ if(exAtraso[b]===exTotal) exAtraso[b]=exPos; exPos++; } });
      var exMf=Math.max(exTotal/exMax,0.001);
      scoreGlobalBolaExtra={};
      for(var ie3=1;ie3<=exMax;ie3++){
        var fN2=(exFreq[ie3]||0)/exMf;
        var atN2=exAtraso[ie3]/Math.max(exTotal,1);
        var s2=fN2*0.5+atN2*0.5;
        scoreGlobalBolaExtra[ie3]=Math.min(Math.round(s2*100),100);
      }
    }
  }

  var _rankFreq=_uniArr.slice().sort(function(a,b){ return (freq[b]||0)-(freq[a]||0); });
  var _qClust=Math.floor(_uniArr.length/3);
  var hotSet=new Set(_rankFreq.slice(0,_qClust));
  var coldSet=new Set(_rankFreq.slice(_uniArr.length-_qClust));
  var _distClust=historico.map(function(h){
    var hc=h.dezenas.filter(function(x){return hotSet.has(x);}).length;
    var cc=h.dezenas.filter(function(x){return coldSet.has(x);}).length;
    return hc+'-'+(h.dezenas.length-hc-cc)+'-'+cc;
  });
  var _clustCount={};
  _distClust.forEach(function(k){ _clustCount[k]=(_clustCount[k]||0)+1; });
  var clustValidos=_topEntriesPWA(_clustCount,5);

  var _gapStats=historico.map(function(h){
    var s=h.dezenas.slice().sort(function(a,b){return a-b;});
    var gaps=[];
    for(var i=1;i<s.length;i++) gaps.push(s[i]-s[i-1]);
    if(!gaps.length) return {med:0,max:0,min:0};
    return {med:gaps.reduce(function(a,b){return a+b;},0)/gaps.length, max:Math.max.apply(null,gaps), min:Math.min.apply(null,gaps)};
  });
  var gapMedMedia=_gapStats.reduce(function(a,b){return a+b.med;},0)/Math.max(_gapStats.length,1);
  var gapMedStd=Math.sqrt(_gapStats.map(function(x){return Math.pow(x.med-gapMedMedia,2);}).reduce(function(a,b){return a+b;},0)/Math.max(_gapStats.length,1));
  var gapLimites={low:Math.max(gapMedMedia-gapMedStd*1.5,0.5), high:gapMedMedia+gapMedStd*1.5};

  var _decSize=Math.ceil((_uniArr[_uniArr.length-1]-_uniArr[0]+1)/5)||10;
  var _decBase=_uniArr[0]||1;
  var _decHist=historico.map(function(h){
    var dc={};
    h.dezenas.forEach(function(nn){ var dd=Math.floor((nn-_decBase)/_decSize); dc[dd]=(dc[dd]||0)+1; });
    return Object.keys(dc).map(function(k){return dc[k];}).join(',');
  });
  var _decCount={};
  _decHist.forEach(function(k){ _decCount[k]=(_decCount[k]||0)+1; });
  var decValidos=_topEntriesPWA(_decCount,6);
  var decBase=_decBase, decSize=_decSize;

  return { freq:freq, atraso:atraso, maxAtraso:maxAtraso, mediaAtraso:mediaAtraso, mediaFreq:mediaFreq,
    paresValidos:_us2?seedBR2.pares:paresValidos, somaLow:_us2?seedBR2.somaLow:somaLow, somaHigh:_us2?seedBR2.somaHigh:somaHigh, somaMedia:somaMedia,
    primosValidos:primosValidos, fibValidos:fibValidos, moldura:moldura, molduraValidos:molduraValidos,
    repValidos:_us2?seedBR2.reps:repValidos, ultimasDezenas:ultimasDezenas, penultimaDezenas:penultimaDezenas,
    ant3Dezenas:ant3Dezenas, ant5Dezenas:ant5Dezenas, consecValidos:_us2?seedBR2.consec:consecValidos, cicloScore:cicloScore,
    quadrantesValidos:quadrantesValidos2, padFaixas:padFaixas2, padModo:padModo2, seedBR:seedBR2,
    janelaMovel:janelaMovel, tendencia:tendencia, topCooc:topCooc, dispLimites:dispLimites,
    rep2Validos:rep2Validos, rep3Validos:rep3Validos, rep5Validos:rep5Validos, cicloAtual:cicloAtual,
    scoreGlobalPorNum:scoreGlobalPorNum, scoreGlobalBolaExtra:scoreGlobalBolaExtra,
    hotSet:hotSet, coldSet:coldSet, clustValidos:clustValidos, gapLimites:gapLimites, gapMedMedia:gapMedMedia,
    decValidos:decValidos, decBase:decBase, decSize:decSize };
}
function _gerarJogoSimplesPWA(universe, numDez, fixos){
  var pool=universe.filter(function(n){return fixos.indexOf(n)===-1;});
  var shuffled=pool.slice().sort(function(){return Math.random()-0.5;});
  return fixos.concat(shuffled.slice(0,numDez-fixos.length)).sort(function(a,b){return a-b;});
}
function _gerarJogoEstatPWA(universe, numDez, fixos, filtros, loteria){
  var pesos={};
  universe.filter(function(n){return fixos.indexOf(n)===-1;}).forEach(function(n){
    var f=filtros.freq[n]||0;
    var at=filtros.atraso[n]!=null?filtros.atraso[n]:filtros.maxAtraso;
    var mf=filtros.mediaFreq||1, ma=filtros.mediaAtraso||1;
    var freqScore=f/mf, atrasoScore=at/ma;
    var score=0.55*freqScore+0.45*atrasoScore;
    if(filtros.ultimasDezenas.has(n)) score*=1.15;
    if(filtros.cicloScore&&filtros.cicloScore[n]!==undefined) score*=(filtros.cicloScore[n]===0?1.5:0.75);
    pesos[n]=Math.max(score,0.05);
  });
  function sortearPonderado(pool,qtd){
    var sel=[], loc=pool.slice();
    for(var i=0;i<qtd&&loc.length>0;i++){
      var tot=loc.reduce(function(a,x){return a+(pesos[x]||0.05);},0);
      var r=Math.random()*tot, idx=0;
      for(;idx<loc.length-1;idx++){ r-=pesos[loc[idx]]||0.05; if(r<=0) break; }
      sel.push(loc[idx]); loc.splice(idx,1);
    }
    return sel;
  }
  if(filtros.janelaMovel){
    universe.filter(function(n){return fixos.indexOf(n)===-1;}).forEach(function(n){
      if(filtros.janelaMovel[5]&&filtros.janelaMovel[5][n]>0) pesos[n]=(pesos[n]||0.05)*1.3;
      if(filtros.janelaMovel[10]&&filtros.janelaMovel[10][n]>0) pesos[n]=(pesos[n]||0.05)*1.1;
    });
  }
  if(filtros.tendencia){
    universe.filter(function(n){return fixos.indexOf(n)===-1;}).forEach(function(n){
      if(filtros.tendencia[n]==='hot') pesos[n]=(pesos[n]||0.05)*1.25;
      else if(filtros.tendencia[n]==='cold') pesos[n]=(pesos[n]||0.05)*0.75;
    });
  }
  if(filtros.cicloAtual&&filtros.cicloAtual.ausentes){
    filtros.cicloAtual.ausentes.forEach(function(n){ if(pesos[n]!==undefined) pesos[n]*=1.4; });
  }
  var pool=universe.filter(function(n){return fixos.indexOf(n)===-1;});
  var extras=sortearPonderado(pool, numDez-fixos.length);
  if(extras.length<numDez-fixos.length){
    var faltam=numDez-fixos.length-extras.length;
    var jaUsados={}; fixos.concat(extras).forEach(function(n){jaUsados[n]=true;});
    var restantes=pool.filter(function(n){return !jaUsados[n];}).sort(function(){return Math.random()-0.5;}).slice(0,faltam);
    extras=extras.concat(restantes);
  }
  var jogo=fixos.concat(extras).sort(function(a,b){return a-b;});
  var cfg=LOTERIA_CFG_PWA[loteria];
  var pares=jogo.filter(function(x){return x%2===0;}).length;
  var v3=filtros.paresValidos.length===0||filtros.paresValidos.indexOf(pares)!==-1;
  var soma=jogo.reduce(function(a,b){return a+b;},0);
  var v4=soma>=filtros.somaLow&&soma<=filtros.somaHigh;
  var v5=true;
  if(numDez>=4 && !cfg.superSete && cfg.universe>10 && loteria!=='lotofacil' && loteria!=='diasorte'){
    var us=cfg.universe, st=cfg.start;
    var q1=st+Math.floor(us/4)-1, q2=st+Math.floor(us/2)-1, q3=st+Math.floor(us*3/4)-1;
    var qs=[0,0,0,0];
    jogo.forEach(function(n){ if(n<=q1) qs[0]++; else if(n<=q2) qs[1]++; else if(n<=q3) qs[2]++; else qs[3]++; });
    v5=qs.every(function(q){return q>0;});
  }
  var nPrimos=jogo.filter(function(x){return PRIMOS_PWA.has(x);}).length;
  var v6=filtros.primosValidos.length===0||filtros.primosValidos.indexOf(nPrimos)!==-1;
  var nFib=jogo.filter(function(x){return FIBONACCI_PWA.has(x);}).length;
  var v7=filtros.fibValidos.length===0||filtros.fibValidos.indexOf(nFib)!==-1;
  var nMoldura=jogo.filter(function(x){return filtros.moldura.has(x);}).length;
  var v8=filtros.molduraValidos.length===0||filtros.moldura.size===0||filtros.molduraValidos.indexOf(nMoldura)!==-1;
  var nRep=jogo.filter(function(x){return filtros.ultimasDezenas.has(x);}).length;
  var v9=filtros.repValidos.length===0||filtros.repValidos.indexOf(nRep)!==-1;
  var consec=(function(dz){ var s=dz.slice().sort(function(a,b){return a-b;}); var mx=1,cur=1; for(var i=1;i<s.length;i++){ if(s[i]===s[i-1]+1) cur++; else cur=1; if(cur>mx) mx=cur; } return mx; })(jogo);
  var v10=filtros.consecValidos.length===0||filtros.consecValidos.indexOf(consec)!==-1;
  var v16=true;
  if(filtros.dispLimites){
    var s2=jogo.slice().sort(function(a,b){return a-b;});
    var m=s2.reduce(function(a,b){return a+b;},0)/s2.length;
    var std=Math.sqrt(s2.map(function(v){return Math.pow(v-m,2);}).reduce(function(a,b){return a+b;},0)/s2.length);
    var amp=s2[s2.length-1]-s2[0];
    v16=std>=filtros.dispLimites.stdLow&&std<=filtros.dispLimites.stdHigh&&amp>=filtros.dispLimites.ampLow&&amp<=filtros.dispLimites.ampHigh;
  }
  var v17=true;
  if(filtros.rep3Validos&&filtros.rep3Validos.length&&filtros.ant3Dezenas&&filtros.ant3Dezenas.size){
    var r3=jogo.filter(function(x){return filtros.ant3Dezenas.has(x);}).length;
    v17=filtros.rep3Validos.indexOf(r3)!==-1;
  }
  var valido=v3&&v4&&v5&&v6&&v7&&v8&&v9&&v10&&v16&&v17;
  return {jogo:jogo, valido:valido};
}
function _combPWA(n,k){
  if(k>n) return 0;
  if(k===0||k===n) return 1;
  var r=1; for(var i=0;i<k;i++){ r=r*(n-i)/(i+1); if(r>1e8) return 1e8; }
  return Math.round(r);
}
function _scoreComboPWA(arr, filtros){
  return arr.reduce(function(s,n){ return s+((filtros.scoreGlobalPorNum&&filtros.scoreGlobalPorNum[n])||0); },0)/arr.length;
}
function _validarJogoIAPWA(jogo, filtros, loteria){
  if(!filtros) return true;
  var cfg=LOTERIA_CFG_PWA[loteria];
  var pares=jogo.filter(function(n){return n%2===0;}).length;
  if(filtros.paresValidos&&filtros.paresValidos.length && filtros.paresValidos.indexOf(pares)===-1) return false;
  var soma=jogo.reduce(function(a,b){return a+b;},0);
  if(filtros.somaLow && soma<filtros.somaLow) return false;
  if(filtros.somaHigh && soma>filtros.somaHigh) return false;
  if(!cfg.superSete && filtros.padFaixas && filtros.quadrantesValidos && filtros.quadrantesValidos.length){
    var padrao=_padraoChavePWA(jogo, filtros.padFaixas, filtros.padModo);
    if(filtros.quadrantesValidos.indexOf(padrao)===-1) return false;
  }
  if(filtros.primosValidos&&filtros.primosValidos.length){ var nP=jogo.filter(function(x){return PRIMOS_PWA.has(x);}).length; if(filtros.primosValidos.indexOf(nP)===-1) return false; }
  if(filtros.fibValidos&&filtros.fibValidos.length){ var nF=jogo.filter(function(x){return FIBONACCI_PWA.has(x);}).length; if(filtros.fibValidos.indexOf(nF)===-1) return false; }
  if(filtros.molduraValidos&&filtros.molduraValidos.length&&filtros.moldura&&filtros.moldura.size){ var nM=jogo.filter(function(x){return filtros.moldura.has(x);}).length; if(filtros.molduraValidos.indexOf(nM)===-1) return false; }
  if(filtros.repValidos&&filtros.repValidos.length && filtros.ultimasDezenas&&filtros.ultimasDezenas.size){
    var nRep=jogo.filter(function(x){return filtros.ultimasDezenas.has(x);}).length;
    if(filtros.repValidos.indexOf(nRep)===-1) return false;
  }
  var maxConsec=0, consec=1;
  var sortedJ=jogo.slice().sort(function(a,b){return a-b;});
  for(var i=1;i<sortedJ.length;i++){ if(sortedJ[i]===sortedJ[i-1]+1) consec++; else consec=1; if(consec>maxConsec) maxConsec=consec; }
  if(maxConsec>5) return false;
  // V11/V12 — código morto (ver comentário acima do bloco).
  if((filtros.linhasValidas&&filtros.linhasValidas.length)||(filtros.colsValidas&&filtros.colsValidas.length)){
    var us=cfg.universe||60, st=cfg.start||1;
    var q=[0,0,0,0];
    jogo.forEach(function(n){ var qi=Math.floor((n-st)/(us/4)); q[Math.min(qi,3)]++; });
    if(q.some(function(c){return c===0;})) return false;
  }
  if(filtros.mult3Validos&&filtros.mult3Validos.length){ var nM3=jogo.filter(function(x){return x%3===0;}).length; if(filtros.mult3Validos.indexOf(nM3)===-1) return false; }
  if(filtros.dispLimites){
    var s=jogo.slice().sort(function(a,b){return a-b;});
    var m=s.reduce(function(a,b){return a+b;},0)/s.length;
    var std=Math.sqrt(s.map(function(v){return Math.pow(v-m,2);}).reduce(function(a,b){return a+b;},0)/s.length);
    var amp=s[s.length-1]-s[0];
    if(std<filtros.dispLimites.stdLow||std>filtros.dispLimites.stdHigh) return false;
    if(amp<filtros.dispLimites.ampLow||amp>filtros.dispLimites.ampHigh) return false;
  }
  if(filtros.rep3Validos&&filtros.rep3Validos.length&&filtros.ant3Dezenas&&filtros.ant3Dezenas.size){
    var r3=jogo.filter(function(x){return filtros.ant3Dezenas.has(x);}).length;
    if(filtros.rep3Validos.indexOf(r3)===-1) return false;
  }
  return true;
}
function _calcScoreJogoPWA(jogo, filtros, loteria){
  if(!jogo||!jogo.length||!filtros) return 50;
  var cfg=LOTERIA_CFG_PWA[loteria];
  var N=jogo.length;
  var sorted=jogo.slice().sort(function(a,b){return a-b;});
  var score=0;
  var fMedia=filtros.mediaFreq||1;
  var fScore=jogo.reduce(function(s,nn){ return s+(filtros.freq[nn]||0)/fMedia; },0)/N;
  score+=Math.min(fScore/2,1)*20;
  var atScore=jogo.reduce(function(s,nn){ var at=filtros.atraso[nn]||0; return s+(at>=3&&at<=15?1:(at<3?0.55:Math.max(0,1-(at-15)/25))); },0)/N;
  score+=atScore*20;
  var soma=jogo.reduce(function(a,b){return a+b;},0);
  score+=(filtros.somaLow&&soma>=filtros.somaLow&&soma<=filtros.somaHigh?1:0.25)*10;
  var pares=jogo.filter(function(nn){return nn%2===0;}).length;
  score+=(filtros.paresValidos&&filtros.paresValidos.indexOf(pares)!==-1?1:0.25)*10;
  var nRep=filtros.ultimasDezenas?jogo.filter(function(nn){return filtros.ultimasDezenas.has(nn);}).length:0;
  score+=(filtros.repValidos&&filtros.repValidos.indexOf(nRep)!==-1?1:0.25)*10;
  if(N>1){
    var gaps=[]; for(var i=1;i<sorted.length;i++) gaps.push(sorted[i]-sorted[i-1]);
    var gm=gaps.reduce(function(a,b){return a+b;},0)/gaps.length;
    var gl=filtros.gapLimites;
    score+=(gl?(gm>=gl.low&&gm<=gl.high?1:Math.max(0.1,1-Math.abs(gm-(filtros.gapMedMedia||gm))/10)):0.7)*10;
  } else score+=7;
  var nMold=filtros.moldura?jogo.filter(function(nn){return filtros.moldura.has(nn);}).length:0;
  score+=(filtros.molduraValidos&&filtros.molduraValidos.indexOf(nMold)!==-1?1:0.25)*4;
  var nP=jogo.filter(function(nn){return PRIMOS_PWA.has(nn);}).length;
  score+=(filtros.primosValidos&&filtros.primosValidos.indexOf(nP)!==-1?1:0.25)*4;
  var nF=jogo.filter(function(nn){return FIBONACCI_PWA.has(nn);}).length;
  score+=(filtros.fibValidos&&filtros.fibValidos.indexOf(nF)!==-1?1:0.25)*4;
  if(cfg&&cfg.universe&&N>=4&&!cfg.superSete){
    var us=cfg.universe, st=cfg.start||1;
    var qs=[0,0,0,0];
    jogo.forEach(function(nn){ var qi=Math.min(Math.floor((nn-st)/(us/4)),3); qs[qi]++; });
    var qOcup=qs.filter(function(q){return q>0;}).length;
    score+=(qs.every(function(q){return q>0;})?1:(qOcup>=3?0.6:0.2))*4;
  } else score+=2.8;
  if(filtros.topCooc&&N>1){
    var pontosCor=0, totalPares=0;
    for(var ii=0;ii<N;ii++){
      for(var jj=ii+1;jj<N;jj++){
        totalPares++;
        var a=jogo[ii], b=jogo[jj];
        var topA=filtros.topCooc[a];
        if(topA&&topA.some(function(t){return t.n===b;})) pontosCor++;
      }
    }
    score+=(totalPares>0?pontosCor/totalPares:0.3)*4;
  } else score+=2;
  return Math.round(Math.min(Math.max(score,0),100));
}
function _cryptoRandomIntPWA(max){
  if(max<=0) return 0;
  if(!_cryptoSuportadoPWA()) return Math.floor(Math.random()*max);
  var arr=new Uint32Array(1);
  var limit=Math.floor(0xFFFFFFFF/max)*max;
  var v;
  do{ crypto.getRandomValues(arr); v=arr[0]; }while(v>=limit);
  return v%max;
}
async function _concursoVigenteUmaVezPWA(loteria){
  try{
    var rr = await sb.from('resultados').select('dados').eq('loteria', loteria).maybeSingle();
    if(rr&&rr.error) throw rr.error;
    var data = rr&&rr.data;
    var d = _aliasResultadoPWA(data && data.dados);
    if(d && LOTERIA_CFG_PWA[loteria] && LOTERIA_CFG_PWA[loteria].americano) return _concursoVigenteUSPWA(loteria,d);
    if(!d || !d.numero){ _concursoVigenteErroPWA='sem resultado de '+loteria+' no banco'; return {concursoNum:null, concursoData:null}; }
    var concursoNum, concursoData;
    var dataUltimo = d.dataApuracao, concursoUltimo = parseInt(d.numero,10)||0;
    if(dataUltimo && DIAS_SORTEIO_NUM_PWA[loteria]){
      var dataAndando=dataUltimo, concursoAndando=concursoUltimo, guard=0;
      // 2026-10-06: 1º passo pela data que a FONTE informa para o próximo sorteio (cobre feriado/eleição que tira ou antecipa um sorteio do
      // calendário semanal; sem isso o app inventava um sorteio no domingo 04/10 e, depois das 10h, pulava para o concurso seguinte).
      var _fonteNum=parseInt(d.numeroConcursoProximo,10)||0, _fonteData=d.dataProximoConcurso;
      if(_fonteData && _fonteNum===concursoUltimo+1 && _sorteioJaFechadoPWA(dataUltimo,loteria) && _parseDataBR(_fonteData) && _parseDataBR(dataUltimo) && _parseDataBR(_fonteData)>_parseDataBR(dataUltimo)){
        dataAndando=_fonteData; concursoAndando=_fonteNum; guard=1;
      }
      while(guard<60 && _sorteioJaFechadoPWA(dataAndando,loteria)){
        var prox=_proximaDataSorteioPWA(dataAndando,loteria);
        if(!prox) break;
        dataAndando=prox; concursoAndando++; guard++;
      }
      if(concursoAndando>concursoUltimo) return {concursoNum:String(concursoAndando), concursoData:dataAndando};
    }
    var jaTemResultado = !!(d.listaDezenas && d.listaDezenas.length);
    var horaFechamento=_horaFechamentoApostasPWA(loteria);
    var passouFechamento = horaFechamento!=null && new Date().getHours()>=horaFechamento;
    if(passouFechamento||jaTemResultado){
      concursoNum = d.numeroConcursoProximo ? String(d.numeroConcursoProximo) : String(concursoUltimo+1);
      concursoData = d.dataProximoConcurso || '—';
    } else {
      var hoje=new Date().toLocaleDateString('pt-BR');
      if(dataUltimo===hoje){ concursoNum=String(concursoUltimo); concursoData=dataUltimo; }
      else { concursoNum = d.numeroConcursoProximo ? String(d.numeroConcursoProximo) : String(concursoUltimo+1); concursoData = d.dataProximoConcurso || '—'; }
    }
    return {concursoNum, concursoData};
  }catch(e){ _concursoVigenteErroPWA=(e&&e.message)||String(e); console.warn('[_concursoVigentePWA]', _concursoVigenteErroPWA); return {concursoNum:null, concursoData:null}; }
}
function nomeTimeCoracao(idx){ return (idx!=null && LA_TIMEMANIA_TIMES[idx]) || ('Time #'+idx); }
function _historicoRowParaStatsPWA(concursoNum, dadosRaw){
  if(!dadosRaw) return null;
  var r=_normalizarResultadoBr(dadosRaw);
  var dz=(r.dezenas||[]).map(Number);
  if(!dz.length) return null;
  return {
    concurso: concursoNum, dezenas: dz,
    dezenas2: r.dezenas2 ? r.dezenas2.map(Number) : null,
    trevos: r.trevos ? r.trevos.map(Number) : null,
    bolaExtra: dadosRaw.bolaExtra!=null ? Number(dadosRaw.bolaExtra) : null
  };
}
function _getMolduraPWA(loteria){
  if(loteria==='megasena') return new Set([1,2,3,4,5,6,7,8,9,10,11,20,21,30,31,40,41,50,51,52,53,54,55,56,57,58,59,60]);
  if(loteria==='lotofacil') return new Set([1,2,3,4,5,6,10,11,15,16,20,21,25]);
  if(loteria==='quina') return new Set([1,2,3,4,5,6,7,8,9,10,11,20,21,30,31,40,41,50,51,52,53,54,55,56,57,58,59,60,61,62,63,64,65,66,67,68,69,70,71,80]);
  return new Set();
}
function _topEntriesPWA(distObj, topN){
  var keys=Object.keys(distObj);
  var arr=keys.map(function(k){ return [k, distObj[k]]; });
  arr.sort(function(a,b){ return b[1]-a[1]; });
  return arr.slice(0, topN).map(function(e){ return e[0]; });
}
function _getPadraoFaixasPWA(loteria){
  var cfg=LOTERIA_CFG_PWA[loteria];
  if(!cfg||cfg.superSete) return null;
  if(loteria==='megasena'||loteria==='timemania'||loteria==='lotomania'){
    var q=cfg.universe/4, st=cfg.start;
    var arr=[]; for(var i=0;i<4;i++) arr.push({min:st+i*q, max:st+(i+1)*q-1});
    return arr;
  }
  if(loteria==='lotofacil') return [{min:1,max:9},{min:10,max:19},{min:20,max:25}];
  if(loteria==='diasorte') return [{min:1,max:9},{min:10,max:19},{min:20,max:29},{min:30,max:31}];
  var fx=[], st2=cfg.start, end=cfg.start+cfg.universe-1;
  for(var lo=st2; lo<=end; lo+=10) fx.push({min:lo, max:Math.min(lo+9,end)});
  return fx;
}
function _getPadraoModoPWA(loteria){
  var s=_brSeedDe(loteria);
  return s?s.modo:'full';
}
function _brSeedDe(loteria){ return BR_SEED_PWA[_BRSEED_KEY_PWA[loteria]||loteria]||null; }
function _topPadroesPWA(historico, faixas, covTarget, maxN, modo){
  var dist={};
  historico.forEach(function(h){ var k=_padraoChavePWA(h.dezenas,faixas,modo); dist[k]=(dist[k]||0)+1; });
  var keys=Object.keys(dist);
  var sorted=keys.map(function(k){ return [k,dist[k]]; }).sort(function(a,b){ return b[1]-a[1]; });
  var total=historico.length||1;
  var out=[]; var cum=0;
  for(var i=0;i<sorted.length;i++){
    out.push(sorted[i][0]); cum+=sorted[i][1];
    if(cum/total>=(covTarget||0.6)||out.length>=(maxN||12)) break;
  }
  return out;
}
function _padraoChavePWA(jogo, faixas, modo){
  var counts=faixas.map(function(f){ return jogo.filter(function(n){ return n>=f.min&&n<=f.max; }).length; });
  if(modo==='spread'){
    var occ=counts.filter(function(c){ return c>0; }).length;
    var mx=Math.max.apply(null,counts);
    return occ+'-'+mx;
  }
  return counts.join('-');
}
function _cryptoSuportadoPWA(){ return typeof crypto!=='undefined' && typeof crypto.getRandomValues==='function'; }
function _concursoVigenteUSPWA(loteria,d){
  var vazio={concursoNum:null, concursoData:null};
  var ultimo=parseInt(d.concurso,10)||0;
  var m=String(d.data||'').match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  var dias=US_DIAS_SORTEIO_PWA[loteria];
  if(!ultimo||!m||!dias) return vazio;
  var et=_etPartesPWA(Date.now());
  var hojeET=Date.UTC(et.year,et.month-1,et.day);
  var cur=Date.UTC(+m[3],+m[2]-1,+m[1]), num=ultimo, guard=0;
  while(guard++<60){
    do{ cur+=86400000; }while(dias.indexOf(new Date(cur).getUTCDay())===-1);
    num++;
    var fechado = cur<hojeET || (cur===hojeET && et.hour>=22);
    if(!fechado) break;
  }
  var dt=new Date(cur), p2=function(n){ return String(n).padStart(2,'0'); };
  return {concursoNum:String(num), concursoData:p2(dt.getUTCDate())+'/'+p2(dt.getUTCMonth()+1)+'/'+dt.getUTCFullYear()};
}
function _sorteioJaFechadoPWA(dataBR,loteriaKey){
  var m=String(dataBR||'').match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if(!m) return true;
  var dt=new Date(+m[3],+m[2]-1,+m[1]);
  var hojeZero=new Date(); hojeZero.setHours(0,0,0,0);
  if(dt<hojeZero) return true;
  if(dt>hojeZero) return false;
  return new Date().getHours()>=(dt.getDay()===0?10:20);
}
function _proximaDataSorteioPWA(dataBR,key){
  var dias=DIAS_SORTEIO_NUM_PWA[key];
  if(!dias||!dataBR) return null;
  var m=String(dataBR).match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if(!m) return null;
  var d=new Date(+m[3],+m[2]-1,+m[1]);
  for(var i=0;i<8;i++){
    d.setDate(d.getDate()+1);
    if(dias.indexOf(d.getDay())!==-1){
      var p=function(n){return String(n).padStart(2,'0');};
      return p(d.getDate())+'/'+p(d.getMonth()+1)+'/'+d.getFullYear();
    }
  }
  return null;
}
function _horaFechamentoApostasPWA(loteriaKey){
  var dias=DIAS_SORTEIO_NUM_PWA[loteriaKey];
  if(!dias) return null;
  var dow=new Date().getDay();
  if(dias.indexOf(dow)===-1) return null;
  return dow===0 ? 10 : 20;
}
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
function _etPartesPWA(ms){
  try{
    var fmt=new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',hour12:false});
    var p={}; fmt.formatToParts(new Date(ms)).forEach(function(x){ p[x.type]=x.value; });
    return {year:parseInt(p.year,10),month:parseInt(p.month,10),day:parseInt(p.day,10),hour:parseInt(p.hour,10)===24?0:parseInt(p.hour,10)};
  }catch(e){ var d=new Date(ms); return {year:d.getFullYear(),month:d.getMonth()+1,day:d.getDate(),hour:d.getHours()}; }
}
function _normEspacoTimeMes(s){
  return s ? s.replace(/\s+\//g,'/').replace(/\s+/g,' ').trim() : null;
}
  var todas = { _custoApostaPWA, _calcCustoJogoPWA, _bMoneyLot, _validarDezenasPWA, _teimosinhaOpcoes, _concursoJaRealizadoPWA, _concursoVigenteCachePWA, _ijAvisoAcimaInfo, _ijAvisoAcimaTexto, _palpitesAtivos, bolinhaLoteria, bolinha, _ssColsBolinhasHtml, _mesTimeChipHtml, _gjObterSorteadosCacheadoPWA, _gjCalcFiltrosEstatCacheadoPWA, _gjGerarEstatPWA, _calcularScoreRankingPWA, _topCombosPWA, _gjHistoricoDoCachePWA, _gerarComIAPWA, _gjGerarUrna, _gjSortearExtras, _gjSortearTrevos, _shuffleCryptoPWA, _seedFromStringPWA, _mulberry32PWA, _shuffleSeededPWA, _shuffleArr, loterianome, _bMoney, _ehMoedaUSDPWA, _cambioUsdBrlPWA, _custoEmReaisPWA, _comboSimples, _aliasResultadoPWA, _parseDataBR, _concursoVigentePWA, _mesTimeCorRotulo, esc, _historicoBuscarLotePWA, _gjObterSorteadosSetPWA, _calcFiltrosEstatCorePWA, _gerarJogoSimplesPWA, _gerarJogoEstatPWA, _combPWA, _scoreComboPWA, _validarJogoIAPWA, _calcScoreJogoPWA, _cryptoRandomIntPWA, _concursoVigenteUmaVezPWA, nomeTimeCoracao, _historicoRowParaStatsPWA, _getMolduraPWA, _topEntriesPWA, _getPadraoFaixasPWA, _getPadraoModoPWA, _brSeedDe, _topPadroesPWA, _padraoChavePWA, _cryptoSuportadoPWA, _concursoVigenteUSPWA, _sorteioJaFechadoPWA, _proximaDataSorteioPWA, _horaFechamentoApostasPWA, _normalizarResultadoBr, _etPartesPWA, _normEspacoTimeMes };

  return Object.assign({ LOTERIA_CFG_PWA, LOTERIA_COR, TREVO_COR, BOLA_EXTRA_COR, MESES_PWA, LA_TIMEMANIA_TIMES, LOTERIA_TEIMOSINHA_IMP }, todas);
}
