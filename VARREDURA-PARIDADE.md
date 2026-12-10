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
