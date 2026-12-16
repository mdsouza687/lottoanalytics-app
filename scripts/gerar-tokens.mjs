// Gera src/styles/tokens.css a partir de design/tokens-figma.json (exportado do Figma).
// Uso: node scripts/gerar-tokens.mjs
// Regra do projeto: o Figma é a fonte de verdade. Para mudar uma cor, mude no Figma, exporte de novo
// para design/tokens-figma.json e rode este script. Não edite src/styles/tokens.css à mão.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const T = JSON.parse(readFileSync(join(raiz, 'design', 'tokens-figma.json'), 'utf8'));
const nome = n => n.replace(/\//g, '-');

// ---- cores por tema (índice 0 = claro, 1 = escuro) ----
function coresDoTema(i) {
  const l = [];
  for (const [k, v] of Object.entries(T.Cores)) l.push(`  --la-${nome(k)}: ${v[i]};`);
  for (const [lot, v] of Object.entries(T.Loterias)) for (const [k, c] of Object.entries(v)) l.push(`  --la-lot-${lot}-${k}: ${c[i]};`);
  return l.join('\n');
}

// ---- papéis do Material 3 (usados por todas as telas e pelos componentes M3E) apontando para os tokens do Figma ----
// O <m3e-theme> define as variáveis nele mesmo; por isso o mapeamento vai nos filhos dele (igual ao base.css antigo).
const PAPEIS = {
  'primary': 'marca-dourado', 'on-primary': 'marca-sobre-dourado',
  'primary-container': 'marca-dourado-fundo', 'on-primary-container': 'marca-dourado',
  'secondary': 'texto-secundario', 'on-secondary': 'fundo-superficie',
  'secondary-container': 'fundo-superficie-2', 'on-secondary-container': 'texto-principal',
  'surface': 'fundo-pagina', 'surface-dim': 'fundo-pagina', 'surface-bright': 'fundo-superficie',
  'surface-container-lowest': 'fundo-superficie', 'surface-container-low': 'fundo-superficie',
  'surface-container': 'fundo-superficie', 'surface-container-high': 'fundo-superficie-2',
  'surface-container-highest': 'fundo-superficie-2',
  'on-surface': 'texto-principal', 'on-surface-variant': 'texto-secundario',
  'outline': 'borda-forte', 'outline-variant': 'borda-padrao',
  'error': 'estado-erro', 'error-container': 'estado-erro-fundo', 'on-error-container': 'estado-erro',
  'inverse-surface': 'texto-principal', 'inverse-on-surface': 'fundo-pagina', 'inverse-primary': 'marca-dourado-vivo'
};
const papeis = Object.entries(PAPEIS).map(([p, t]) => `  --md-sys-color-${p}: var(--la-${t});`).join('\n');

// ---- tipografia ----
const px = n => `${n}px`;
const em = n => `${Math.round(n * 10) / 1000}em`; // tracking do Figma em % do tamanho → em
const classesTexto = Object.entries(T.textos).map(([k, s]) =>
  `.la-t-${k} { font-family: var(--la-fonte); font-weight: ${s.peso}; font-size: ${px(s.tam)}; line-height: ${px(s.linha)};${s.tracking ? ` letter-spacing: ${em(s.tracking)};` : ''} }`).join('\n');
const varsTexto = Object.entries(T.textos).map(([k, s]) => `  --la-t-${k}: ${s.peso} ${px(s.tam)}/${px(s.linha)} var(--la-fonte);`).join('\n');

const sombra = s => `${s.x}px ${s.y}px ${s.raio}px #${s.cor.slice(1, 7)}${s.cor.slice(7)}`;
const esp = Object.entries(T.espaco).map(([k, v]) => `  --la-espaco-${k}: ${px(v)};`).join('\n');
const rai = Object.entries(T.raio).map(([k, v]) => `  --la-raio-${k}: ${px(v)};`).join('\n');

const css = `/* GERADO por scripts/gerar-tokens.mjs a partir de design/tokens-figma.json (Figma). NÃO EDITAR À MÃO. */
:root, :root[data-s='light'] {
${coresDoTema(0)}
${esp}
${rai}
  --la-fonte: 'Plus Jakarta Sans Variable', 'Plus Jakarta Sans', 'Manrope Variable', 'Segoe UI', system-ui, sans-serif;
${varsTexto}
  --la-sombra-cartao: ${sombra(T.sombras.cartao)};
  --la-sombra-elevado: ${sombra(T.sombras.elevado)};
  /* nomes antigos que as telas ainda usam, apontando para os tokens do Figma */
  --font: var(--la-fonte);
  --ok: var(--la-estado-sucesso); --ok-bg: var(--la-estado-sucesso-fundo);
  --warn: var(--la-estado-alerta); --warn-bg: var(--la-estado-alerta-fundo);
  --erro: var(--la-estado-erro); --erro-bg: var(--la-estado-erro-fundo);
  --raio-g: var(--la-raio-grande); --raio-m: var(--la-raio-medio); --raio-p: var(--la-raio-pequeno);
  color-scheme: light;
}
:root[data-s='dark'] {
${coresDoTema(1)}
  color-scheme: dark;
}
/* papéis do Material 3 → tokens do Figma (nos filhos do <m3e-theme>, que define as variáveis nele mesmo) */
m3e-theme > * {
${papeis}
}
m3e-theme { background: var(--la-fundo-pagina); color: var(--la-texto-principal); }

/* estilos de texto do Figma (Texto/…) */
${classesTexto}
`;
writeFileSync(join(raiz, 'src', 'styles', 'tokens.css'), css);
console.log('tokens.css gerado:', css.split('\n').length, 'linhas');
