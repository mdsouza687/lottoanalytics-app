# E-mails do Supabase por idioma (LottoAnalytics)

O Supabase guarda UM modelo por tipo de e-mail, mas o modelo pode escolher o texto pelo idioma que o app grava
na conta de cada pessoa (campo "idioma"). Os modelos abaixo já fazem isso para os 5 idiomas do app:
português (pt-BR), inglês (en-US e en-GB), espanhol (es-ES) e italiano (it-IT).

Quem ainda não tem o idioma gravado (contas antigas, até o próximo login) recebe o e-mail com o português
no topo e as outras três línguas logo abaixo do botão. O assunto também sai nas quatro línguas.

## Arquivos (abra no Bloco de Notas, selecione tudo com Ctrl+A e copie com Ctrl+C)

Para o e-mail "Confirm signup" (confirmação do cadastro):
- Assunto:  email-assunto-confirmar-cadastro.txt
- Conteúdo: email-confirmar-cadastro.html

Para o e-mail "Reset password" (troca de senha):
- Assunto:  email-assunto-trocar-senha.txt
- Conteúdo: email-trocar-senha.html

Pasta: C:\Users\mario\Documents\lottoanalytics-v7\hospedagem\

## Como colar

Supabase › projeto de produção › Authentication › Emails › Templates › abra o modelo.
1. Campo "Subject": apague tudo e cole o conteúdo do arquivo .txt.
2. Conteúdo (aba "Source"): apague tudo e cole o conteúdo do arquivo .html.
3. Clique em Save changes.
Repita para o segundo modelo. Os outros quatro modelos o app não usa.

Atenção: cole o texto COMPLETO, inclusive a primeira linha, que começa com {{ $l := "multi" }}. É ela que escolhe o idioma.
As expressões entre chaves duplas ({{ ... }}) são do Supabase: não as altere.

## Como testar

No app, em https://lottoanalytics.com.br, toque em "Esqueci minha senha", escreva o e-mail de uma conta sua e confira
o e-mail recebido (remetente LottoAnalytics <suporte@lottoanalytics.com.br>). Depois crie uma conta nova com outro e-mail seu
e confira o e-mail de confirmação. Se o e-mail não chegar, o modelo pode ter ficado com algum erro de colagem: me avise com o
texto que aparecer em Authentication › Logs.
