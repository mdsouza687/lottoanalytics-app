// Gera a fonte de ícones reduzida (só os ícones usados), para o app ficar leve e funcionar offline.
// 1) varre src/ atrás de nomes de ícone: name="x", name=${... 'x' : 'y'}, icone: 'x'
// 2) junta com scripts/icones-extra.txt (um por linha), para nomes montados em tempo de execução
// 3) baixa do Google Fonts a fonte Material Symbols Outlined só com esses ícones (parâmetro icon_names)
// 4) grava src/assets/fonts/material-symbols-subset.woff2 e src/styles/icones.css
// Uso: node scripts/icones.mjs   (rodar de novo sempre que um ícone novo entrar no app)
import fs from 'node:fs';
import path from 'node:path';

const raiz = path.resolve('.');
const nomes = new Set();
function varrer(dir) {
  for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, f.name);
    if (f.isDirectory()) varrer(p);
    else if (/\.(js|html)$/.test(f.name)) {
      const s = fs.readFileSync(p, 'utf8');
      for (const m of s.matchAll(/\bname="([a-z0-9_]+)"/g)) nomes.add(m[1]);
      for (const m of s.matchAll(/\bname=\$\{([^}]*)\}/g)) for (const q of m[1].matchAll(/'([a-z0-9_]+)'/g)) nomes.add(q[1]);
      for (const m of s.matchAll(/\bicone:\s*'([a-z0-9_]+)'/g)) nomes.add(m[1]);
      for (const m of s.matchAll(/_itemMenu\('([a-z0-9_]+)'/g)) nomes.add(m[1]);
      for (const m of s.matchAll(/material-symbols-outlined"[^>]*>([a-z0-9_]+)</g)) nomes.add(m[1]);
    }
  }
}
varrer(path.join(raiz, 'src'));
const extra = path.join(raiz, 'scripts', 'icones-extra.txt');
if (fs.existsSync(extra)) fs.readFileSync(extra, 'utf8').split(/\r?\n/).map(s => s.trim()).filter(s => /^[a-z0-9_]+$/.test(s)).forEach(n => nomes.add(n));
nomes.delete('node_modules');
const lista = [...nomes].sort();
console.log(lista.length, 'ícones:', lista.join(' '));

const url = 'https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200&icon_names=' + lista.join(',') + '&display=block';
// User-Agent de navegador moderno: o Google só entrega woff2 nesse caso.
const ua = { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36' };
const css = await (await fetch(url, { headers: ua })).text();
const src = /src:\s*url\(([^)]+)\)/.exec(css);
if (!src) throw new Error('Resposta inesperada do Google Fonts:\n' + css.slice(0, 300));
const woff2 = Buffer.from(await (await fetch(src[1], { headers: ua })).arrayBuffer());
fs.mkdirSync(path.join(raiz, 'src/assets/fonts'), { recursive: true });
fs.writeFileSync(path.join(raiz, 'src/assets/fonts/material-symbols-subset.woff2'), woff2);
fs.writeFileSync(path.join(raiz, 'src/styles/icones.css'), `/* Gerado por scripts/icones.mjs — não editar à mão. ${lista.length} ícones. */
@font-face {
  font-family: 'Material Symbols Outlined';
  font-style: normal;
  font-weight: 100 700;
  font-display: block;
  src: url('../assets/fonts/material-symbols-subset.woff2') format('woff2');
}
.material-symbols-outlined {
  font-family: 'Material Symbols Outlined'; font-weight: normal; font-style: normal; font-size: 24px; line-height: 1;
  letter-spacing: normal; text-transform: none; display: inline-block; white-space: nowrap; word-wrap: normal; direction: ltr;
  -webkit-font-feature-settings: 'liga'; -webkit-font-smoothing: antialiased;
}
`);
console.log('fonte:', (woff2.length / 1024).toFixed(1), 'KB (antes: 3935 KB)');
