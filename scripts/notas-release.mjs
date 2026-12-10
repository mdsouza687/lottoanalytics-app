// Gera as notas do release do GitHub a partir da janela "Novidades" (src/lib/novidades.js), em português.
// Uso: node scripts/notas-release.mjs 6.2.5 > notas.md
import fs from 'node:fs';
const versao = process.argv[2];
const src = fs.readFileSync(new URL('../src/lib/novidades.js', import.meta.url), 'utf8');
const ini = src.indexOf('const NOVIDADES = ');
const fim = src.indexOf('\n};', ini);
const NOVIDADES = Function('return ' + src.slice(ini + 'const NOVIDADES = '.length, fim + 3))();
const itens = (NOVIDADES[versao] || {})['pt-BR'] || [];
console.log(`Versão ${versao} do LottoAnalytics (Windows).\n`);
if (itens.length) console.log(itens.map(i => '- ' + i).join('\n'));
console.log('\nO app instalado atualiza sozinho: ao abrir, baixa a versão nova e pede para instalar.');
