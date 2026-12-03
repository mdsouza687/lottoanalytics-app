# LottoAnalytics Desktop (lottoanalytics-app)

App Electron para Windows (Desktop Gestor). Branch de produção: `main`.

## Como uma mudança chega à produção

Automático via GitHub Actions (`.github/workflows/release-desktop.yml`):

1. Alterar o código e subir a `"version"` em `package.json`.
2. Commit + push no `main`. O workflow só dispara quando o `package.json` muda.
3. O workflow gera o instalador, publica o release `vX.Y.Z` e só depois apaga releases/tags antigos.
4. O app instalado lê o `latest.yml` do release mais recente e se atualiza ao ser fechado e aberto.

Sem subir a versão no `package.json`, **nada chega aos usuários**, mesmo com push.

## Versão alinhada com o celular

Desktop e celular (`lottoanalytics-participante`) andam na mesma versão (6.1.1 -> 6.1.2 ...).
Ao subir a versão aqui, subir a do celular também (novidades nos 4 idiomas + manuais).
Os manuais ficam em `manual/gestor` e `manual/participante` e devem citar a versão nova.

## Backup do instalador (último passo de toda versão nova)

Só quando a versão sobe, e só depois de o release aparecer na aba Releases: em sessão **local** (no computador do usuário),
rodar `baixar-instalador.ps1` para atualizar `C:\Users\mario\Downloads\LottoAnalytics Instalador` (3 arquivos da versão nova:
`.exe`, `.exe.blockmap`, `latest.yml`; apaga só os antigos; não mexe nos PNGs de ícone) e conferir os tamanhos contra o release.
Não existe atualização automática/agendada da pasta: ela só muda quando uma versão sobe. Em sessão na nuvem o disco do
usuário não é acessível: avisar que o backup ficou pendente.

## Antes de dizer que "está no ar"

- `git status` limpo e `git log origin/main..HEAD` vazio (nada só local).
- Aba Releases do GitHub mostra a versão nova (instalador + `latest.yml`).
- Se o workflow falhou, os releases antigos continuam valendo: avisar o usuário.

## Ao terminar uma tarefa

Dizer ao usuário, por repositório: o que mudou, se está commitado, se está publicado e como foi conferido.
Não commitar nem dar push sem o usuário pedir.

## Repositórios relacionados (pasta `Documents`)

- `lottoanalytics-participante`: app do celular (deploy manual no Netlify).
- `lottoanalytics-backend`: Supabase (funções e migrations; deploy manual).
- `lottoanalytics-manuais-tools`: ferramentas dos manuais (não é repositório git).

## Onde trabalhar

Tudo deve ser feito em sessão **Local** no computador do usuário (ACER-MARIO, Windows): código, versão, commit, push, deploy e backup do instalador.
Se a sessão for na nuvem (Linux, sem acesso a `C:\\Users\\mario`), parar no início e avisar para abrir uma sessão Local; não seguir com a tarefa na nuvem.
