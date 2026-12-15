// Mede a v7 servida como produção (vite preview, banco de TESTE): abertura a frio e cada toque no menu.
// Uso: node auditoria/medir.cjs <rotulo> [porta]   → auditoria/medicao-<rotulo>.json
const { chromium } = require('C:/Users/mario/Documents/lottoanalytics-manuais-tools/node_modules/playwright-core');
const fs = require('fs');
const cred = fs.readFileSync('C:/Users/mario/Documents/lottoanalytics-v7/teste/manual-usuarios.local.txt', 'utf8');
const bloco = cred.split('[organizador]')[1]; const email = /E-mail:\s*(\S+)/.exec(bloco)[1], senha = /Senha:\s*(\S+)/.exec(bloco)[1];
const [, , rotulo = 'antes', porta = '4173'] = process.argv; const BASE = `http://localhost:${porta}/`;
const espera = ms => new Promise(r => setTimeout(r, ms));
async function medir(tipo) {
  const b = await chromium.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe' });
  const ctx = await b.newContext(tipo === 'celular' ? { viewport: { width: 412, height: 891 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { viewport: { width: 1366, height: 860 } });
  await ctx.addInitScript(() => { try { localStorage.setItem('la7_tema', 'light'); } catch (e) {} });
  const p = await ctx.newPage(); const cdp = await ctx.newCDPSession(p);
  await cdp.send('Network.enable'); await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  if (tipo === 'celular') await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 1.6e6 / 8 * 4, uploadThroughput: 750e3 / 8 * 4 }); // 4G "rápido" simulado
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: tipo === 'celular' ? 4 : 1 });
  let reqs = []; const bytes = {};
  cdp.on('Network.requestWillBeSent', e => reqs.push({ id: e.requestId, url: e.request.url, metodo: e.request.method }));
  cdp.on('Network.loadingFinished', e => { bytes[e.requestId] = e.encodedDataLength; });
  const resumo = () => { const r = reqs.map(x => ({ ...x, kb: (bytes[x.id] || 0) / 1024 })); const api = r.filter(x => /supabase\.co/.test(x.url) && x.metodo !== 'OPTIONS');
    const repet = {}; api.forEach(x => { const k = x.metodo + ' ' + x.url.replace(/\?.*$/, '').replace(/^https:\/\/[^/]+/, ''); repet[k] = (repet[k] || 0) + 1; });
    return { pedidos: r.length, kb: Math.round(r.reduce((a, x) => a + x.kb, 0)), js_kb: Math.round(r.filter(x => /\.js(\?|$)/.test(x.url)).reduce((a, x) => a + x.kb, 0)), api: api.length, repetidos: Object.entries(repet).filter(([, n]) => n > 1).map(([k, n]) => n + '× ' + k) }; };
  // 1) abertura a frio (tela de entrar)
  const t0 = Date.now(); await p.goto(BASE, { waitUntil: 'load' }); const tLoad = Date.now() - t0;
  await p.waitForSelector('la-entrar input[type=email]', { timeout: 60000 }); const tEntrar = Date.now() - t0;
  const abertura = { ...resumo(), ms_load: tLoad, ms_tela_entrar: tEntrar };
  // 2) entrar até a Página Inicial pronta
  reqs = []; const t1 = Date.now();
  await p.fill('la-entrar input[type=email]', email); await p.fill('la-entrar input[type=password]', senha); await p.keyboard.press('Enter');
  await p.waitForSelector('la-inicio', { timeout: 60000 }); await espera(2500);
  const login = { ...resumo(), ms_inicio: Date.now() - t1 };
  // 3) cada item do menu
  const menu = {};
  for (const [nome, ico] of [['boloes', 'groups'], ['avisos', 'notifications'], ['relatorios', 'description'], ['historico', 'history'], ['analises', 'insights'], ['organizador', 'campaign'], ['boloes-de-novo', 'groups']]) {
    reqs = []; const t = Date.now();
    await p.click(`${tipo === 'celular' ? 'm3e-nav-bar' : 'm3e-nav-rail'} m3e-nav-item:has(m3e-icon[name=${ico}])`);
    await espera(4000);
    menu[nome] = { ...resumo(), ms: Date.now() - t - 4000 < 0 ? null : Date.now() - t, telas_no_dom: await p.evaluate(() => [...document.querySelectorAll('*')].filter(e => /^LA-/.test(e.tagName) && !['LA-APP'].includes(e.tagName)).map(e => e.tagName.toLowerCase()).filter((v, i, a) => a.indexOf(v) === i)) };
  }
  // 4) memória e elementos definidos
  const extra = await p.evaluate(() => ({ elementos_la_definidos: [...Array.from({ length: 1 })].length && Object.keys(window).length, heap_mb: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null }));
  await b.close();
  return { abertura, login, menu, heap_mb: extra.heap_mb };
}
(async () => {
  const out = { rotulo, quando: new Date().toISOString(), celular: await medir('celular'), computador: await medir('computador') };
  fs.writeFileSync(__dirname + '/medicao-' + rotulo + '.json', JSON.stringify(out, null, 1));
  for (const tipo of ['celular', 'computador']) { const m = out[tipo]; console.log(`${tipo}: abertura ${m.abertura.ms_tela_entrar} ms, ${m.abertura.pedidos} pedidos, ${m.abertura.kb} KB (JS ${m.abertura.js_kb} KB) | login→início ${m.login.ms_inicio} ms, ${m.login.api} chamadas à API, repetidas: ${m.login.repetidos.length} | heap ${m.heap_mb} MB`);
    for (const [k, v] of Object.entries(m.menu)) console.log(`   ${k}: ${v.pedidos} pedidos, ${v.kb} KB, ${v.api} API${v.repetidos.length ? ' | repetidas: ' + v.repetidos.join('; ') : ''}`); }
})().catch(e => { console.log('FALHA', e.message); process.exit(1); });
