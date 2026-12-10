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
- [x] Enviar palpite e Inserir jogos (mesma tela, telas/adicionar-jogos.js, rotas #/bolao/<id>/palpite e /adicionar-jogos). Regras do ativo em src/legado/jogos.js (scripts/extrair-legado.mjs jogos) via lib/jogos.js. Testados os dois modos (Playwright+Edge)
- [x] Documentos: Termos e Condições, Termo de Constituição, Dossiê do Prêmio — geradores copiados do app ativo por scripts/extrair-legado.mjs documentos (texto jurídico idêntico; rodar de novo quando o texto mudar no ativo)
- [x] Botão de vídeo explicativo ao lado de cada documento (5 documentos × 5 idiomas, LA_VIDEOS_DOC do ativo) — lib/videos.js; janela com vídeo, Abrir no YouTube, Fechar
- [x] Botão "Como fazer" (vídeo de visão geral, LA_VIDEO_GERAL) à direita da trilha nas telas de LA_CF_TELAS; liga/desliga no Perfil (la_cf_off). Telas do organizador: acrescentar a rota em TELAS_COMO_FAZER (lib/videos.js)
- [x] Agenda de sorteios (validada com os resultados copiados da produção em 09/12)
- [x] Lotéricas próximas (mapa simples, como no ativo sem chave do Google)

- [x] Página Inicial larga (≥1000 px, web e Windows): painel com o conteúdo da home do Desktop (componentes/painel-inicio.js + lib/painel.js) — seletor de loteria sem carrossel, abertura, resumo + último resultado, Previsão (motores reais), Desvio de pausas (histórico real), Histórico 8 sorteios. Análise dinâmica retirada a pedido. Celular inalterado.

- [x] ENTRADA em tela larga (APROVADA 09/12): vitrine (marca, seletor de loteria, cartão com prêmio/acumulou/último resultado, 4 benefícios justificados em DUAS colunas incluindo as análises gráficas; sem botão Jogos Premiados na entrada — versão aprovada pelo usuário por imagem) + formulário à direita. Celular: login inalterado. Criar Conta agora valida o CPF pelos dígitos verificadores
- [x] Página Inicial larga: bolinhas só contorno na cor da loteria (Timemania contorno amarelo — mais escuro no tema claro — e número verde; Time do Coração/Mês no mesmo estilo); botão Análises na abertura

## Etapa 3 — Organizador
- [x] Painel do Organizador (8 atalhos + admin) e Meus Bolões do organizador (telas/organizador.js). Usuário de teste com PRO de teste no DEV até 08/01/2027
- [x] Criar bolão (telas/criar-bolao.js, rota #/organizador/criar-bolao) — testado no DEV: grava todos os campos, prazo em horário de Brasília, segue para adicionar participante. Inclui (do Desktop) o período do bolão — início automático = segunda da semana atual (domingo ≥12h → semana seguinte), editável, botão de recalcular, fim calculado (início+6 ou 4 semanas no mensal) — e o texto do aviso automático aos devedores (push_encerramento_titulo/corpo, enviado 2h/1h/30/10min antes do prazo) e o Tipo de sorteio (normal + 4 especiais, tabela em lib/especiais.js igual à do Desktop — Virada 2026 cadastrada em 09/12 (concurso 3100, sorteio 01/01/2027, R$ 1 bi, comunicado da Caixa); faltam as próximas Independência/São João/Páscoa quando a Caixa divulgar. O Desktop 6.2.1 ainda não tem a Virada 2026)
- [x] Inserir jogos (modo organizador da tela de palpite) — testado: vincula com aguarda_bilhete e cria a rodada com custo 0 (custo só com o bilhete)
- [x] Adicionar participante (telas/adicionar-participante.js): busca no cadastro geral, cadastrar novo, carregar lista, lista do bolão com Convidar — testado no DEV
- [x] CPF OBRIGATÓRIO (09/12, isenção do ITCMD): administrador (CPF ou CNPJ, validado, tipo salvo em admin_cpf_tipo, como no Desktop) e participantes (novo, do cadastro sem CPF, lista: quem não tem fica de fora com aviso); diálogo "Por que o CPF é obrigatório?" (lib/cpf.js). Dados do admin vêm do último bolão (Desktop). Timestamp = o da assinatura no Termo de Constituição (usuário 09/12) — já existe: coluna Assinatura mostra "assinado em dd/mm/aaaa hh:mm" (termos_aceitos_em) ao lado do CPF
- [x] Painel do bolão (telas/painel-bolao.js, rota #/organizador/bolao/<id>): resumo (arrecadação, custo com dólar convertido, saldo/déficit, participantes e pagos), os 15 atalhos do ativo, atualização automática (Realtime + checagem a cada 60 s). Documentos do organizador (_rbGerar*) extraídos no preset documentos. DEV: publicação supabase_realtime igualada à produção (boloes, bolao_participantes, bolao_concursos)
- [x] Editar bolão (mesmo componente do Criar, rota #/organizador/bolao/<id>/editar): todos os campos + palpites (liga/desliga, limite por seção), aviso de prêmio por cota do Desktop (push_limite_premio_cota), cota travada após ativação, período só regravado se mexido; Ativar (remove quem não pagou), Encerrar, Excluir — testado no DEV
- [x] Participantes e Financeiro (telas/participantes-bolao.js): cotas, valor, pagamento, situação, dados (CPF obrigatório validado), comprovantes (pago/excluir), comprovante em nome, remover; Importar planilha (agora lê coluna CPF e recusa sem CPF), Salvar lista, Carregar lista (sem CPF fica de fora), Minhas listas — testado no DEV
- [x] Palpites recebidos (09/12): geral + por bolão, limite por seção, por pessoa, Vincular todos, completar time/mês, Vincular/Recusar com motivo, histórico — testado no DEV
- [x] Enviar bilhete + Testar bilhete (09/12): vários arquivos/câmera, leitura OCR (ler-bilhete-ocr publicada no DEV), revisão com vários bilhetes, concurso já sorteado → vigente, custo só com bilhete, trava de saldo, repetido não cobra 2x, Salvar para conferência, fotos pendentes apagadas ao sair — testado no DEV
- [x] Avisar participantes (09/12): pendências (rodadas e bilhetes não avisados, autores de palpite), mensagem sugerida, push ao bolão e marca como avisado; Enviar pelo WhatsApp (todos / só quem não pagou, uma conversa por pessoa) — testado no DEV
- [x] Prêmio → Saldo (09/12): resumo, crédito com prévia do rateio (igual ao servidor: conferido R$ 2,50 + PIX R$ 17,50), aviso individual, depósito avulso, faixas (liga/desliga, De/Até, Manual/Automático por faixa, exemplo), reservas/PIX por participante, aplicar reservas, histórico — testado no DEV
- [x] Marca (ícone + LOTTO | ANALYTICS + versão) no topo da Página Inicial do computador, como o Desktop (09/12)
- [x] Transferir saldo (09/12): destinos não ativados, simulação no servidor (divisão, recebe/paga, fica com N cotas, bloqueios e máximo), só libera depois de simular — simulação testada no DEV (bloqueio de participante fora do destino); transferência real NÃO testada
- [x] Enviar mensagem (09/12, do painel e do menu do Organizador): bolão, pendentes de pagamento (texto de cobrança com prazo), participante ou todos; push e WhatsApp — testado no DEV
- PAINEL DO BOLÃO COMPLETO (todos os 15 atalhos)
- [x] Menu do Organizador completo (09/12): Cadastro geral (CPF obrigatório e validado, endereço por CEP, PIX, editar, convidar), Minhas listas (nova/editar/excluir, busca, marcar todos, cotas por pessoa), Mensagens (conversas com não lidas, chat do lado do organizador), Jogos salvos (renomear, excluir, vincular movendo os jogos com aguarda_bilhete e custo 0) — testados no DEV
- [ ] Painel do Organizador, criar/editar bolão, participantes e listas, cadastro geral, avulsos, convites
- [ ] Adicionar jogos (gerar, digitar, foto/PDF do bilhete com leitura), Jogos Salvos, bilhetes
- [ ] Ativar/encerrar, avisar, mensagens
- [ ] Prêmio → Saldo (faixas), depósito avulso, transferir saldo, reservas, relatório do bolão

## Etapa 4 — Resultados e análises
- [x] Resultados (09/12, #/resultado/<loteria>[/<concurso>]): último concurso, setas anterior/seguinte, Dupla Sena com 2 sorteios, trevos, bola extra/multiplicador (EUA), mês/time, acumulou; blocos Próximo concurso (prêmio estimado em destaque, data, acumulados), Premiação (tabela Faixa | Ganhadores | Prêmio, por sorteio na Dupla Sena, ganhadores por UF/online), Este concurso (local, arrecadação). Entradas: Prêmios estimados embaixo de Meus Bolões (como no celular) e cartão de resultado da Página Inicial do computador
- [x] Locais premiados (#/resultado/<loteria>/<concurso>/locais): banco ou direto da Caixa, busca, Todos/Físico/Digital, Filtros avançados, agrupado por faixa e estado — testado (Mega 3096: 1.250 locais; SP 411; Digital 298; Digital+Bolão 28)
- [x] Resultado — Valores e Ganhadores no PADRÃO ÚNICO aprovado em 09/12 (exemplo teste/exemplo-valores-ganhadores.png): Valores = 3 linhas fixas (Prêmio estimado em destaque · Valor acumulado ou Cash value · Arrecadação, "—" se não houver) com o próximo concurso no título; Ganhadores = resumo (total de ganhadores e total pago) + tabela fixa Faixa | Ganhadores | Prêmio (mesmas colunas e letra; 0 + "Acumulou"; Dupla Sena com faixa 1º/2º sorteio na mesma tabela). Nada saiu da tela (acumulados final 0/5 e especial, dias de sorteio, ganhadores por UF, realizado em, Ver locais). Conferido nas 11 loterias
- DEV: resultados das 11 loterias completados com os dados da produção (o teste tinha só dezenas; Mega Millions não tem faixas nem na produção)
- [x] Botão Atualizar (09/12) na grade de prêmios, ao lado da Mega-Sena: portal da Caixa (administrador) + atualizar-resultados forcar:true, Relatório de Atualização (atualizadas/com erro/tempo + linha por loteria) e aviso "A Caixa ainda não liberou"/"Hoje não há sorteios" — testado
- [x] Cartões de concurso especial (estrela) a partir de lib/especiais.js (data + prêmio): Mega da Virada 2026 aparece com R$ 1 bilhão até 3 dias depois de 01/01/2027; depois do sorteio abre o resultado do concurso exato
- [x] Portal da Caixa no aparelho do ADMINISTRADOR (provisório): ao abrir, ao voltar ao app e a cada 90 s, como no celular (lib/resultados.js)
- [ ] CONFERIR NO CELULAR DE VERDADE (decisão 09/12: depois de entrar em produção): relógio/notch em cima e barrinha de gestos embaixo não sobrepõem o app (margens env(safe-area-*) já colocadas no body, na barra e nas laterais)
- [x] Análises do celular (09/12, #/analises): o módulo inteiro do app ativo copiado pelo extrator (preset analises, bloco LA_ANALISES) — painel + as 8 ferramentas (Frequências, Freq. Bolas, Ondas, Resultados, Pausas, Desvios, Matriz, Previsão) com os mesmos cálculos e gráficos SVG; cores do módulo ligadas ao tema M3E; folha de detalhes levada para dentro do tema; Previsão → Enviar como palpite abre a tela de palpite da v7 já marcada — testadas as 8 na Mega-Sena
- [x] Análises: o Desktop tem as MESMAS 8 telas; o que só ele tem são as ferramentas sobre os jogos gerados (abaixo)
- [x] Conferir (09/12, #/conferir/<loteria>, botão na prévia do Gerar Jogos): conferirTodos do Desktop — gerados na sessão + salvos/inseridos da loteria contra o último resultado; total ganho, premiados, conferidos, resultado oficial, premiados primeiro, demais recolhidos — testado (20 jogos, 4 premiados, R$ 3.218,92)
- [x] Estatísticas, Mais Sorteados e Padrões do Desktop (09/12, #/ferramentas/<aba>/<loteria>, botões na prévia do Gerar Jogos): calcEstatisticas, período 12–96/histórica, Padrões com as faixas do motor (quadrantes/faixas/Super Sete por coluna) — testado em Mega, Lotofácil e Super Sete
- [x] Painel de Qualidade + Comparar Motores + Validar Histórico (10/12, #/qualidade/<loteria>, botão na prévia): score mín/médio/máx e faixas, qui-quadrado do histórico, M1×M2 (até 30 jogos, não mexe no lote), backtest só com histórico anterior × hipergeométrica — testado na Mega (20 concursos, 600 jogos)
- [x] Modo Especial (10/12): período "Mega da Virada / Lotofácil da Independência / Quina de São João / Dupla Sena de Páscoa" nas Estatísticas, Mais Sorteados e Padrões; Padrões mostra o bloco do especial embaixo; períodos comuns sem os especiais (como o garantirHistorico do Desktop) — testado com os 13 concursos da Virada copiados para o DEV
- [x] Seleção de jogos (10/12, janela Gerar com IA do Desktop): caixa por aposta (principal e espelho separados), Selecionar todos com contagem; vincular, salvar, imprimir e custo usam só as marcadas. O Motor de IA, o espelho com grupos A/B e a teimosinha já estavam no Gerar Jogos — testado (10 apostas, desmarcar 2 → R$ 48,00)
- [x] Imprimir jogos (lista) e Imprimir conferência (10/12, lib/folha-jogos.js): mesma folha do Desktop (cabeçalho, legenda de fixos/excluídos, espelho, resultado oficial, resumo, acertos e prêmio; todos ou só premiados), no visualizador dos documentos (PDF no Windows) — testado
- [x] TODAS as ferramentas do Gerar Jogos do Desktop estão na v7
- [x] Gerar Jogos (09/12, #/gerar e #/bolao/<id>/gerar; botão da Página Inicial): 7 modos do celular, base, dezenas com preço, teimosinha, aviso acima da mínima, fixos/excluídos tocando no volante (Desktop), troca de repetidos, prévia paginada com score, custo, Vincular (aguarda bilhete), Salvar para conferência, Imprimir volantes — testado no DEV (7 modos respeitam fixos/excluídos)
- [x] Gerar Jogos (09/12): Fixos com IA / Excluir com IA (copiados do Desktop, faixas por loteria) e Aposta Espelho (grupos A/B do ESPELHO_CFG do Desktop; vincula com o jogo espelho ligado, salva/imprime como jogos a mais, custo conta o espelho) — testados
- [x] Impressão: a teimosinha do tipo impressão agora chega ao volante (o código do ativo lia #gj-teim da tela do celular; campo temporário + definirTeimosinhaTipo) — conferido na Mega-Sena (marca a mais com impressão, nenhuma com online)
- [ ] Gerar Jogos — ainda do Desktop: modo Especial (concursos especiais), modal Gerar com IA (grupos A/B por score, escolher jogos), imprimir a lista, Conferir
- ACHADO 09/12: rpc_vincular_jogos_bolao reaproveita o jogo que já estava em "salvos" sem atualizar extras → perdia aguarda_bilhete (custo nunca entraria). v7 corrige no cliente (garantirAguardaBilhete). CORRIGIDO NO SERVIDOR em 09/12 (migração 20261209222749 no DEV e na produção): vale também para os apps 6.2.1
- Fonte de ícones regenerada (107 ícones); campos com lista mantêm o rótulo sempre em cima (main.js)

- [x] IMPRESSÃO (09/12): volantes oficiais com as mesmas imagens e coordenadas do Desktop (as marcações saem nas mesmas posições nas 11 loterias, comparado rodando os dois códigos); lib/impressao.js + src/legado/impressao.js (preset impressao). No Windows TODA impressão (documentos, Relatório, Dossiê, volantes) sai como PDF aberto no visualizador, como o Desktop (gancho instalarImpressaoWindows corrige <base> e endereços das imagens; PDF com nome em uso ganha a hora no nome). Testado no app do Windows: PDF 438 KB com o volante, janela principal segue respondendo. FALTA: os botões de imprimir nas telas que ainda não existem (Gerar Jogos, Conferir, lista de jogos)
- Extrator: código copiado roda em modo solto (como no ativo); entende const/let, vários nomes por linha e funções passadas como argumento

## Etapa 5 — Admin, conferência, impressão, backup
- [x] Painel de Administração / do Gestor (10/12, #/admin): junção do celular + Desktop — Saúde do Sistema (admin e gestor), limite de geração (teto do admin / limite do gestor), solicitações de nova senha (link por WhatsApp, excluir, limpar vencidas), criar usuário de teste, usuários (admin: todos com acesso/nível/remover; gestor: Meus participantes com trimestral/semestral/anual, como no Desktop) — testado no DEV (criar, conceder semestral, nível gestor, remover). DEV: publicadas as 3 funções admin-* (verify_jwt como na produção), criado o gatilho on_auth_user_created que faltava (igual à produção) e o usuário de teste virou administrador.
- [x] Cópia de segurança (10/12, Perfil → Exportar backup / Restaurar backup; lib/backup.js): mesmo arquivo do Desktop (_versao 3: bolões, participantes, concursos, jogos + preferências, sem a sessão de login); restaurar volta as preferências; no app do Windows, cópia diária automática e lembrete de 3 dias (como o Desktop) — testado (39 registros, tema restaurado, continua logado)
- [x] Itens só do Desktop que NÃO vêm (10/12): auditoria (registro local sem tela), painel do esquema novo (teste da migração de 07/2026, só no DEV), aviso do resultado do OCR (o servidor já faz: validar-comprovante-pix + verificar-comprovantes-ocr)
- Etapa 5 concluída
- [x] Biometria (10/12, Perfil → Desbloqueio por biometria; lib/biometria.js + telas/desbloqueio.js): igual ao celular (WebAuthn local, sem servidor, prazo de 30 min, mesmas chaves la_biometria_*, fora do app do Windows); ao entrar com senha não pede em seguida; sair limpa o prazo — testado com autenticador virtual (ativar, destravar ao reabrir, entrar com senha desliga). Tela de desbloqueio centralizada na altura (pedido de 10/12)
- [x] Notificações push (10/12, Perfil → Notificações; lib/push.js + public/push-sw.js no service worker do Workbox): igual ao celular (mesma chave VAPID, rpc_participante_salvar/remover_push_subscription, ícone e badge com os mesmos nomes, clique abre o app; iPhone pede instalar; fora do app do Windows) — testado na versão montada apontando para o banco de TESTE (assinou e gravou em push_subscriptions). Obs.: o push não funciona no modo anônimo do Chrome/Edge (limite do navegador)
- Etapa 1 concluída (biometria e push eram o que faltava)
## Etapa 6 — Troca (decisão 10/12: sobe com os MANUAIS EXISTENTES; os novos se fazem depois, em produção) (teste em paralelo → publicar como 6.2.2 nos dois; a 7.0.0 só depois de bem testada — decisão de 09/12), manuais e vídeos

- [x] Instalador do Windows testado neste PC (10/12): mesma identificação do Desktop (appId, produto, canal); instalado por cima do 6.2.1 (cópia dos dados em E:\Backup LottoAnalytics\desktop-dados-6.2.1-antes-da-v7-*; instalador 6.2.1 guardado em E:\Backup LottoAnalytics\LottoAnalytics Instalador). Achados e corrigidos: (1) login numa chave própria — agora a padrão, a sessão do Desktop passou direto; (2) Página Inicial com 1 sorteio no histórico (reaproveitava a busca de 1 da tela de entrada). PDF do Windows disponível. Atualização automática: com a versão -dev não acha release (esperado).
  - ATENÇÃO na instalação manual por cima de uma instalação "para todos os usuários": /D com espaço é cortado; usar /D=C:\PROGRA~1\LottoAnalytics. Sobrou uma pasta vazia C:\Program (criada por engano), a remover.
- [x] CELULAR PUBLICADO como 6.2.2 (10/12, ~01h30 de Brasília, autorizado pelo usuário: "Publicar o celular"): netlify deploy --prod da pasta publicar-site (v7 + manual/, manual-img/, manual.html, icons antigos, _headers e manifest.json do site anterior) no projeto lottoanalytics-participante (deploy 6b1a2adb53036071b83a59dc). Conferido no ar: versão 6.2.2, dados de produção, sem erros, manuais/volantes/ícones respondendo. Voltar: republicar o deploy anterior pelo painel do Netlify.
- [x] DESKTOP PUBLICADO como 6.2.2 (10/12, ~01h35 de Brasília, autorizado: "sim pode subir o desktop"): release v6.2.2 (Latest) no lottoanalytics-app com LottoAnalytics-Setup-6.2.2.exe + .blockmap + latest.yml da v7; conferido (publicado, baixável, latest.yml = 6.2.2). Este PC atualizado para a 6.2.2 final.
- [ ] Levar o release automático para a v7 (o workflow do lottoanalytics-app monta o código antigo se o package.json de lá mudar)
- [ ] Versão web do Desktop (unrivaled-shortbread) ainda com o código antigo
- [ ] Remover a pasta vazia C:\Program (criada por engano na 1ª instalação)
- Publicação (só com o "pode subir"): (a) versão 6.2.2 no package.json; (b) CELULAR: build de produção da v7 → netlify-cli deploy --prod --dir=dist no projeto lottoanalytics-participante (mesmo endereço; /sw.js no mesmo caminho mantém o push); (c) DESKTOP: o release automático do repositório lottoanalytics-app monta o código ANTIGO — publicar o instalador da v7 (exe com hífen + blockmap + latest.yml) como release v6.2.2 nesse repositório, ou levar a v7 para lá; decidir antes; (d) backup no E:\ antes; (e) conferir site e release depois.

## Ambiente de teste (09/12)
- Banco de teste atualizado: 12 migrations aplicadas (até 20261208191403, igual à produção) por uma pasta isolada ligada só a ele; as 4 de tarefas automáticas (jobs 11 e 13 da produção) não se aplicam ao teste.
- Resultados das 11 loterias e prêmios americanos copiados da produção (rateio por faixa e locais premiados ainda não).
- Electron 31.7.7 extraído do cache local (a extração automática do npm falha sem avisar neste PC).
- Nada foi commitado.

## Depois da conclusão
- [ ] Segundo padrão visual escolhível no Perfil (Dourado atual / Azul do 1º protótipo Financeiro, base #325183): só paleta e variáveis, mesmas telas, claro e escuro
- [ ] Facilidade de uso (avaliação 09/12 — "tem que ser o mais fácil possível"; fazer depois da parte funcional, antes da troca 6.2.2):
  - [x] (10/12) Ferramentas escondidas: Conferir, Estatísticas, Mais Sorteados e Padrões só aparecem depois de gerar jogos → juntar as estatísticas dentro de Análises (atalho no Gerar Jogos) e pôr Conferir também na tela de Resultados
  - [x] (10/12: Análises ganhou "Mais ferramentas" — Estatísticas, Mais Sorteados, Padrões, Qualidade, Conferir; Resultados ganhou Conferir; Gerar Jogos mantém os atalhos) Estatística em dois lugares (Análises × ferramentas do Gerar Jogos) confunde → um lugar só
  - [ ] Barra de baixo com 7 botões (recomendado 3–5; "Organizador" aparece para quem só participa) → rever com o usuário (decisão atual: manter)
  - [x] (10/12: frase com ícone de informação embaixo do modo de geração — dicas do Desktop + uma nova para o Motor de IA; atraso e padrão por faixa explicados; as 8 Análises já têm "Como ler esta tela"; Qualidade já tinha as notas) Termos técnicos sem explicação (Padrão Q1-Q2-Q3-Q4, Desvios, Matriz, 6 motores, atraso) → frase curta com "i" na tela, regra completa no manual
  - [x] (10/12: no celular somem Rank e Dist.; cabe sem rolar) Tabelas largas no celular (Estatísticas com 7 colunas rola para o lado) → versão compacta no celular
  - [x] (10/12: Enviar Bilhete explica quando o custo entra; transferência, prêmio→saldo e saldo a devolver já explicavam) Fluxos de dinheiro do organizador (custo só com bilhete, saldo a devolver, transferência a menor/maior) → textos de ajuda na própria tela
  - [ ] Teste com 3 a 5 pessoas reais, com tarefas: entrar no bolão e enviar comprovante, ver se o jogo ganhou, criar um bolão

## 10/12 — depois da troca
- [x] 6.2.3 publicada (celular + release v6.2.3): concursos finalizados recolhidos na aba Jogos
- [x] Custo dobrado no envio de bilhetes (defeito vindo da 6.2.1: dois bilhetes da mesma loteria para os mesmos concursos → total do concurso somado uma vez por bilhete). Dados corrigidos com autorização no Private Club Nov/Dez (Lotofácil 3850, 3851, 3852: 14→7; saldo final R$ 3,00; cópias em E:\\Backup LottoAnalytics\\correcoes-dados). Varredura das rodadas desde 08/12: nenhuma outra afetada. Código corrigido (uma gravação por concurso) → 6.2.4.
- [x] Página Inicial sem Mês da Sorte/Time do Coração (lia o campo mt; o banco devolve m) — corrigido. Resultado: mês, time, trevos e bola extra conferidos nas 5 loterias (último e anterior).
- [x] Aba Jogos repetia a teimosinha por concurso — cópia do renderJogosAgrupados/_renderFamiliaTeimosinha do celular (família com grade de concursos, avulsos por concurso, finalizados recolhidos).
- [x] 6.2.4 PUBLICADA (10/12 ~08h59 de Brasília, autorizada: "pode subir"): celular (deploy 6b1a93f5cbc450953f0af24f) + release v6.2.4 Latest; conferido no ar

- [x] 6.2.5 PUBLICADA 10/12 ~15h25 (celular no Netlify + release v6.2.5 do Desktop): varredura completa de paridade (VARREDURA-PARIDADE.md)

## Release automático do Desktop (10/12/2026)
- [x] O código da v7 é a branch main de mdsouza687/lottoanalytics-app (código 6.2.1 na etiqueta desktop-legado-6.2.1).
- [x] Para publicar o Desktop: subir a versão no package.json (e a entrada em src/lib/novidades.js), commit e push. O GitHub monta e publica sozinho.
- [ ] Primeira publicação real pelo robô: na próxima versão (acompanhar).
- [ ] Site do celular continua manual (Netlify, pasta publicar-site).
- [ ] Versão web do Desktop (unrivaled-shortbread) congelada no 6.2.1 pelo netlify.toml; GitHub Pages do repositório serve o código-fonte (sem uso).
