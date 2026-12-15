const { chromium } = require('C:/Users/mario/Documents/lottoanalytics-manuais-tools/node_modules/playwright-core');
const fs = require('fs');
const bloco = fs.readFileSync('C:/Users/mario/Documents/lottoanalytics-v7/teste/manual-usuarios.local.txt', 'utf8').split('[organizador]')[1];
const email = /E-mail:\s*(\S+)/.exec(bloco)[1], senha = /Senha:\s*(\S+)/.exec(bloco)[1];
const espera = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe' });
  const ctx = await b.newContext({ viewport: { width: 412, height: 891 }, isMobile: true, hasTouch: true });
  const p = await ctx.newPage(); let log = [];
  p.on('request', r => log.push(r.method() + ' ' + r.url().replace(/^https:\/\/[^/]+/, '').replace(/\?(.{0,90}).*$/, '?$1')));
  await p.goto(process.argv[2] || 'http://localhost:5201/'); await p.waitForSelector('la-entrar input[type=email]');
  log = []; await p.fill('la-entrar input[type=email]', email); await p.fill('la-entrar input[type=password]', senha); await p.keyboard.press('Enter');
  await p.waitForSelector('la-inicio'); await espera(3000);
  console.log('== LOGIN →', log.length); log.filter(x => !/OPTIONS/.test(x)).forEach(x => console.log('  ', x));
  for (const ico of ['description', 'groups']) { log = []; await p.click(`m3e-nav-bar m3e-nav-item:has(m3e-icon[name=${ico}])`); await espera(3500); console.log('== MENU', ico, log.length); log.filter(x => !/OPTIONS/.test(x)).forEach(x => console.log('  ', x)); }
  await b.close();
})();
