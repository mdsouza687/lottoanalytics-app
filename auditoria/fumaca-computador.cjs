// Teste de fumaça da versão montada: links diretos para telas internas (abertura a frio), Voltar/Avançar e erros no console.
const { chromium } = require('C:/Users/mario/Documents/lottoanalytics-manuais-tools/node_modules/playwright-core');
const fs = require('fs');
const bloco = fs.readFileSync('C:/Users/mario/Documents/lottoanalytics-v7/teste/manual-usuarios.local.txt', 'utf8').split('[organizador]')[1];
const email = /E-mail:\s*(\S+)/.exec(bloco)[1], senha = /Senha:\s*(\S+)/.exec(bloco)[1];
const BASE = 'http://localhost:' + (process.argv[2] || '5200') + '/'; const LARG = +(process.argv[3] || 1920), ALT = +(process.argv[4] || 1032);
const PASTA = 'C:/Users/mario/Documents/lottoanalytics-v7/teste/paginas-' + LARG + '/'; fs.mkdirSync(PASTA, { recursive: true });
const BA = 'a0000000-0000-4000-8000-000000000001';
const ROTAS = [['#/boloes', 'la-boloes'], ['#/bolao/' + BA, 'la-bolao'], ['#/bolao/' + BA + '/gerar', 'la-gerar-jogos'], ['#/bolao/' + BA + '/adicionar-jogos', 'la-adicionar-jogos'], ['#/bolao/' + BA + '/bilhete', 'la-enviar-bilhete'],
  ['#/avisos', 'la-avisos'], ['#/relatorios', 'la-relatorios'], ['#/historico', 'la-historico'], ['#/analises', 'la-analises'], ['#/analises/freq', 'la-analises'], ['#/perfil', 'la-perfil'], ['#/perfil/dados', 'la-dados-pessoais'],
  ['#/agenda', 'la-agenda'], ['#/lotericas', 'la-lotericas'], ['#/premiados', 'la-premiados'], ['#/resultado/megasena', 'la-resultado'], ['#/resultado/megasena/3096/locais', 'la-locais-premiados'],
  ['#/organizador', 'la-organizador'], ['#/organizador/boloes', 'la-organizador-boloes'], ['#/organizador/bolao/' + BA, 'la-painel-bolao'], ['#/organizador/bolao/' + BA + '/participantes', 'la-participantes-bolao'],
  ['#/organizador/bolao/' + BA + '/premio-saldo', 'la-premio-saldo'], ['#/organizador/bolao/' + BA + '/transferir', 'la-transferir-saldo'], ['#/organizador/criar-bolao', 'la-criar-bolao'], ['#/organizador/participantes', 'la-cadastro-geral'],
  ['#/organizador/listas', 'la-minhas-listas'], ['#/organizador/jogos-salvos', 'la-jogos-salvos'], ['#/organizador/mensagens', 'la-mensagens-organizador'], ['#/organizador/palpites', 'la-palpites-recebidos'], ['#/ferramentas', 'la-ferramentas'], ['#/qualidade', 'la-qualidade'], ['#/conferir', 'la-conferir'], ['#/admin', 'la-admin']];
(async () => {
  const b = await chromium.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe' });
  const ctx = await b.newContext({ viewport: { width: LARG, height: ALT } }); await ctx.addInitScript(() => { try { localStorage.setItem('la7_tema', 'light'); } catch (e) {} });
  const p = await ctx.newPage(); const erros = [];
  p.on('pageerror', e => erros.push('JS: ' + e.message)); p.on('console', m => { if (m.type() === 'error' && !/favicon|ERR_|401|403|Failed to load resource/.test(m.text())) erros.push('console: ' + m.text().slice(0, 160)); });
  await p.goto(BASE); await p.waitForSelector('.land-entrar'); await p.click('.land-entrar'); await p.waitForSelector('la-entrar input[type=email]');
  await p.fill('la-entrar input[type=email]', email); await p.fill('la-entrar input[type=password]', senha); await p.keyboard.press('Enter'); await p.waitForSelector('la-inicio');
  let ok = 0; const falhas = [], estouros = []; let n = 0;
  for (const [rota, tag] of ROTAS) {
    // abertura A FRIO no endereço da tela (como um link direto / recarregar a página)
    await p.goto(BASE + rota); 
    const r = await p.waitForFunction(t => { const e = document.querySelector(t); return e && customElements.get(t) && !e.hasAttribute('data-carregando') && e.textContent.trim().length > 20; }, tag, { timeout: 20000 }).then(() => true, () => false);
    if (r) ok++; else falhas.push(rota + ' (' + tag + ')');
    await new Promise(x => setTimeout(x, 1200));
    const e = await p.evaluate(() => { const iw = document.documentElement.clientWidth; const fora = []; document.querySelectorAll('.app *, la-app-shell *').forEach(el => { const rc = el.getBoundingClientRect(); const z = parseFloat(document.documentElement.style.zoom) || 1; if (rc.width > 0 && (rc.right > iw + 4 || rc.left < -4) && !/^(SCRIPT|STYLE)$/.test(el.tagName) && getComputedStyle(el).position !== 'fixed') { const pai = el.closest('[style*="overflow"],table,pre'); if (!pai) fora.push(el.localName + '.' + String(el.className).slice(0, 30)); } }); return { rolH: document.documentElement.scrollWidth - document.documentElement.clientWidth, fora: [...new Set(fora)].slice(0, 4), zoom: document.documentElement.style.zoom || '1' }; });
    if (e.rolH > 2 || e.fora.length) estouros.push(rota + ' → rolagemH ' + e.rolH + ' ' + e.fora.join(','));
    n++; await p.screenshot({ path: PASTA + String(n).padStart(2, '0') + '-' + rota.replace(/[^a-z0-9]+/gi, '_').slice(0, 40) + '.png' });
  }
  // Voltar / Avançar
  await p.goto(BASE + '#/boloes'); await p.waitForSelector('la-boloes'); await p.goto(BASE + '#/avisos'); await p.waitForSelector('la-avisos');
  await p.goBack(); const voltou = await p.waitForSelector('la-boloes', { timeout: 10000 }).then(() => true, () => false);
  await p.goForward(); const avancou = await p.waitForSelector('la-avisos', { timeout: 10000 }).then(() => true, () => false);
  console.log(`telas por link direto: ${ok}/${ROTAS.length}${falhas.length ? ' | falharam: ' + falhas.join(', ') : ''}`);
  console.log(`estouros laterais: ${estouros.length}${estouros.length ? '\n  ' + estouros.join('\n  ') : ''}`);
  console.log(`Voltar: ${voltou} | Avançar: ${avancou}`);
  console.log(`erros: ${erros.length}${erros.length ? '\n  ' + [...new Set(erros)].slice(0, 10).join('\n  ') : ''}`);
  await b.close();
})().catch(e => { console.log('FALHA', e.message); process.exit(1); });
