# LottoAnalytics v7 — Especificação de UI (versão 1.0)

Data: 16/12/2026 · Estado: **protótipo concluído e aprovado; spec fechada; implementação iniciada na branch `ui-refactor`** (pasta `lottoanalytics-v7-ui`)
**Regra: a spec é idêntica ao Figma.** Os valores exatos estão em `design/tokens-figma.json` (exportado do Figma); o CSS do app é gerado dele.
Protótipo: Figma "Protótipo UI - Gestão de bolões" (arquivo `P5MfkR2wCF60drpiyYqet2`, rascunhos da conta autorizada do sobrinho; **não mover por enquanto**).
Páginas do Figma: `1 · Fundamentos` (cores, logos das loterias, logo do app), `2 · Telas – Computador` (1440 px; também os 52 tablets de 820 px e os estados vazio/erro), `3 · Telas – Celular` (390 px), `4 · Tema escuro` (versão escura de tudo, 182 quadros).

---

## 1. Objetivo e princípios

1. **Novo visual sem perder nenhuma funcionalidade.** Tudo o que existe hoje na v7 continua existindo; só mudam estilo, hierarquia e organização.
2. **Um app só.** Celular, web, Desktop (Windows) e domínio usam o mesmo código e o mesmo desenho. É um PWA pensado para computador que precisa ficar totalmente responsivo no celular e no tablet.
3. **Fácil para leigos** (a faxineira e o CEO precisam entender tudo). Cada tela tem um título claro, uma ação principal em destaque (botão dourado) e textos curtos. A regra de negócio fica no manual; a prova, no Dossiê.
4. **Conformidade visível.** Exclusão de jogo, bilhete removido, motivo e aviso aos participantes aparecem na tela, com registro de auditoria acessível a todos.
5. **Renderizar só o necessário.** Cada tela é carregada sob demanda; componentes e CSS sem uso são removidos na refatoração.
6. **Dois temas apenas: claro e escuro**, escolhidos no Perfil (claro, escuro ou automático, conforme o sistema). Claro e escuro são **um só desenho**, com os mesmos componentes e a mesma hierarquia. O antigo "Azul Expressivo" **foi absorvido pelo tema escuro**; não existe terceira opção de padrão visual.

## 2. Tokens de design

### 2.1 Cores de base (modo Claro | Escuro)

Valores idênticos ao Figma (variáveis da coleção "Cores"). Mudar uma cor = mudar no Figma, exportar de novo e regenerar o CSS.

| Token | Claro | Escuro |
|---|---|---|
| fundo/pagina | #F6F4EE | #2A416F |
| fundo/superficie | #FFFFFF | #2E4878 |
| fundo/superficie-2 | #F0EDE4 | #3B5890 |
| borda/padrao (divisores, decorativa) | #E4DFD2 | #4F6BA0 |
| borda/forte (bordas de campo e controles) | #C9C2AF | #6F8BC0 |
| texto/principal | #13203B | #EEF1F8 |
| texto/secundario | #4F5B73 | #BCC7DE |
| texto/suave | #7B859A | #ADB9D2 |
| marca/dourado | #9A6A0E | #E7B64C |
| marca/dourado-vivo | #C99A2E | #F0C25A |
| marca/dourado-fundo | #F7ECD2 | #3D3012 |
| marca/sobre-dourado | #FFFFFF | #1A1305 |
| nav/fundo | #0F1D38 | #21386A |
| nav/texto | #B8C3DB | #B4C0DA |
| nav/ativo-fundo | #22365C | #2D4780 |
| nav/ativo-texto | #FFFFFF | #FFFFFF |
| estado/sucesso (+ -fundo) | #1F8A57 (#DDF3E8) | #5FD39B (#12382A) |
| estado/alerta (+ -fundo) | #B26A00 (#FCEFD6) | #F2B24A (#3F2E0B) |
| estado/erro (+ -fundo) | #C0352B (#FBE0DD) | #FF8A80 (#431A17) |
| estado/info (+ -fundo) | #2A5BD7 (#E1E9FC) | #8EA9FF (#1A2A55) |
| estado/vigente (jogo vigente) | #0E9AA7 | #4FD6E0 |

Regra do dourado: no tema claro, o dourado de **texto e botão** é #9A6A0E (contraste com branco ≥ 4,5:1). O dourado do mockup original (mais claro) só vale como detalhe decorativo.

### 2.2 Contraste do tema escuro (medido em 16/12/2026 contra os fundos aprovados)

Escuro aprovado pelo usuário: fundo #2A416F (azul do antigo Azul Expressivo), cartões #2E4878. **Os valores do Figma são os valores do app.** A medição abaixo é um registro de risco de acessibilidade, não uma correção; qualquer mudança de cor só entra se for feita primeiro no Figma.

Medido sobre a superfície #2E4878 (entre parênteses, sobre a página #2A416F):

| Item | Resultado | Situação |
|---|---|---|
| texto/principal | 8,0:1 (8,9:1) | passa |
| texto/secundario | 5,3:1 (5,9:1) | passa |
| texto/suave | 4,6:1 (5,1:1) | passa, só sobre página e superfície |
| dourado / dourado-vivo | 4,8:1 / 5,4:1 | passa |
| sucesso, alerta, vigente | 4,9:1, 4,9:1, 5,2:1 | passa |
| estado/erro #FF8A80 | 4,0:1 (4,4:1) | **abaixo de 4,5:1** |
| estado/info #8EA9FF | 4,0:1 (4,4:1) | **abaixo de 4,5:1** |
| borda/forte #6F8BC0 (bordas de campo, precisa de 3:1) | 2,6:1 | **abaixo de 3:1** |
| texto secundário sobre superficie-2 #3B5890 | 4,1:1 | **abaixo de 4,5:1** |
| nav/texto sobre #21386A | 6,3:1 | passa |
| nav/ativo-texto sobre #2D4780 | 9,0:1 | passa |
| texto do botão dourado (#1A1305 sobre #E7B64C) | 9,8:1 | passa |

Candidatos de correção, se o usuário decidir (aplicar primeiro no Figma): erro #FFA79F (4,9:1), info #A9BEFF (5,0:1), borda/forte #84A0D2 (3,4:1), superficie-2 #355085 (secundário 4,7:1).

Regras de uso que **não** mudam nenhuma cor:
1. `texto/suave` não é usado sobre `fundo/superficie-2` nem para informação essencial.
2. `nav/ativo-fundo` tem 1,3:1 contra o menu (aceitável porque não é a única pista): o item ativo também ganha ícone preenchido, texto branco em negrito e barra dourada de 3 px.
3. Chips de loteria no escuro têm 1,3 a 1,8:1 contra o cartão; todo chip traz o nome da loteria em texto e uma borda de 1 px na cor do texto do chip a 40 %.
4. Texto do chip sobre o fundo do chip (escuro): 6,5 a 8,5:1. Solto sobre o cartão (sem o fundo do chip), Dupla Sena (4,0:1), Lotofácil (4,1:1), Powerball (4,1:1), Quina (4,4:1) e Mega Millions (4,4:1) ficam abaixo de 4,5:1 e **só aparecem dentro do chip**.

### 2.3 Cores das loterias (base | chip-fundo | chip-texto)

| Loteria | Base | Fundo do chip (claro / escuro) | Texto do chip (claro / escuro) |
|---|---|---|---|
| Mega-Sena | #209869 | #DDF3E8 / #123D2E | #136B47 / #6FE0AA |
| Lotofácil | #930089 | #F6E0F4 / #3A1237 | #7A0071 / #F08AE8 |
| Quina | #3355C7 | #E1E8FB / #1B2A55 | #2548B3 / #9DB2FF |
| Lotomania | #F78100 | #FDEBD6 / #4A2C0C | #9A4F00 / #FFB35C |
| Dupla Sena | #A61324 | #F9DEE1 / #4A1620 | #8A0F1E / #FF8A96 |
| Timemania | #D9AB00 | #FBF3CC / #403606 | #7A6200 / #F5D84A |
| Dia de Sorte | #CB852B | #F8EBD5 / #45300F | #8A5614 / #F0B866 |
| Super Sete | #8DB32B | #EAF3CF / #2B3A10 | #4F6A0C / #BFE060 |
| +Milionária | #1F6F8B | #D8EDF3 / #12394A | #14546B / #73CFE8 |
| Powerball | #E5352B | #FADCDC / #4A1818 | #A11D1D / #FF8F8F |
| Mega Millions | #1E5AA8 | #DCE8F7 / #13294A | #174680 / #8FB8F0 |

Regras: (a) no escuro a bola e o chip usam o **texto claro** da tabela, nunca a cor de base (a Quina #3355C7 tem cerca de 1,4:1 contra o fundo escuro); (b) o contraste do texto do chip contra o fundo do chip é ≥ 4,5:1 nos dois temas; (c) o chip mostra o **logo oficial** da loteria (seção 2.5), e o texto da tabela é usado nos demais lugares (números, rótulos, bordas); (d) as cores da loteria que dependem do tema (`--cor-lot`, `--cor-lot-num`) devem ser derivadas desta tabela, e não calculadas ao acaso, para manter o contraste da Quina e da +Milionária no escuro.

### 2.4 Espaço, raios, sombras e tipografia

- Espaço: 4, 8, 12, 16, 24, 32, 48, 64 px. Raios: 8 (pequeno), 12 (médio), 20 (cartões), 999 (chips e selos).
- Sombras: `Sombra/Cartão` (y 4, desfoque 16, 8 %) e `Sombra/Elevado` (y 12, desfoque 32, 16 %). No escuro as sombras são mais escuras e o cartão ganha a borda `borda/padrao`.
- Tipografia **Plus Jakarta Sans**: Título hero ExtraBold 56/62 (celular 32/38) · Título 1 ExtraBold 40/48 · Número destaque ExtraBold 32/40 · Título 2 Bold 28/36 · Título 3 Bold 20/28 · Corpo Regular/SemiBold 16/24 · Corpo pequeno Regular/SemiBold 14/20 · Legenda Medium 12/16 · Rótulo SemiBold 12/16. Números alinhados em colunas usam algarismos tabulares.

### 2.5 Logos

- **Logos das 11 loterias:** faixas PNG de proporção 16:3 (960×180), todas do mesmo formato, mesma altura por uso (chip 20 px, aba 22, seletor 18, cartão 30). Caixa (8) e Powerball vêm do Wikimedia Commons; Mega Millions da Wikipédia em inglês (**uso justo, arquivo não livre**); +Milionária é o SVG oficial da página de bolões da Loteria Aldeota, centralizado numa faixa de fundo teal #1F6F8B (**fundo aprovado pelo usuário**). Mega Millions e Powerball vão sobre faixa branca com borda cinza fina. Antes de produção: conferir licenças e regras de uso de marca (Caixa, Powerball, Mega Millions) e confirmar com a Caixa a origem do arquivo da +Milionária.
- **Logo do app:** sempre o **PNG do projeto**, nunca redesenhado: `public/icons/icon-512.png` (marca na Entrada, no menu e nas telas), `icon-192.png` (vitrine e instalação) e `apple-touch-icon.png` (iPhone).

## 3. Layout e responsividade

| Largura | Navegação | Conteúdo |
|---|---|---|
| Computador ≥ 1024 px (protótipo 1440) | Menu lateral escuro de 248 px (Início, Bolões, Avisos, Relatórios, Histórico, Análises, Organizador, Manual) + barra superior com trilha, sino e idioma | Área útil de até 1128 px, margem de 32 px |
| **Tablet 768–1023 px (protótipo 820)** | **Menu lateral recolhido em trilho de ícones de 72 px** (nome aparece como dica ao passar o mouse ou tocar) + a mesma barra superior | Margem de 24 px; grades de 2 colunas; duas colunas viram uma quando a coluna ficaria abaixo de 300 px |
| Celular < 768 px (protótipo 390) | Barra superior (voltar + título + sino) e barra inferior: Início, Bolões, Análises, Avisos, Mais | 358 px úteis, margem de 16 px |

Regras de adaptação:
1. Duas colunas (principal + lateral de 380–560 px) viram **uma coluna**: principal primeiro, lateral depois.
2. Grades de cartões: 4 → 2 colunas no tablet e no celular; nunca deixar um item sozinho na última linha.
3. **Tabela no computador vira lista de cartões no celular**: nome em destaque, selo de status à direita, demais colunas numa linha de legenda.
4. Botões de ação principal ocupam a largura toda no celular; no computador ficam alinhados à direita do cartão.
5. Abas largas viram abas com menos itens ou rolagem horizontal; nunca ultrapassam a tela. Linhas de selos de loteria quebram de linha.
6. Textos longos sempre quebram em linhas; nada é cortado.
7. **Modelo de rolagem:** menu lateral, barra superior e barra inferior são **fixos**; só o conteúdo rola (no protótipo cada tela é uma janela fixa de 1440×900, 820×1000 ou 390×844). Isso evita a barra branca que aparecia quando a barra superior rolava junto.
8. **Tela larga:** o conteúdo se distribui em colunas e cartões de largura útil; o espaço vazio das páginas internas hoje é tratado **junto** com este redesenho. A escala automática por largura de janela (`escala.js`, que já dispensa rolagem na Entrada) é mantida como base e revista junto.
9. Medição do protótipo (conteúdo contra a janela): no computador **28 de 58** telas cabem sem rolar; as que rolam são listas e formulários (as maiores: Bolão – Jogos 1954 px, Palpites recebidos 1381, Painel do bolão 1278). No celular 9 de 60 cabem (rolar no celular é normal). Meta da implementação: nenhuma rolagem **dupla** (página + área interna) e nenhuma rolagem na página inicial no computador.

## 4. Biblioteca de componentes

| Componente | Variantes e estados |
|---|---|
| Menu lateral / trilho (tablet) / barra inferior / barra superior | item normal, ativo (ícone preenchido + barra dourada), com ponto de aviso |
| Cartão | padrão, com título de seção, sem preenchimento (mapa) |
| Botão | **ouro** (principal), escuro, claro (secundário), texto, perigo; com ou sem ícone; largura total no celular; desativado |
| Campo de texto | rótulo, valor, ícone à esquerda, ícone/seta à direita, texto de ajuda, erro |
| Seletor (loteria, bolão, lista) | fechado, com chip da loteria |
| Abas (segmentado) | selecionada, não selecionada |
| Chip de loteria | por loteria, claro e escuro, com o logo oficial e borda no escuro |
| Selo de status | ok, alerta, erro, neutro, ouro (ex.: Ativo, Aguardando bilhete, CPF pendente, Premiado) |
| Bola | normal, acertada (dourado), com bola extra (mês da sorte, time do coração, trevos) |
| Nota (aviso em linha) | info, ok, alerta, erro, ouro |
| Linha de lista | ícone, título, subtítulo, final (seta, selo, botão, toggle) |
| Indicador (KPI) | rótulo + valor |
| Atalho (tile) | ícone, título, descrição, selo de novidade |
| Estado de tela | carregando (esqueleto), vazio (ícone + frase + ação), erro (ícone + causa + "Tentar de novo"), conexão lenta, sucesso |
| Gráficos de análise | barras, linha com área, ondas, mapa de calor, barras divergentes; texto dos eixos com tokens do tema |
| Toggle, caixa de marcação, avatar, bolha de mensagem | — |

Regra: o **dourado vivo** marca "acerto" nas bolas e "ação principal" nos botões; o **turquesa** marca "jogo vigente"; nunca usar o mesmo recurso para dois significados. O status **nunca depende só da cor**: todo selo tem texto.

## 5. Padrões de tela

1. **Cabeçalho**: título, subtítulo de uma linha, ações no canto (computador) ou abaixo (celular).
2. **Lista + detalhe**: lado a lado no computador (ex.: Mensagens); no celular, lista e depois a conversa aberta em tela própria.
3. **Formulário**: cartões por assunto, rótulos acima dos campos, botão principal no fim (largura toda e visível no celular).
4. **Análises**: filtros (loteria e período) + gráfico + "Como ler esta análise" + "Resumo"; a Previsão traz sempre o aviso de que estatística não prevê o sorteio.
5. **Estados obrigatórios em toda tela de dados**: carregando, vazio, erro e sucesso. Já desenhados por tela: vazio de Bolões, Avisos, Histórico e Locais premiados; erro de Resultado e de leitura do bilhete.
6. **Confirmações destrutivas** (excluir jogo, bilhete, lista): caixa própria do app (nunca o diálogo do sistema), explicando o que acontece e, em bolão com outros participantes, exigindo **motivo** e avisando todos.
7. **Perfil:** inclui a escolha do **tema** (Claro, Escuro, Automático), do idioma e as ações de conta.

## 6. Acessibilidade

- Contraste mínimo 4,5:1 para texto e 3:1 para ícones e bordas de campos, **nos dois temas** (seção 2.2).
- Alvos de toque de pelo menos 44 × 44 px no celular.
- Foco visível por teclado (anel dourado de 2 px) e ordem lógica de tabulação.
- O status nunca depende só da cor; respeitar a preferência do sistema por tema e por menos movimento.

## 7. Inventário do protótipo

Tudo existe em computador (1440), celular (390) e tema escuro; as telas com menu também existem em tablet (820), claro e escuro.

| Grupo | Telas |
|---|---|
| Acesso | Entrada (sem e com o cartão de login), Criar conta, Esqueci a senha, Nova senha, Desbloqueio por biometria |
| Principal | Início, Bolões, Avisos, Relatórios, Histórico, Resultado, Conferir, Agenda de sorteios, Lotéricas, Locais premiados (Todos / Físico / Digital / Bolão / Teimosinha), Menu Mais (celular) |
| Análises | Visão geral e as 8 análises: Frequências, Freq. por bola, Ondas, Resultados, Pausas, Desvios, Matriz, Previsão |
| Conta | Perfil, Dados pessoais |
| Bolão | Informações, Financeiro, Jogos (com jogos excluídos e bilhetes), Enviar bilhete, Jogos salvos |
| Organizador | Hub, Criar bolão, Painel do bolão, Participantes e Financeiro, Adicionar participante, Adicionar jogos, Gerar jogos, Palpites recebidos, Prêmio → Saldo, Transferir saldo, Avisar participantes, Minhas listas, Cadastro geral, Mensagens dos participantes (lista e conversa aberta) |
| Administração | Painel com pedidos de PRO e usuários |
| Documentos | Dossiê do Prêmio (com cópia mascarada), Termo de Constituição, Termos e Condições, Relatório do Bolão, Assinatura |
| Outras | Testar leitura de bilhete, Planos e PRO, Comprovantes de PIX, Instalar o app, Manual (com vídeos) |
| Estados | Genéricos (carregando, vazio, erro, conexão lenta, sucesso) e os 6 por tela da seção 5 |

**Navegação do protótipo (Figma, modo Apresentar):** milhares de ligações de clique entre os quadros claros, tablet e escuros. Menu lateral, barra inferior, sino (Avisos), usuário (Perfil), atalhos do Organizador e do Painel do bolão, abas do bolão, cartões de análise e "Enviar como palpite" estão ligados. Pontos de partida por página: "Entrada → app", "Já logado" e "Organizador". Ficam **dentro da tela** (sem mudar de quadro): abas internas (Ativos/Inativos, Todos/Pagos/Pendentes, filtros de Locais premiados).

## 8. Funcionalidades que não podem se perder (resumo)

- Papéis: participante, organizador (PRO, teste de 30 dias), gestor, administrador; acesso por nível e período.
- Bolão: cotas, pagamento, prêmio → saldo, reserva, transferência de saldo, devolução de saldo a quem tem direito.
- Jogos: teimosinha com vários concursos; concursos especiais (Mega da Virada, Dupla Sena de Páscoa, Quina de São João, Lotofácil da Independência) com o card do especial no lugar do normal e premiação própria; bola extra (mês da sorte, time do coração, trevos); jogos vinculados com status "aguardando bilhete".
- CPF pendente: a pessoa entra no bolão, mas precisa completar o CPF para participar dos jogos.
- Compliance: exclusão de jogo com motivo obrigatório, aviso a todos, bilhete removido junto, saldo recomposto e área pública de **jogos excluídos** com data, hora e motivo.
- Resultados e conferência automática; avisos por push e WhatsApp (com loterias, concursos e jogos adicionados); convite por WhatsApp com link de instalação; 5 idiomas (pt-BR, en-US, en-GB com "syndicate", es-ES, it-IT); tema claro/escuro; biometria após 30 min sem uso (só no celular, com e-mail e senha só depois de falhar); breadcrumb clicável com as últimas 4 etapas; instalação como app; lembrar login no Windows.

## 9. Plano de implementação (só depois do "pode seguir" do usuário)

1. **Branch** `ui-refactor` a partir de `main` do repositório `lottoanalytics-v7`. Nada publicado enquanto estiver em teste; sem alterar a versão.
2. **Fundação:** tokens como variáveis CSS (claro/escuro, valores da seção 2.1), fonte, logos das loterias e do app, escala e breakpoints (768 e 1024), troca de tema no Perfil (3 estados).
3. **Componentes** um a um, com comparação lado a lado com o Figma e checagem de contraste nos dois temas.
4. **Telas** por grupo, na ordem: Acesso → Principal → Bolão → Organizador → Análises → Administração → Documentos. A cada grupo: teste de fumaça (o mesmo script da auditoria), conferência nos dois temas e nas três larguras.
5. **Limpeza:** remover CSS, componentes e textos sem uso; manter carregamento sob demanda por tela; medir tamanho do pacote e tempo de abertura antes e depois.
6. **Manuais e vídeos** refeitos com as telas novas (depois do visual final).
7. **Publicação** só com a autorização do dia ("pode subir"), versão igual no celular e no Desktop (regra x.y.9 → x.(y+1).0).

**Critérios de aceite:** nenhuma funcionalidade perdida (lista da seção 8 e inventário da seção 7); contraste AA nos dois temas (seção 2.2; os itens marcados como abaixo do mínimo devem ser decididos antes da publicação); sem rolagem horizontal; mesmo visual nos dois apps; tamanho do pacote igual ou menor que o atual; navegação por teclado e leitura em 5 idiomas sem texto cortado.

## 10. Decisões tomadas e pendências

**Decididas (16/12/2026):**
1. O desenho navy + dourado do Figma é o **padrão base**; só existem **dois temas** (claro e escuro), escolhidos no **Perfil**. Não há "Azul Expressivo" separado: o escuro usa o azul #2A416F dele.
2. O arquivo do Figma **não** será movido de conta por enquanto.
3. Logos reais das 11 loterias e o PNG do projeto como logo do app; fundo teal da +Milionária aprovado.
4. Tablet: menu recolhido em trilho de ícones (definido e desenhado).

**Decidido em 26/12/2026 (acabamento visual, versão 7.0.0):** aprovado pelo usuário a partir da proposta com antes e depois. Fica em `src/styles/acabamento.css`, que completa os tokens do Figma (`tokens.css` continua gerado) e é carregado por último em `src/app-shell.js`:
- **Celular:** faixa azul única com a barra do topo e o título da tela; a trilha fica na barra, ao lado da seta de voltar; o vídeo tem o nome escrito (Visão geral) ao lado do título.
- **Botão principal:** dourado com texto azul-escuro; fundo decorativo mais suave e nunca atrás de texto.
- **Página Inicial:** atalhos em um quadro só, com ícone e nome.
- **Painel do bolão:** ações em três grupos (Participantes, Jogos e Financeiro). **Dinheiro:** `src/componentes/resumo-dinheiro.js` mostra o saldo em destaque e a conta embaixo, igual no bolão, no painel e em Participantes.
- **Criar e editar bolão:** campos com o nome em cima, em grupos (Loteria, Período e Pagamento).
- O ajuste automático de valores e jogos (`src/lib/caber.js`) continua valendo e agora também ajusta o nome da tela na barra do celular.

**Pendências (não bloqueiam a implementação):**
1. **Contraste do escuro** (seção 2.2): 4 itens do Figma ficam abaixo do mínimo AA. Decidir se corrige (primeiro no Figma) ou aceita.
2. **Dados dos mockups** ("12.480+ bolões", "20+ anos", "R$ 389,78") só podem aparecer com número real; senão ficam de fora.
3. **Licenças e marcas:** conferir uso do logo da Mega Millions (uso justo), Powerball e Caixa, e a origem do logo da +Milionária.
4. Estados de erro de **campo de formulário** ainda não têm quadro próprio (a nota de erro e o campo com erro existem como componentes).
5. A tela de **Administração** foi desenhada pelas regras conhecidas (nível, status, acesso por período, aprovação de PRO); os rótulos reais podem mudar na implementação.

## Cartão Loterias da Página Inicial (aprovado em 27/12/2026)

- Fica logo depois dos convites e antes do Último resultado: um ícone por loteria (9 da Caixa, Powerball e Mega Millions), com o selo "?" dourado no canto.
- Tocar no ícone abre a janela da loteria com três abas: Como jogar, Preços e Prêmios. Só a janela é baixada na hora do toque (`src/componentes/guia-loteria.js`).
- Conteúdo em `src/lib/guia-loterias.js`: preços da Caixa e das loterias americanas conferidos em 27/12/2026; as chances são calculadas, não digitadas. Quando a Caixa mudar um preço, atualizar ali.
- Ícones por linha conforme a largura do cartão: 11, 6 + 5 ou 4 + 4 + 3. Tabelas da janela se ajustam à largura (`src/styles/guia.css`).

## Acertos aprovados em 27/12/2026 (ainda na versão 7.0.0)

- **Sinal de jogo vigente:** à direita do cartão, na altura do logo, nunca colado nele. No celular estreito o logo encolhe (todos do mesmo tamanho) e deixa livre o lugar do sinal.
- **Botões iguais em todos os navegadores:** `:where(button) { align-items: normal; }` em `componentes.css`. O programa do Windows usa um Chromium mais antigo, que encolhe o conteúdo dos botões; toda conferência visual precisa incluir o motor do Electron, não só o Edge.
- **Título em Bolões:** "Prêmio Estimado - Resultados" (`v7.pe.titulo`), só nessa tela.
- **Barra Imprimir/Fechar** de volantes, lista e conferência: a mesma dos documentos (`src/lib/estilo-documentos.js`). A folha impressa não muda.
- **Datas e números:** só na exibição, no formato do idioma (`src/lib/datas.js` e `traduzirValor` em `src/lib/i18n.js`). O que é gravado ou comparado continua no formato original.
- **Bases de sorteios:** `src/lib/base-sorteios.js`. A lista completa fica no servidor; o aparelho guarda uma cópia e busca só os 10 últimos concursos e os novos.
- **Locais premiados:** lista com linhas separadoras, sem moldura em cada item.
