// Teste de fumaça da versão montada: links diretos para telas internas (abertura a frio), Voltar/Avançar e erros no console.
const { chromium } = require('C:/Users/mario/Documents/lottoanalytics-manuais-tools/node_modules/playwright-core');
const fs = require('fs');
const bloco = fs.readFileSync('C:/Users/mario/Documents/lottoanalytics-v7/teste/manual-usuarios.local.txt', 'utf8').split('[organizador]')[1];
const email = /E-mail:\s*(\S+)/.exec(bloco)[1], senha = /Senha:\s*(\S+)/.exec(bloco)[1];
const BASE = 'http://localhost:' + (process.argv[2] || '5201') + '/';
const BA = 'a0000000-0000-4000-8000-000000000001';
const ROTAS = [['#/boloes', 'la-boloes'], ['#/bolao/' + BA, 'la-bolao'], ['#/bolao/' + BA + '/gerar', 'la-gerar-jogos'], ['#/bolao/' + BA + '/adicionar-jogos', 'la-adicionar-jogos'], ['#/bolao/' + BA + '/bilhete', 'la-enviar-bilhete'],
  ['#/avisos', 'la-avisos'], ['#/relatorios', 'la-relatorios'], ['#/historico', 'la-historico'], ['#/analises', 'la-analises'], ['#/analises/freq', 'la-analises'], ['#/perfil', 'la-perfil'], ['#/perfil/dados', 'la-dados-pessoais'],
  ['#/agenda', 'la-agenda'], ['#/lotericas', 'la-lotericas'], ['#/premiados', 'la-premiados'], ['#/resultado/megasena', 'la-resultado'], ['#/resultado/megasena/3096/locais', 'la-locais-premiados'],
  ['#/organizador', 'la-organizador'], ['#/organizador/boloes', 'la-organizador-boloes'], ['#/organizador/bolao/' + BA, 'la-painel-bolao'], ['#/organizador/bolao/' + BA + '/participantes', 'la-participantes-bolao'],
  ['#/organizador/bolao/' + BA + '/premio-saldo', 'la-premio-saldo'], ['#/organizador/bolao/' + BA + '/transferir', 'la-transferir-saldo'], ['#/organizador/criar-bolao', 'la-criar-bolao'], ['#/organizador/participantes', 'la-cadastro-geral'],
  ['#/organizador/listas', 'la-minhas-listas'], ['#/organizador/jogos-salvos', 'la-jogos-salvos'], ['#/organizador/mensagens', 'la-mensagens-organizador'], ['#/organizador/palpites', 'la-palpites-recebidos'], ['#/ferramentas', 'la-ferramentas'], ['#/qualidade', 'la-qualidade'], ['#/conferir', 'la-conferir'], ['#/admin', 'la-admin']];
(async () => {
  const b = await chromium.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe' });
  const ctx = await b.newContext({ viewport: { width: 412, height: 891 }, isMobile: true, hasTouch: true });
  const p = await ctx.newPage(); const erros = [];
  p.on('pageerror', e => erros.push('JS: ' + e.message)); p.on('console', m => { if (m.type() === 'error' && !/favicon|ERR_|401|403|Failed to load resource/.test(m.text())) erros.push('console: ' + m.text().slice(0, 160)); });
  await p.goto(BASE); await p.waitForSelector('la-entrar input[type=email]');
  await p.fill('la-entrar input[type=email]', email); await p.fill('la-entrar input[type=password]', senha); await p.keyboard.press('Enter'); await p.waitForSelector('la-inicio');
  let ok = 0; const falhas = [];
  for (const [rota, tag] of ROTAS) {
    // abertura A FRIO no endereço da tela (como um link direto / recarregar a página)
    await p.goto(BASE + rota); 
    const r = await p.waitForFunction(t => { const e = document.querySelector(t); return e && customElements.get(t) && !e.hasAttribute('data-carregando') && e.textContent.trim().length > 20; }, tag, { timeout: 20000 }).then(() => true, () => false);
    if (r) ok++; else falhas.push(rota + ' (' + tag + ')');
  }
  // Voltar / Avançar
  await p.goto(BASE + '#/boloes'); await p.waitForSelector('la-boloes'); await p.goto(BASE + '#/avisos'); await p.waitForSelector('la-avisos');
  await p.goBack(); const voltou = await p.waitForSelector('la-boloes', { timeout: 10000 }).then(() => true, () => false);
  await p.goForward(); const avancou = await p.waitForSelector('la-avisos', { timeout: 10000 }).then(() => true, () => false);
  console.log(`telas por link direto: ${ok}/${ROTAS.length}${falhas.length ? ' | falharam: ' + falhas.join(', ') : ''}`);
  console.log(`Voltar: ${voltou} | Avançar: ${avancou}`);
  console.log(`erros: ${erros.length}${erros.length ? '\n  ' + [...new Set(erros)].slice(0, 10).join('\n  ') : ''}`);
  await b.close();
})().catch(e => { console.log('FALHA', e.message); process.exit(1); });
