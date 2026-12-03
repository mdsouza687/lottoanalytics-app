# Baixa o instalador MAIS RECENTE do LottoAnalytics (GitHub Releases) para a pasta de backup
# e apaga os instaladores antigos dessa pasta. Nao mexe em nenhum outro arquivo da pasta.
#
# Uso: duplo clique em baixar-instalador.bat (ou: powershell -File baixar-instalador.ps1)
# Outra pasta: powershell -File baixar-instalador.ps1 -Pasta "D:\Backup\LottoAnalytics"
param(
  [string]$Pasta = (Join-Path $env:USERPROFILE 'Downloads\LottoAnalytics Instalador')
)

$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'   # sem a barra do Invoke-WebRequest, que deixa o download muito mais lento
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
$repo = 'mdsouza687/lottoanalytics-app'

try {
  Write-Host 'Consultando a versao mais recente no GitHub...'
  $rel = Invoke-RestMethod -Uri "https://api.github.com/repos/$repo/releases/latest" -Headers @{ 'User-Agent' = 'LottoAnalytics-Backup' }
  $versao = $rel.tag_name
  $arquivos = @($rel.assets | Where-Object { $_.name -match '^LottoAnalytics-Setup-.*\.exe(\.blockmap)?$' -or $_.name -eq 'latest.yml' })
  if (-not ($arquivos | Where-Object { $_.name -like '*.exe' })) { throw "O release $versao nao tem o instalador (.exe)." }
  if (-not ($arquivos | Where-Object { $_.name -eq 'latest.yml' })) { throw "O release $versao nao tem o latest.yml." }

  if (-not (Test-Path -LiteralPath $Pasta)) { New-Item -ItemType Directory -Path $Pasta -Force | Out-Null }

  # Ja esta tudo atualizado? (mesmos nomes e tamanhos)
  $emDia = $true
  foreach ($a in $arquivos) {
    $f = Join-Path $Pasta $a.name
    if (-not (Test-Path -LiteralPath $f) -or (Get-Item -LiteralPath $f).Length -ne $a.size) { $emDia = $false }
  }
  $antigos = @(Get-ChildItem -LiteralPath $Pasta -File | Where-Object {
      ($_.Name -like 'LottoAnalytics-Setup-*' -or $_.Name -eq 'latest.yml') -and ($arquivos.name -notcontains $_.Name) })
  if ($emDia -and $antigos.Count -eq 0) {
    Write-Host "A pasta ja esta na versao mais recente ($versao). Nada a fazer."
    exit 0
  }

  # Baixa tudo para arquivos temporarios e confere o tamanho ANTES de apagar qualquer coisa
  $temporarios = @()
  foreach ($a in $arquivos) {
    $tmp = Join-Path $Pasta ('.baixando_' + $a.name)
    Write-Host ("Baixando {0} ({1:N1} MB)..." -f $a.name, ($a.size / 1MB))
    Invoke-WebRequest -Uri $a.browser_download_url -OutFile $tmp -UseBasicParsing
    if ((Get-Item -LiteralPath $tmp).Length -ne $a.size) { throw "Download incompleto de $($a.name). Tente de novo." }
    $temporarios += [pscustomobject]@{ Tmp = $tmp; Final = (Join-Path $Pasta $a.name) }
  }

  # Deu tudo certo: remove os instaladores antigos e coloca os novos
  foreach ($o in $antigos) { Remove-Item -LiteralPath $o.FullName -Force; Write-Host "Removido: $($o.Name)" }
  foreach ($t in $temporarios) { Move-Item -LiteralPath $t.Tmp -Destination $t.Final -Force }

  Write-Host ''
  Write-Host "Pronto! Versao $versao salva em: $Pasta"
  exit 0
}
catch {
  Write-Host ''
  Write-Host "ERRO: $($_.Exception.Message)" -ForegroundColor Red
  # limpa temporarios de uma tentativa que falhou
  if (Test-Path -LiteralPath $Pasta) { Get-ChildItem -LiteralPath $Pasta -Filter '.baixando_*' -Force -ErrorAction SilentlyContinue | Remove-Item -Force -ErrorAction SilentlyContinue }
  exit 1
}
