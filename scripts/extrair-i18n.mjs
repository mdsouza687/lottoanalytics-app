// Extrai TODOS os textos do app do celular (só leitura) para src/i18n/<idioma>.json.
// O dicionário LA_I18N é montado em vários pontos do index.html (literal + Object.assign + atribuições
// + AN_I18N das análises), então os blocos <script> são executados num contexto isolado, com um
// navegador de mentira que aceita qualquer chamada. Erros de um bloco não interrompem os outros.
// Uso: node scripts/extrair-i18n.mjs [caminho do index.html do celular]
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const origem = process.argv[2] || 'C:/Users/mario/Documents/lottoanalytics-participante/index.html';
const html = fs.readFileSync(origem, 'utf8');
const blocos = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)].map(m => m[1]);

// Objeto "aceita tudo": qualquer propriedade existe, qualquer chamada devolve outro igual.
const fantasma = () => new Proxy(function () {}, {
  get: (_a, k) => (k === Symbol.toPrimitive ? () => '' : fantasma()),
  apply: () => fantasma(), construct: () => fantasma(), set: () => true, has: () => true
});
const armazenamento = { getItem: () => null, setItem() {}, removeItem() {}, clear() {}, key: () => null, length: 0 };
const ctx = {
  console: { log() {}, warn() {}, error() {}, info() {} }, screen: { width: 1280, height: 800 },
  document: fantasma(), navigator: { language: 'pt-BR', userAgent: 'node', onLine: true, serviceWorker: fantasma() },
  location: { search: '', hash: '', href: 'http://localhost/', origin: 'http://localhost', pathname: '/', hostname: 'localhost' },
  localStorage: armazenamento, sessionStorage: armazenamento,
  setTimeout: () => 0, clearTimeout() {}, setInterval: () => 0, clearInterval() {}, requestAnimationFrame: () => 0,
  matchMedia: () => ({ matches: false, addEventListener() {}, addListener() {} }),
  addEventListener() {}, removeEventListener() {}, fetch: () => new Promise(() => {}),
  supabase: fantasma(), URLSearchParams, Intl, Date, Math, JSON, Promise, Object, Array, String, Number, RegExp, Symbol, Map, Set, Error
};
ctx.window = ctx; ctx.self = ctx; ctx.globalThis = ctx;
vm.createContext(ctx);

let ok = 0, falhas = 0;
for (const b of blocos) {
  try { vm.runInContext(b, ctx, { timeout: 5000, filename: "bloco" + (ok + falhas) + ".js" }); ok++; }
  catch (e) { falhas++; if (process.env.DEPURAR) console.log('ERRO bloco', String((e && e.stack) || e).split('\n').slice(0, 3).join(' | ')); }
}
const dic = vm.runInContext('typeof LA_I18N!=="undefined"?LA_I18N:null', ctx);
const an = vm.runInContext('typeof AN_I18N!=="undefined"?AN_I18N:null', ctx);
if (!dic) throw new Error('LA_I18N não foi montado');
const destino = path.resolve('src/i18n');
fs.mkdirSync(destino, { recursive: true });
console.log('blocos de script:', ok, 'ok,', falhas, 'com erro (normal: dependem do navegador)');
for (const idioma of ['pt-BR', 'en-US', 'es-ES', 'it-IT']) {
  const textos = Object.assign({}, an && an[idioma], dic[idioma]);
  for (const k of Object.keys(textos)) if (typeof textos[k] !== 'string') delete textos[k];
  fs.writeFileSync(path.join(destino, idioma + '.json'), JSON.stringify(textos, null, 1));
  console.log(idioma, Object.keys(textos).length, 'textos');
}

// en-GB: o app atual deriva do en-US com a função _laBritanico (grafia e termos britânicos).
const brit = vm.runInContext('typeof _laBritanico==="function"?_laBritanico:null', ctx);
if (brit) {
  const us = JSON.parse(fs.readFileSync(path.join(destino, 'en-US.json'), 'utf8'));
  const gb = {};
  for (const [k, v] of Object.entries(us)) { try { const b = brit(v, k); if (typeof b === 'string' && b !== v) gb[k] = b; } catch (e) {} }
  fs.writeFileSync(path.join(destino, 'en-GB.json'), JSON.stringify(gb, null, 1));
  console.log('en-GB', Object.keys(gb).length, 'textos diferentes do en-US');
}
