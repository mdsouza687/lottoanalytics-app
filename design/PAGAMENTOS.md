# Planos pagos com Mercado Pago — desenho para aprovação (17/12/2026)

Status: **DESENHO, nada construído.** Só começa a ser codificado depois da sua aprovação e dos preços (seção 9).
Nada daqui é publicado sem o seu "pode subir".

## 1. Decisões já tomadas (suas, 17/12/2026)
- A lógica de pagamento roda no **Supabase** (funções + banco). O app, o site e o domínio na Locaweb só apontam para ela.
- **Mensal = assinatura recorrente no cartão.** **Trimestral, semestral e anual = pagamento único** (PIX ou cartão).
- Quem não renova **perde o acesso na hora** (sem dias de tolerância).
- **Sem folga técnica** (confirmado em 17/12/2026): o acesso vale até o vencimento exato. Cancelar a assinatura mensal mantém o acesso até o fim do período já pago.
- **API do Mercado Pago (corrigido em 17/12/2026):** aplicação criada no painel com o nome **LottoAnalytics2026** ("LottoAnalytics" já existia). O painel avisa que a API de Preferences será descontinuada; a documentação diz que ela segue suportada, mas as novidades só saem na **API de Orders**. Decisão: **API de Orders** (Checkout Pro) para o pagamento único. Para o mensal recorrente há duas famílias na documentação (Assinaturas/preapproval e "pagamentos automáticos com Orders"): **escolher depois de ler a documentação**.
- **Estrangeiros (EUA, Reino Unido, Espanha, Itália) ficam de fora** dos planos pagos por enquanto; para eles segue a liberação manual pelo administrador.
- **Um único plano: PRO** (o plano de quem vai ser gestor de bolões, que libera as funções de organizador), vendido em 4 períodos: mensal, trimestral, semestral e anual. Todos liberam a mesma coisa; só muda o período e o preço.

### Preços do PRO (definidos pelo usuário em 17/12/2026)
Base: R$ 25,00 por mês. Os descontos valem sobre o total do período.
| Período | Cobrança | Preço | Em centavos | Equivale por mês |
|---|---|---|---|---|
| Mensal | assinatura recorrente no cartão | R$ 25,00 | 2500 | R$ 25,00 |
| Trimestral | pagamento único (5% off) | R$ 71,25 | 7125 | R$ 23,75 |
| Semestral | pagamento único (10% off) | R$ 135,00 | 13500 | R$ 22,50 |
| Anual | pagamento único (20% off) | R$ 240,00 | 24000 | R$ 20,00 |

## 2. O que já existe e será reaproveitado
- Em `perfis`: `acesso_expira_em`, `assinatura` (boolean), `permanente`, `trial_inicio`, `pais`. O acesso PRO já é decidido por essas colunas.
- A tela **Planos** (6.5.7), que hoje mostra o plano, o teste gratuito e "Em breve".
- O Admin continua podendo liberar acesso à mão (nada disso é removido).

## 3. Banco (migração nova, aplicada primeiro no banco de TESTE)
| Tabela | Para quê |
|---|---|
| `planos` | código (`mensal`, `trimestral`, `semestral`, `anual`), nome, meses, preço em centavos, recorrente (sim/não), ativo. **O preço vem sempre daqui, nunca do app.** |
| `pagamentos` | um registro por tentativa: usuário, plano, tipo (`unico`/`assinatura`), valor, método (PIX/cartão), status, `mp_payment_id` **único** (evita liberar acesso duas vezes), referência externa, datas. Sem dados de cartão. |
| `assinaturas` | uma por assinante mensal: `mp_preapproval_id` único, status (pendente/ativa/pausada/cancelada), próxima cobrança. |
| `mp_eventos` | registro de cada aviso recebido do Mercado Pago (para não processar duas vezes e para auditoria). |

Regras de acesso (RLS): o app **só lê** o que é do próprio usuário, por funções de consulta. Quem grava é apenas a função do servidor.

## 4. Funções no Supabase (todas com os segredos só no servidor)
1. **`mp-criar-cobranca`** (exige login): recebe só o código do plano, lê o preço em `planos`, recusa se o país do usuário não for atendido, cria no Mercado Pago a assinatura (mensal) ou a cobrança de pagamento único (demais), grava `pagamentos` como pendente e devolve o link de pagamento.
2. **`mp-webhook`** (**publicada com `--no-verify-jwt`**, senão o Mercado Pago toma 401 e nada é liberado): recebe o aviso, **confere a assinatura do aviso**, **busca o pagamento direto na API do Mercado Pago** (nunca confia no corpo recebido), grava de forma idempotente e libera o acesso.
3. **`mp-cancelar-assinatura`** (exige login): cancela a assinatura mensal do próprio usuário.
4. **`mp-reconciliar`** (chamada por agendamento do banco, também `--no-verify-jwt`): a cada poucas horas reconfere pagamentos pendentes antigos, caso um aviso tenha se perdido.

Segredos no Supabase (você cadastra, nunca no chat): Access Token e segredo do webhook do Mercado Pago, em teste e em produção.

### Estado da construção (17/12/2026, só no banco/funções de TESTE)
- Migrações aplicadas no projeto de teste: `planos_pagamentos_mercadopago` e `planos_pagamentos_ajuste_orders` (coluna `mp_order_id`).
- As 4 funções lógicas viraram **2 funções publicadas**: `mp-pagar` (exige login: `criar` e `cancelar_assinatura`) e `mp-webhook` (**sem login, `--no-verify-jwt`**: avisos do Mercado Pago, que só passam com a assinatura válida, e a rota `?acao=reconciliar` protegida por `x-cron-secret`). Código em `lottoanalytics-backend/supabase/functions/mp-pagar` e `mp-webhook` (cada uma com a própria cópia de `mp.ts`).
- Segredos que as funções leem (cadastrados por você no Supabase): `MP_ACCESS_TOKEN`, `MP_WEBHOOK_SECRET` e, opcional, `APP_URL`.
- Testado sem credenciais: `mp-pagar` sem login = 401; `mp-webhook` sem segredo cadastrado = recusa; reconciliar sem segredo do agendador = 401.
- **Falta:** tela Planos (preços, Assinar/Pagar, cancelar, histórico), textos nos idiomas, agendamento da reconciliação, manuais/termos, e os testes reais com as credenciais de teste do Mercado Pago.

## 5. Como o acesso é liberado
- **Pagamento único aprovado:** `acesso_expira_em = maior(agora, acesso_expira_em atual) + meses do plano`. Quem ainda tem teste gratuito ou dias de acesso **não perde o que sobrava**.
- **Assinatura mensal:** cada cobrança mensal aprovada soma 1 mês. `assinatura` fica verdadeira enquanto a assinatura estiver ativa.
- **Reembolso ou estorno:** o acesso daquele período é retirado.
- **Vencido sem renovar:** perde o acesso na hora, como você decidiu. **Sem folga** (decidido): o acesso vale até o vencimento exato.
- **Assinatura cancelada:** o acesso continua até o fim do período já pago (decidido).

## 6. O que muda no app (todos os idiomas)
- Tela **Planos**: lista os planos com preço, botão **Assinar** (mensal) ou **Pagar** (demais), situação da assinatura (renovação, botão Cancelar) e histórico de pagamentos.
- Ao voltar do pagamento, o app mostra "confirmando…" e consulta o plano até o aviso chegar.
- No app do Windows, o pagamento abre no navegador do computador.
- Quem está num país não atendido vê o aviso de que os planos pagos ainda não estão disponíveis ali e o contato do suporte.
- Administração: o administrador passa a ver os pagamentos de cada usuário (somente leitura).
- Manuais e textos jurídicos (Termos, Privacidade) atualizados nos 4 idiomas.

## 7. Segurança
Dados de cartão **nunca** passam pelo nosso servidor (a página de pagamento é do Mercado Pago). O preço e o plano vêm do servidor. O aviso do Mercado Pago é verificado e reconferido na API. Cada pagamento só libera acesso uma vez. Chaves só em segredos do Supabase.

## 8. Como será testado
Primeiro no banco de **teste** com as credenciais e usuários de teste do Mercado Pago (pagamento aprovado, recusado, PIX, assinatura, cancelamento, estorno, aviso repetido, aviso perdido). Só depois, com a sua autorização, em produção, e com um primeiro pagamento real de valor baixo feito por você.

## 9. O que falta de você
1. ~~Preço de cada período~~ **definido** (seção 1, tabela de preços). *Plano e o que ele libera: definidos (PRO = organizador).*
2. **Nota fiscal:** o Mercado Pago não substitui a nota do seu serviço; a emissão é de quem presta o serviço (você). Definir com o contador: em nome de quem a conta do Mercado Pago e as notas serão emitidas (CPF, MEI ou CNPJ), qual ferramenta emite (a do próprio Mercado Pago ou outra) e quais dados do comprador precisam ser coletados. *Não confirmei nas páginas do Mercado Pago (acesso bloqueado); validar com o contador e com o suporte deles.*
3. **Conta do Mercado Pago:** criar a aplicação em Developers, pegar as credenciais de teste e de produção e cadastrá-las como segredos no Supabase.
4. **Política de reembolso** (o Código de Defesa do Consumidor dá 7 dias de arrependimento em compra à distância) e **nota fiscal** — a decidir com seu contador ou advogado; o texto final dos Termos depende disso.
5. ~~Dois pontos da seção 5~~ **decididos**: sem folga; cancelar mantém o acesso até o fim do período pago.

## 10. Ordem de construção (depois da aprovação)
migração e funções no banco de teste → funções do Mercado Pago em teste → tela Planos → textos nos 4 idiomas → testes completos → manuais → publicação em uma versão nova, nos quatro destinos.

## Preços e promoção de lançamento (22/12/2026, implementado no código e no banco de TESTE; produção aguarda "pode subir")

Mensal fixo R$ 25,00 (assinatura, sem promoção). Pagamento único:

| Plano | Normal | Lançamento |
|---|---|---|
| Trimestral | R$ 67,50 (-10%) | R$ 52,50 (-30%) |
| Semestral | R$ 120,00 (-20%) | R$ 90,00 (-40%) |
| Anual | R$ 210,00 (-30%) | R$ 150,00 (-50%) |

- `planos.preco_centavos` = preço COBRADO agora (mp-pagar e o webhook só leem ele, não mudaram). `preco_normal_centavos` e `preco_promo_centavos` guardam os dois valores.
- Ligar/desligar sem publicar versão (SQL Editor): `select public.admin_promocao_lancamento(true);` liga, `(false)` volta ao normal. Só service_role/SQL Editor executa.
- A tela Planos risca o preço normal e mostra a faixa "Promoção de lançamento / Por tempo limitado" (vermelho, negrito) quando `preco_centavos < preco_normal_centavos`; o selo "Melhor preço" vai para o plano de maior desconto.
- Pedido aberto vale pelo preço de quando foi criado (15 min): `_mp_confirmar_pagamento` compara com `pagamentos.valor_centavos`, não com o preço atual do plano. Testado: promoção desligada no meio, pedido de R$ 52,50 liberou; valor errado ficou "divergente".
- Migração: `lottoanalytics-backend/supabase/migrations/20261222120000_planos_promocao_lancamento.sql`.

