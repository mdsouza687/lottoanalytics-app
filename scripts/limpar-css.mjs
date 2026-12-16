// Remove de um arquivo CSS as regras cujas classes/ids não aparecem em nenhum arquivo do código (telas, componentes, legado, index.html).
// Uso: node scripts/limpar-css.mjs src/styles/telas.css [--aplicar]   (sem --aplicar só mostra o relatório)
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { join, extname } from 'node:path';
import postcss from 'postcss';

const alvo = process.argv[2], aplicar = process.argv.includes('--aplicar');
const raiz = process.cwd();
function arquivos(d, out = []) { for (const n of readdirSync(d)) { const p = join(d, n); const st = statSync(p); if (st.isDirectory()) { if (n !== 'node_modules' && n !== 'dist') arquivos(p, out); } else if (['.js', '.html', '.mjs'].includes(extname(p))) out.push(p); } return out; }
const fonte = [...arquivos(join(raiz, 'src')), join(raiz, 'index.html'), join(raiz, 'electron', 'main.cjs')].map(f => { try { return readFileSync(f, 'utf8'); } catch (e) { return ''; } }).join('\n');
const usa = (nome) => {
  if (fonte.includes(nome)) return true;
  // nomes montados em tempo de execução: prefixo seguido de ${ ou ' +
  const i = nome.lastIndexOf('-');
  if (i > 0) { const pre = nome.slice(0, i + 1); if (fonte.includes(pre + '${') || fonte.includes(pre + "' +") || fonte.includes(pre + '" +')) return true; }
  return false;
};
const seletorMorto = sel => {
  for (const m of sel.matchAll(/\.(-?[_a-zA-Z][\w-]*)/g)) if (!usa(m[1])) return true;
  for (const m of sel.matchAll(/#([_a-zA-Z][\w-]*)/g)) if (!usa(m[1])) return true;
  for (const m of sel.matchAll(/(?:^|[\s>+~,(])((?:la|m3e)-[\w-]+)/g)) if (!usa(m[1])) return true;
  return false;
};
const css = readFileSync(alvo, 'utf8');
const raizCss = postcss.parse(css);
let removidas = 0, parciais = 0, bytes = 0; const amostra = [];
raizCss.walkRules(rule => {
  if (rule.parent && rule.parent.type === 'atrule' && /keyframes$/i.test(rule.parent.name)) return;
  const sels = rule.selectors; const vivos = sels.filter(s => !seletorMorto(s));
  if (vivos.length === sels.length) return;
  if (amostra.length < 400) amostra.push((vivos.length ? '[parcial] ' : '') + sels.filter(s => seletorMorto(s)).join(', ').slice(0, 110));
  if (!vivos.length) { bytes += rule.toString().length; removidas++; if (aplicar) rule.remove(); }
  else { parciais++; if (aplicar) rule.selectors = vivos; }
});
if (aplicar) { raizCss.walkAtRules(a => { if (a.nodes && !a.nodes.length) a.remove(); }); writeFileSync(alvo, raizCss.toString()); }
console.log(`${alvo}: regras removidas ${removidas}, com seletores parciais ${parciais}, ~${(bytes / 1024).toFixed(1)} KB`);
if (!aplicar) console.log(amostra.join('\n'));
