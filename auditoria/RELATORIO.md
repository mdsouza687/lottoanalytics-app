# Auditoria do LottoAnalytics v7 — 15/12/2026

Branch local: `auditoria-v7` (nada publicado, produção intocada). Medições na versão **montada** (`vite build --mode development`, banco de TESTE) servida por `vite preview` em localhost:5201, usuário organizador fictício. Celular = 412×891, CPU 4× mais lenta e rede 4G simulada; computador = 1366×860 sem limitação. Cache do navegador desligado nas medições (pior caso: primeira visita).

## Tecnologia
Vite 8 + Lit 3 (componentes sem shadow DOM) + Material 3 Expressive (@m3e/web) + Supabase; PWA (vite-plugin-pwa/Workbox) e casca Electron para o Windows. Rotas por hash (`#/…`), 38 telas em `src/telas`, regras antigas reaproveitadas em `src/legado` (código do app anterior embutido como texto).

## Diagnóstico priorizado

| # | Prioridade | Onde | Evidência | Impacto | Situação |
|---|---|---|---|---|---|
| 1 | Alta | `src/app-shell.js` (linhas 10–48) | As 38 telas eram importadas no início: pacote inicial de **1.996 KB** (494 KB compactado) | Abertura e memória maiores, sobretudo em celular simples; é o "tudo carrega de uma vez" | **Corrigido** |
| 2 | Alta | `componentes/premios-estimados.js` + `_buscarPremiosTodos` (legado) | Ao tocar em **Bolões**: 25 chamadas à API, sendo **11× `resultados`** e **11× `us_jackpots`** iguais (o cache só valia depois da 1ª resposta e os 11 cartões pediam juntos) | Tela de Bolões lenta e tráfego 5× maior | **Corrigido** |
| 3 | Média | `lib/conta.js` (`carregarConta`) | No login, `perfis`, "sou organizador?", notificações e foto eram buscados **2×** (casca + Página Inicial ao mesmo tempo) | Login mais lento | **Corrigido** |
| 4 | Média | `vite.config.js` (`sourcemap: true`) | 6 arquivos `.map` (~5 MB) publicados no site de produção | Expõe o código-fonte inteiro com comentários; upload maior a cada publicação | **Corrigido** (mapas só no build de teste) |
| 5 | Média | `@m3e/web` em `main.js` | Ainda é a maior parte do pacote inicial (~1,8 MB de código-fonte da biblioteca) | Abertura no celular simples | Recomendado (ver abaixo) |
| 6 | Baixa | `src/i18n/v7.js` | Os 5 idiomas (111 KB de fonte) entram no pacote inicial | Pacote maior que o necessário | Recomendado |
| 7 | Baixa | `telas/avisos.js` | `rpc_participante_minhas_notificacoes` 2× ao abrir Avisos (a lista e o ponto vermelho do menu) | 1 chamada extra | Recomendado |
| 8 | Baixa | várias | `auth/v1/user` chamado até 5× no login (`getUser` vai ao servidor; `getSession` lê do aparelho) | Pequeno atraso no login | Recomendado |
| 9 | Baixa | `index.html`/casca | Título da aba sempre "LottoAnalytics" em todas as telas | Histórico do navegador e leitores de tela menos claros | Recomendado |
| 10 | Baixa | `publicar-site/sw.js.map`, `workbox-*.js.map` | Mapas antigos do service worker continuam na pasta do site | Exposição de código (pequena) | Apagar na próxima publicação |
| 11 | Manutenção | `package.json` | Não há linter nem testes automatizados no projeto | Regressões só aparecem em produção | Recomendado (scripts desta auditoria podem virar `npm run testar`) |
| 12 | Manutenção | `src/legado/*.js` (387 KB) | Regras do app antigo embutidas como texto e executadas com `new Function` | Difícil de corrigir e de analisar; o empacotador não otimiza | Recomendado (migrar aos poucos para módulos) |

**Sem problema encontrado:**
- **Acessibilidade** (entrar, início, bolões, bolão, gerar jogos, painel do organizador, perfil): botões sem nome = 0, imagens sem `alt` = 0, campos sem rótulo = 0, alvos de toque < 32 px = 0, `lang` correto e foco visível pelo teclado (contorno de 2 px).
- **Segurança:** no pacote só existe a chave **pública** do banco (`sb_publishable_…`). O texto `sb_secret_` que aparece é só o código da biblioteca que testa o tipo de chave.
- **SEO:** é um app com login. A página pública (entrar) tem título, descrição e `viewport`; indexação, canonical e sitemap não se aplicam às telas internas.
- **Design:** o padrão visual já é único nas telas (componentes M3E, paleta marfim/marinho/dourado aprovada em 08/12, fonte Manrope). Não fiz redesenho: o 2º padrão (Azul Expressivo) já está decidido e agendado à parte.

## Mudanças feitas (branch `auditoria-v7`)
1. **Telas sob demanda** — `src/lib/telas-sob-demanda.js` (novo), `src/app-shell.js`, `src/styles/telas.css`: cada tela é baixada quando a etiqueta dela aparece (link direto, menu ou dentro de outra tela). Entrar, Página Inicial, Desbloqueio e "Em breve" seguem no pacote inicial. Depois do login, as telas mais usadas são pré-carregadas no tempo ocioso (5 s depois, para não disputar com a Página Inicial). Enquanto a tela chega, aparece um indicador. No modo offline nada muda: o service worker continua guardando todos os pedaços.
2. **Uma consulta só para os prêmios estimados** — `src/componentes/premios-estimados.js`.
3. **Conta carregada uma vez** — `src/lib/conta.js`: chamadas simultâneas reaproveitam a que está em andamento.
4. **Sem mapas do código em produção** — `vite.config.js` (`sourcemap: mode !== 'production'`).

Rotas, dados, textos e funções: **sem alteração**.

## Antes × depois (mesmas condições — `auditoria/medicao-antes.json` e `medicao-depois.json`)

| Indicador | Antes | Depois |
|---|---|---|
| JavaScript inicial (arquivo principal) | 1.996 KB (494 KB compactado) | **1.624 KB (401 KB compactado)** |
| JS baixado na abertura — celular | 483 KB | **393 KB** |
| Dados na abertura — celular | 957 KB | **866 KB** |
| Chamadas à API no login — celular | 21 (5 repetidas) | **16 (2 repetidas)** |
| Chamadas à API no login — computador | 24 (6 repetidas) | **19 (3 repetidas)** |
| Login → Página Inicial — celular | 3.916 ms | **3.823 ms** |
| Toque em **Bolões** — chamadas à API | **25** (11× + 11× repetidas) | **5** (nenhuma repetida) |
| Memória (heap) — celular | 12 MB | 11 MB |

Abertura até a tela de entrar no celular: 2.780 → 2.696 ms; quem domina esse tempo é a rede simulada (10 pedidos), não o JavaScript. No "depois", o toque em Bolões mostra mais *pedidos* (27) porque é quando o pré-carregamento em segundo plano das telas acontece; as *chamadas ao banco* caíram de 25 para 5.

## Testes feitos
- `npx vite build` (produção) e `--mode development` (teste): sem erros.
- `auditoria/fumaca.cjs`: **32 de 33** telas abrem por **link direto** (abertura a frio no endereço interno). A única "falha", `#/admin`, é o comportamento esperado: o usuário de teste não é administrador e o app não abre o painel. **Voltar/Avançar** funcionam e há **0 erros** de console.
- `auditoria/medir.cjs`: abertura, login e os 7 itens do menu, no celular e no computador.
- `auditoria/acess.cjs`: checagem básica de acessibilidade em 7 telas.
- Não há linter nem testes do projeto para rodar (item 11).

## Como rodar e reverter
- **Ver localmente:** `npx vite build --mode development --outDir dist-teste` e depois `npm run preview -- --outDir dist-teste` (porta 5201, banco de teste).
- **Medir de novo:** `node auditoria/medir.cjs <rotulo> 5201` e `node auditoria/fumaca.cjs 5201`.
- **Reverter tudo:** `git checkout main` (a branch `auditoria-v7` fica guardada). **Reverter só uma parte:** `git revert <commit>`; cada mudança está num commit separado.
- **Publicar** só com autorização: juntar na `main`, subir a versão e seguir o roteiro de publicação de sempre.
