# LottoAnalytics v7 — acompanhamento da migração

Reescrita com o padrão aprovado (M3E, cores do ícone, Manrope, claro/escuro), mantendo **todas** as funções do app ativo (6.2.1).
Referência de funções: `C:\Users\mario\Documents\lottoanalytics-manuais-tools\redesign\inventario-funcionalidades.md`.
Regra: cada tela reproduz todos os elementos e botões da tela equivalente do app ativo, só com visual novo.

Desenvolvimento: `npm run dev` (porta 5200) usa o Supabase de **desenvolvimento**. Usuário de teste em `teste/usuario-teste.local.txt` (fora do git).

## Etapa 1 — Base
- [x] Projeto Vite + Lit + M3E, fontes embutidas, ícones reduzidos (`node scripts/icones.mjs` a cada ícone novo)
- [x] Temas claro/escuro (cores do ícone), 5 idiomas (textos extraídos do app ativo: `node scripts/extrair-i18n.mjs`)
- [x] Moldura: menu igual ao ativo (Bolões, Avisos, Relatórios, Histórico, Análises, Organizador, Manual), trilha "Início ›"
- [x] Entrada (entrar, criar conta com CPF, esqueci a senha, troca por link, convite, prêmios recebidos, versão)
- [x] Página Inicial (convites, menu do avatar, Jogos Premiados com brilho, Agenda, Lotéricas, aviso)
- [x] Inatividade 30 min (só celular), PWA instalável com aviso de versão nova
- [x] Casca Electron (mesmo appId e releases do Desktop) — testada em 09/12: abre maximizada, carrega o app, 4 pontes ativas, versão 7.0.0-dev. Falta gerar o instalador (npm run instalador)
- [ ] Biometria, notificações push (trocar o service worker para injectManifest), (botão "Como fazer" FEITO 09/12)

## Etapa 2 — Participante
- [x] Meus Bolões
- [x] Detalhe do bolão: assinatura dos termos, cotas, PIX, comprovante (leitura automática), abas Informações/Financeiro/Jogos, mensagens, prêmios da semana, gastos diários, em débito/a devolver (organizador)
- [x] Avisos, Relatórios (com confirmação de recebimento), Histórico, Jogos Premiados
- [x] Dados Pessoais (foto, CPF, PIX, endereço com CEP)
- [x] Perfil (Dados Pessoais, status PRO, comprovantes de todos os bolões com envio, tema, idioma, instalar, sair) — biometria e notificações dependem da base
- [x] Enviar palpite e Inserir jogos (mesma tela, telas/adicionar-jogos.js, rotas #/bolao/<id>/palpite e /adicionar-jogos). Regras do ativo em src/legado/jogos.js (scripts/extrair-legado.mjs jogos) via lib/jogos.js. Testado o modo palpite (Playwright+Edge); modo Inserir jogos (vincular) ainda sem teste com usuário organizador
- [x] Documentos: Termos e Condições, Termo de Constituição, Dossiê do Prêmio — geradores copiados do app ativo por scripts/extrair-legado.mjs documentos (texto jurídico idêntico; rodar de novo quando o texto mudar no ativo)
- [x] Botão de vídeo explicativo ao lado de cada documento (5 documentos × 5 idiomas, LA_VIDEOS_DOC do ativo) — lib/videos.js; janela com vídeo, Abrir no YouTube, Fechar
- [x] Botão "Como fazer" (vídeo de visão geral, LA_VIDEO_GERAL) à direita da trilha nas telas de LA_CF_TELAS; liga/desliga no Perfil (la_cf_off). Telas do organizador: acrescentar a rota em TELAS_COMO_FAZER (lib/videos.js)
- [x] Agenda de sorteios (validada com os resultados copiados da produção em 09/12)
- [x] Lotéricas próximas (mapa simples, como no ativo sem chave do Google)

## Etapa 3 — Organizador
- [ ] Painel do Organizador, criar/editar bolão, participantes e listas, cadastro geral, avulsos, convites
- [ ] Adicionar jogos (gerar, digitar, foto/PDF do bilhete com leitura), Jogos Salvos, bilhetes
- [ ] Palpites recebidos, ativar/encerrar, avisar, mensagens
- [ ] Prêmio → Saldo (faixas), depósito avulso, transferir saldo, reservas, relatório do bolão

## Etapa 4 — Resultados e análises
- [ ] Resultados, prêmios estimados, locais premiados, americanas
- [ ] As 9 análises + Padrões/Estatísticas/Backtest
- [ ] Motor de geração completo (hoje só no Desktop)

## Etapa 5 — Admin, conferência, impressão, backup
## Etapa 6 — Troca (teste em paralelo → 7.0.0 nos dois), manuais e vídeos

## Ambiente de teste (09/12)
- Banco de teste atualizado: 12 migrations aplicadas (até 20261208191403, igual à produção) por uma pasta isolada ligada só a ele; as 4 de tarefas automáticas (jobs 11 e 13 da produção) não se aplicam ao teste.
- Resultados das 11 loterias e prêmios americanos copiados da produção (rateio por faixa e locais premiados ainda não).
- Electron 31.7.7 extraído do cache local (a extração automática do npm falha sem avisar neste PC).
- Nada foi commitado.
