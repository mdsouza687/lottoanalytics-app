# Varredura de paridade — v7 × apps 6.2.1 (celular e Desktop)

Pedido do usuário (10/12): "comparar tudo e corrigir antes de subir de novo, para não ficar subindo várias versões".
Regra: o comportamento do app antigo é a referência; copiar, não reinventar.

Método: (1) para cada tela do celular (`render*` em lottoanalytics-participante/index.html), os textos que ela mostra e
que a v7 não usa em lugar nenhum (script scratchpad/varredura.cjs — 385 textos; 67 contando o código copiado em
src/legado); (2) conferência de cada um no app antigo; (3) conferência visual das telas mais usadas.
Depois: o mesmo com as telas do Desktop (lottoanalytics-app/index.html).

Legenda: [x] corrigido e testado · [=] já igual (falso alarme) · [~] diferença aprovada pelo usuário · [ ] a fazer

## Já corrigido nesta rodada (antes da varredura)
- [x] Aba Jogos: teimosinha agrupada (grade de concursos), avulsos por concurso, finalizados recolhidos
- [x] Aba Jogos: linha "Acertos: N números" e "Vinculado em"
- [x] Página Inicial: Mês da Sorte e Time do Coração no último resultado e no histórico
- [x] Cartões de prêmio estimado: sinal de jogo vigente (turquesa, pulsando)
- [x] Atualização automática do app (antes ficava na versão antiga até tocar em Atualizar)
- [x] Envio de bilhetes: custo de cada concurso uma vez só

## Celular — por tela
### Página Inicial / menu do avatar (renderHome, menu pi-menu)
- [x] Avatar com a FOTO da pessoa (v7 mostrava iniciais)
- [x] Etiqueta "Administrador do Sistema" × "Gestor do Aplicativo"
- [x] Item PRO vira selo "PRO ativo · Acesso completo liberado" ou "PRO (teste) · Teste ativo até <data>" (v7 sempre "Quero ser PRO")
- [~] Papel no cabeçalho ("LOTTO ANALYTICS · <papel>"): é do cabeçalho antigo; no layout novo o papel aparece no menu do avatar (usuário, 10/12: "corrigir as funcionalidades e adaptá-las ao novo layout")
- [x] Convite com link vencido: "… Peça um link novo ao organizador."

### Lotéricas (renderMapaLotericas)
- [=] Os textos que faltam são do modo Google Maps, desligado no celular também (chave vazia por custo) — os dois usam o mapa simples

### Criar / Editar bolão
- [=] Prazo de pagamento existe na v7 (outro rótulo)

### Detalhe do bolão (renderDetalheBolao)
- [x] Aviso "o status só muda depois do comprovante" junto do pague a cota por PIX
- [x] Dica (title) no "% do bolão" e no "Dossiê do Prêmio"
- [x] Devolução: confirmação "Confirma que você já devolveu {valor} a {nome}?" e aviso "Devolução registrada."

### Inserir Jogos (renderInserirJogoOrganizador)
- [x] "Saldo disponível: R$ X" para o organizador depois de ativado
- [=] Fixos/excluídos/"Ex: 3, 10…": a v7 usa o volante clicável (mesma função)

### Envio de arquivos
- [x] Comprovante PIX e bilhete com "Enviando… N%" e barra (envio por XHR, como o celular)

### Entrada / biometria
- [x] Sessão expirada com biometria ligada: aviso "entre com e-mail e senha"
- [=] perfil.sem_biometria_disponivel_config: a v7 só oferece "Ativar" quando há biometria; a falha mostra o motivo

### Resultado
- [~] Jackpot anualizado, Cash value, Arrecadação total, "N ganhador(es) · valor": substituídos pelo padrão único Valores e Ganhadores aprovado em 09/12

### Criar bolão
- [~] "CPF (opcional)" do administrador: na v7 o CPF é obrigatório (decisão de 09/12, isenção do ITCMD)

### Mês, time, trevos e bola extra — em todos os lugares (usuário, 10/12: "eles também premiam")
- [x] Aba Jogos e Jogos Premiados: nome do mês/time (antes vinha o número ou nada) marcado quando bateu; linha de acertos com trevos e bola extra; Dupla Sena com os 2 sorteios e os acertos de cada um (cópia do renderJogo/_acertosLinhaHtml do celular)
- [x] Aba Jogos e Jogos Premiados esperam as regras das loterias (sem isso o mês/time sumiam e a cor da loteria caía no verde padrão)
- [x] Conferir: prêmio com as regras de cada loteria (cópia do _calcPremioJogo do Desktop em src/lib/premio-jogo.js): +Milionária dezenas+trevos, Dupla Sena 2 sorteios somados, americanas com bola extra, Lotomania 0 e 15–20, time/mês somados, Super Sete por coluna — testado com os resultados reais (10 casos, valores iguais à tabela oficial)
- [x] Dupla Sena no app: o 2º sorteio usa a SUA tabela de valores (faixas2)
- [x] SERVIDOR (publicar-resultados-automatico/premiacao.ts): Dupla Sena usava a tabela do 1º sorteio também no 2º — CORRIGIDO e publicado em produção 10/12 ~15h12 com autorização (backup no E:) (ex.: 3042 — 4 acertos no 2º pagaria R$ 117,42 em vez de R$ 108,66). Mexe no valor creditado → só com autorização do usuário
- [=] Folha impressa, Jogos Salvos, Palpites, Gerar Jogos, Painel da Página Inicial: já mostravam nomes (folha: comparação do time agora ignora os espaços da Caixa)
- [x] Idioma no servidor (rpc_definir_meu_idioma) ao entrar/abrir/trocar idioma — push sai no idioma da pessoa
- [x] Organizador: lixeira em cada jogo da aba Jogos (e na teimosinha, só concursos não sorteados) — rpc_excluir_jogo, espelho junto, custo volta ao saldo, rodada vazia some (testado: 12 → 6)
- [x] Organizador: excluir bilhete também na galeria da aba Jogos (além de Enviar Bilhete) — testado
- [x] Ambiente de teste: função publicar-resultados-automatico atualizada (a antiga não mandava id/vinculadoEm)

### Varredura completa (10/12, pedido: "dois apps idênticos, todas as funcionalidades, sem surpresas")
Método: inventário automático de TODAS as chamadas ao servidor (RPC, tabelas, funções, storage) e de TODOS os textos de botão dos dois apps antigos, comparados com a v7.
- [=] Crédito de prêmio: v7 usa o caminho do celular (rpc_creditar_premio_saldo); o rpc_registrar_credito_premio era o antigo do Desktop
- [=] Lotérica preferida / ocultar / informar inexistente: só no mapa do Google, DESLIGADO em produção (sem chave) — igual ao que roda hoje
- [=] Limpar fixos/excluídos no gerador ("Limpar") · Previsão "Outra combinação"/"Ver todas" = "Mais variantes" do Desktop
- [x] Desktop "Excluir rodada inteira" (organizador, aba Jogos, por concurso vigente): jogos voltam a Jogos Salvos (rpc_desvincular_jogo) e a rodada sai
- [x] Desktop "Você fez N acertos na <loteria>!" no Resultado (Jogos Salvos conferidos contra o concurso na tela) — testado: 4 acertos R$ 804,73
- [x] Desktop "Voltar ao último resultado" ao navegar em concursos antigos — testado
- [x] Desktop "Enviar ao gerador" (Desvios e Resultados das Análises): botão "Escolher números para o gerador" → tocar marca/desmarca → Gerar Jogos abre com eles fixos — testado (28, 10, 29)
- [~] Desktop "Resultado manual": gravava só naquele PC; substituído pelo resultado provisório automático via portal (já na v7)
- [~] Desktop janela "O que imprimir" (tudo/individuais/bolão; impressora/PDF): a v7 imprime os jogos marcados e o visualizador imprime ou salva PDF
- [=] Área do participante do Desktop (% do bolão, meu saldo, valor ganho, termo, dossiê) · botão Atualizar dos prêmios
- [x] Tabela de participantes do Desktop: cada cartão ganhou Contribuição, Meu Saldo, Taxa Admin, % / Cota e situação no app — mesmas fórmulas do servidor (o que o participante vê) — testado (R$ 11,50 / −R$ 6,00 / 50%)
- [~] "Tipo Part." (mensal/semanal/eventual) do Desktop: não é gravado no banco (só na memória do Desktop) — sem dado para mostrar
- [x] SERVIDOR Dupla Sena 2º sorteio: publicado em produção 10/12 ~15h12 (autorizado), chamadas seguintes 200
- [x] Desktop "Parabéns! Jogos Premiados" ao abrir: Jogos Salvos conferidos com o último resultado de cada loteria, aviso uma vez por concurso — testado
- [=] Desktop "Relatório de atualização" = relatório do botão Atualizar (já na v7) · edição do bolão: datas, ativar, encerrar, excluir, listas, importar, prêmio→saldo, avisar
- [~] Desktop "Recalcular semana" só punha a segunda-feira atual na data de início — o campo de data da v7 já vem com ela
