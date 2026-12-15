const { chromium } = require('C:/Users/mario/Documents/lottoanalytics-manuais-tools/node_modules/playwright-core');
const fs = require('fs'); const bloco = fs.readFileSync('C:/Users/mario/Documents/lottoanalytics-v7/teste/manual-usuarios.local.txt', 'utf8').split('[organizador]')[1];
const BA = 'a0000000-0000-4000-8000-000000000001';
(async () => { const b = await chromium.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe' });
  const p = await b.newPage({ viewport: { width: 412, height: 891 }, isMobile: true, hasTouch: true });
  const checar = async nome => { const r = await p.evaluate(() => {
      const vis = e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
      const nomeAcc = e => (e.getAttribute('aria-label') || e.getAttribute('title') || e.textContent || '').replace(/\s+/g, ' ').trim();
      const botoesSemNome = [...document.querySelectorAll('m3e-icon-button, m3e-button, button, [role=button]')].filter(vis).filter(e => !nomeAcc(e) || /^(arrow_back|close|delete|edit|more_vert|search|add)$/.test(nomeAcc(e)));
      const imgsSemAlt = [...document.querySelectorAll('img')].filter(vis).filter(i => !i.hasAttribute('alt'));
      const camposSemRotulo = [...document.querySelectorAll('input:not([type=hidden]), select, textarea')].filter(vis).filter(i => !(i.labels && i.labels.length) && !i.getAttribute('aria-label') && !(i.closest('m3e-form-field') && i.closest('m3e-form-field').querySelector('label')) && !i.placeholder);
      const alvosPequenos = [...document.querySelectorAll('m3e-icon-button, m3e-button, button, a, m3e-filter-chip, m3e-nav-item')].filter(vis).filter(e => { const r = e.getBoundingClientRect(); return r.height < 32 || r.width < 32; });
      return { botoesSemNome: botoesSemNome.map(e => e.localName + ':' + nomeAcc(e)).slice(0, 6), imgsSemAlt: imgsSemAlt.length, camposSemRotulo: camposSemRotulo.map(e => e.localName + (e.id ? '#' + e.id : '')).slice(0, 6), alvosPequenos: alvosPequenos.length, lang: document.documentElement.lang, titulo: document.title };
    }); console.log(nome, JSON.stringify(r)); };
  await p.goto('http://localhost:5201/'); await p.waitForSelector('la-entrar input[type=email]'); await checar('entrar');
  await p.fill('la-entrar input[type=email]', /E-mail:\s*(\S+)/.exec(bloco)[1]); await p.fill('la-entrar input[type=password]', /Senha:\s*(\S+)/.exec(bloco)[1]); await p.keyboard.press('Enter'); await p.waitForSelector('la-inicio'); await p.waitForTimeout(3000);
  for (const [n, r] of [['inicio', '#/'], ['boloes', '#/boloes'], ['bolao', '#/bolao/' + BA], ['gerar', '#/bolao/' + BA + '/gerar'], ['painel-org', '#/organizador/bolao/' + BA], ['perfil', '#/perfil']]) { await p.goto('http://localhost:5201/' + r); await p.waitForTimeout(4500); await checar(n); }
  // teclado: foco visível no primeiro elemento focável
  await p.goto('http://localhost:5201/#/boloes'); await p.waitForTimeout(3000); await p.keyboard.press('Tab'); await p.keyboard.press('Tab');
  console.log('foco:', await p.evaluate(() => { const a = document.activeElement; const s = a && getComputedStyle(a); return a ? a.localName + ' outline=' + s.outlineStyle + '/' + s.outlineWidth + ' shadow=' + (s.boxShadow !== 'none') : 'nada'; }));
  await b.close(); })();
