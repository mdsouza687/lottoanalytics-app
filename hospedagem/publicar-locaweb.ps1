<#
.SYNOPSIS
  Publica o site do LottoAnalytics (pasta publicar-site) na hospedagem da Locaweb por HTTPS, enviando SÓ o que mudou.

.DESCRIPTION
  O FTP da Locaweb não tem criptografia (a senha e os arquivos iriam em texto aberto), então a publicação vai por HTTPS para o
  recebedor /ponte/publicar.php: o script monta pacotes .zip dos arquivos que mudaram e os envia um a um.
  - O segredo de publicação é pedido na hora (não aparece na tela) e vai só na variável de ambiente do processo do curl:
    nunca é gravado em disco, nem aparece na linha de comando ou no histórico.
  - Recusa qualquer endereço que não seja https:// (exceção só para teste em 127.0.0.1, com -Inseguro).
  - Guarda um registro local (.ultimo-envio.json) com o hash de cada arquivo enviado: da segunda vez em diante só vão os que mudaram.
  - Junta os arquivos de configuração do Apache desta pasta (htaccess-*) nos lugares certos do site.

.EXAMPLE
  .\publicar-locaweb.ps1 -SomenteListar     # mostra o que seria enviado (não conecta, não pede segredo)
  .\publicar-locaweb.ps1 -Verificar         # pergunta ao servidor se está pronto (PHP, zip, limites, pasta gravável)
  .\publicar-locaweb.ps1                    # publica o que mudou
  .\publicar-locaweb.ps1 -Tudo              # reenvia tudo, ignorando o registro
  .\publicar-locaweb.ps1 -LimparAntigos     # também apaga do site os arquivos que saíram do projeto (assets antigos)
#>
[CmdletBinding()]
param(
  [string]$Origem = (Join-Path $PSScriptRoot '..\publicar-site'),
  [string]$Url = 'https://lottoanalytics.com.br/ponte/publicar.php',
  [string]$Manifesto = (Join-Path $PSScriptRoot '.ultimo-envio.json'),
  [int]$LimiteMB = 6,                 # tamanho máximo (sem compressão) de cada pacote; o servidor pode pedir menos
  [switch]$SomenteListar,
  [switch]$Verificar,
  [switch]$Tudo,
  [switch]$LimparAntigos,
  [switch]$SemHtaccess,               # não envia os arquivos de regras do Apache (use no 1º envio; depois envie só eles)
  [switch]$Inseguro                   # só para teste local em http://127.0.0.1
)
$ErrorActionPreference = 'Stop'

$curl = Get-Command curl.exe -ErrorAction SilentlyContinue
if (-not $curl) { throw 'curl.exe não encontrado (vem com o Windows 10/11).' }
$curlExe = $curl.Source
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem

if ($Url -notmatch '^https://') {
  if (-not ($Inseguro -and $Url -match '^http://(127\.0\.0\.1|localhost)(:\d+)?/')) {
    throw 'Só envio por https:// (o segredo não pode viajar em texto aberto). Ligue o HTTPS do site no painel da Locaweb.'
  }
}

function Novo-Item($rel, $local) {
  $f = Get-Item -LiteralPath $local
  [pscustomobject]@{ Rel = $rel; Local = $f.FullName; Tam = $f.Length; Sha = (Get-FileHash -Algorithm SHA256 -LiteralPath $f.FullName).Hash }
}
function Esc([string]$s) { $s.Replace('\', '\\').Replace('"', '\"') }

# Roda o curl com um arquivo de configuração TEMPORÁRIO (UTF-8 sem BOM) que NÃO contém o segredo: ele vai só na variável de
# ambiente do processo do curl (lida com "variable = %LA_PUBLICAR_TOKEN"). O arquivo é apagado logo depois.
function Invoke-Curl([string]$config, [string]$token) {
  $arq = Join-Path $env:TEMP ('la-curl-' + [guid]::NewGuid().ToString('N') + '.cfg')
  try {
    [IO.File]::WriteAllText($arq, $config, (New-Object System.Text.UTF8Encoding($false)))
    $psi = New-Object System.Diagnostics.ProcessStartInfo
    $psi.FileName = $curlExe; $psi.Arguments = '--config "' + $arq + '"'
    $psi.UseShellExecute = $false; $psi.CreateNoWindow = $true
    $psi.RedirectStandardOutput = $true; $psi.RedirectStandardError = $true
    $psi.StandardOutputEncoding = [System.Text.Encoding]::UTF8; $psi.StandardErrorEncoding = [System.Text.Encoding]::UTF8
    $psi.EnvironmentVariables['LA_PUBLICAR_TOKEN'] = $token
    $p = [System.Diagnostics.Process]::Start($psi)
    $to = $p.StandardOutput.ReadToEndAsync(); $te = $p.StandardError.ReadToEndAsync()
    $p.WaitForExit()
    $saida = $to.Result.TrimEnd()
    $cod = 0
    $m = [regex]::Match($saida, '(\d{3})\s*$')
    if ($m.Success) { $cod = [int]$m.Groups[1].Value; $saida = $saida.Substring(0, $m.Index).Trim() }
    @{ Corpo = $saida; Http = $cod; Err = $te.Result.Trim() }
  } finally { Remove-Item -LiteralPath $arq -Force -ErrorAction SilentlyContinue }
}
function Ler-Token {
  if ($env:LA_PUBLICAR_TOKEN) { return $env:LA_PUBLICAR_TOKEN }   # já definido nesta sessão (útil em testes); senão pergunta
  $sec = Read-Host 'Segredo de publicação (não aparece na tela)' -AsSecureString
  $bstr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($sec)
  $t = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($bstr)
  [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr)
  if (-not $t) { throw 'Segredo vazio.' }
  $t
}
function Json-Ou-Nulo([string]$txt) { try { $txt | ConvertFrom-Json } catch { $null } }
function Explicar-Falha($r) {
  switch ($r.Http) {
    0   { 'Sem resposta do servidor. Confira a internet, o endereço e se o HTTPS do site já está ligado.' }
    403 { 'Recusado (HTTP 403): segredo errado, ou o recebedor exige HTTPS. Confira o segredo.' }
    404 { 'Não achei o recebedor (HTTP 404). Confira se /ponte/publicar.php foi enviado para a hospedagem.' }
    503 { 'O recebedor ainda está sem segredo configurado (HTTP 503): envie a cópia pronta, não o modelo.' }
    default { 'HTTP ' + $r.Http }
  }
}

# ---------- 1) o que existe ----------
$origemFull = (Resolve-Path -LiteralPath $Origem).Path.TrimEnd('\')
$itens = @()
# (o arquivo _headers é do Netlify; no Apache vale o .htaccess. A pasta ponte/ nunca vai por aqui.)
Get-ChildItem -LiteralPath $origemFull -Recurse -File |
  Where-Object { $_.Extension -ne '.map' -and $_.Name -notin @('Thumbs.db', '.DS_Store', '_headers') } |
  ForEach-Object {
    $rel = $_.FullName.Substring($origemFull.Length + 1).Replace('\', '/')
    if (-not $rel.StartsWith('ponte/')) { $itens += Novo-Item $rel $_.FullName }
  }
if (-not $SemHtaccess) {
  foreach ($e in @(@('htaccess-raiz', '.htaccess'), @('htaccess-assets', 'assets/.htaccess'), @('htaccess-icons', 'icons/.htaccess'))) {
    $p = Join-Path $PSScriptRoot $e[0]
    if (Test-Path -LiteralPath $p) { $itens += Novo-Item $e[1] $p }
  }
}

# ---------- 2) o que mudou ----------
$ja = @{}
if ((Test-Path -LiteralPath $Manifesto) -and -not $Tudo) {
  (Get-Content -LiteralPath $Manifesto -Raw | ConvertFrom-Json).PSObject.Properties | ForEach-Object { $ja[$_.Name] = $_.Value }
}
$pendentes = @($itens | Where-Object { $ja[$_.Rel] -ne $_.Sha })
$relAtuais = @{}; foreach ($it in $itens) { $relAtuais[$it.Rel] = $true }
$antigos = @($ja.Keys | Where-Object { -not $relAtuais.ContainsKey($_) })
$mb = [math]::Round((($pendentes | Measure-Object Tam -Sum).Sum) / 1MB, 1)
Write-Host ("Arquivos no site: {0} | a enviar: {1} ({2} MB) | antigos no servidor: {3}" -f $itens.Count, $pendentes.Count, $mb, $antigos.Count)
if ($SomenteListar) {
  $pendentes | Select-Object -First 15 | ForEach-Object { Write-Host ('  ' + $_.Rel) }
  if ($pendentes.Count -gt 15) { Write-Host ('  ... e mais ' + ($pendentes.Count - 15)) }
  if ($antigos.Count -gt 0) { Write-Host ('Antigos (saem com -LimparAntigos): ' + (($antigos | Select-Object -First 5) -join ', ')) }
  Write-Host 'Somente listar: nada foi enviado.'
  return
}

# ---------- 3) verificação do servidor ----------
$token = Ler-Token
$cfgPing = "variable = %LA_PUBLICAR_TOKEN`nsilent`nshow-error`nconnect-timeout = 30`nmax-time = 60`n" +
  'expand-header = "X-Publicar-Token: {{LA_PUBLICAR_TOKEN}}"' + "`n" + 'url = "' + $Url + '?ping=1"' + "`n" + 'write-out = "\n%{http_code}"' + "`n"
$rp = Invoke-Curl $cfgPing $token
$info = Json-Ou-Nulo $rp.Corpo
if ($rp.Http -ne 200 -or -not $info -or -not $info.ok) { Write-Host ('Servidor: ' + (Explicar-Falha $rp)); if ($rp.Err) { Write-Host ('  ' + $rp.Err) }; return }
Write-Host ("Servidor OK: PHP {0}, zip {1}, pasta gravável {2}, limite por envio {3}" -f $info.php, $info.zip, $info.raiz_gravavel, $info.upload_max)
if ($Verificar) { return }
if (-not $info.zip -or -not $info.raiz_gravavel) { Write-Host 'O servidor não está pronto (sem zip ou pasta sem permissão). Nada foi enviado.'; return }
if ($pendentes.Count -eq 0 -and -not ($LimparAntigos -and $antigos.Count -gt 0)) { Write-Host 'Nada mudou desde o último envio.'; return }

# ---------- 4) pacotes e envio ----------
$limite = [int64]$LimiteMB * 1MB
if ($info.bytes_max -gt 0) { $limite = [math]::Min($limite, [int64]([double]$info.bytes_max * 0.8)) }
$pacotes = New-Object System.Collections.ArrayList
$atual = @(); $soma = 0
foreach ($it in ($pendentes | Sort-Object Tam)) {
  if ($atual.Count -gt 0 -and ($soma + $it.Tam) -gt $limite) { [void]$pacotes.Add($atual); $atual = @(); $soma = 0 }
  $atual += $it; $soma += $it.Tam
}
if ($atual.Count -gt 0) { [void]$pacotes.Add($atual) }
if ($pacotes.Count -eq 0 -and $LimparAntigos -and $antigos.Count -gt 0) { [void]$pacotes.Add(@()) }

$okTotal = 0; $falhas = @(); $apagadosTotal = 0; $erros = @(); $numero = 0
foreach ($pac in $pacotes) {
  $numero++
  $zipPath = Join-Path $env:TEMP ('la-pacote-' + [guid]::NewGuid().ToString('N') + '.zip')
  $fs = $null; $za = $null
  try {
    $fs = [IO.File]::Open($zipPath, [IO.FileMode]::Create)
    $za = New-Object IO.Compression.ZipArchive($fs, [IO.Compression.ZipArchiveMode]::Create, $false, (New-Object System.Text.UTF8Encoding($false)))
    foreach ($it in $pac) {
      $entrada = $za.CreateEntry($it.Rel, [IO.Compression.CompressionLevel]::Optimal)
      $es = $entrada.Open(); $src = [IO.File]::OpenRead($it.Local)
      try { $src.CopyTo($es) } finally { $src.Dispose(); $es.Dispose() }
    }
    $za.Dispose(); $fs.Dispose()
    $apagar = ''
    if ($LimparAntigos -and $numero -eq 1) { $apagar = ($antigos -join "`n") }
    $cfg = "variable = %LA_PUBLICAR_TOKEN`nsilent`nshow-error`nconnect-timeout = 30`nmax-time = 600`n" +
      'expand-header = "X-Publicar-Token: {{LA_PUBLICAR_TOKEN}}"' + "`n" +
      'form = "z=@' + (Esc ($zipPath -replace '\\', '/')) + ';type=application/zip"' + "`n" +
      $(if ($apagar) { 'form-string = "apagar=' + (Esc $apagar).Replace("`n", '\n') + '"' + "`n" } else { '' }) +
      'url = "' + $Url + '"' + "`n" + 'write-out = "\n%{http_code}"' + "`n"
    $r = Invoke-Curl $cfg $token
    $resp = Json-Ou-Nulo $r.Corpo
    if ($r.Http -eq 200 -and $resp) {
      $falhouNomes = @($resp.falhou)
      foreach ($it in $pac) { if ($falhouNomes -notcontains $it.Rel) { $ja[$it.Rel] = $it.Sha; $okTotal++ } else { $falhas += $it.Rel } }
      $apagadosTotal += [int]$resp.apagados
      if ($LimparAntigos -and $numero -eq 1) { foreach ($a in $antigos) { [void]$ja.Remove($a) } }
      if (@($resp.recusados).Count -gt 0) { $erros += ('Recusados pelo servidor: ' + ((@($resp.recusados) | Select-Object -First 3) -join ', ')) }
    } else {
      $falhas += @($pac | ForEach-Object { $_.Rel })
      $erros += ('Pacote ' + $numero + ': ' + (Explicar-Falha $r) + $(if ($r.Err) { ' | ' + $r.Err } else { '' }))
    }
    ($ja | ConvertTo-Json) | Set-Content -LiteralPath $Manifesto -Encoding UTF8
    Write-Host ("  pacote {0}/{1}: {2} arquivos | total enviado: {3}/{4}" -f $numero, $pacotes.Count, $pac.Count, $okTotal, $pendentes.Count)
  } finally {
    if ($za) { try { $za.Dispose() } catch {} }
    if ($fs) { try { $fs.Dispose() } catch {} }
    Remove-Item -LiteralPath $zipPath -Force -ErrorAction SilentlyContinue
  }
  if ($erros.Count -gt 0 -and $okTotal -eq 0) { Write-Host 'Primeiro pacote falhou por inteiro: parando.'; break }
}
$token = $null

# ---------- 5) resultado ----------
Write-Host ''
Write-Host ("Enviados: {0} de {1}" -f $okTotal, $pendentes.Count)
if ($LimparAntigos) { Write-Host ("Apagados no servidor: {0}" -f $apagadosTotal) }
if ($falhas.Count -gt 0) {
  Write-Host ("Sem confirmação: {0} (rode de novo: só eles serão reenviados)" -f $falhas.Count)
  $falhas | Select-Object -First 10 | ForEach-Object { Write-Host ('  ' + $_) }
}
$erros | Select-Object -Unique | Select-Object -First 5 | ForEach-Object { Write-Host ('  ' + $_) }
if ($okTotal -gt 0 -and $falhas.Count -eq 0) {
  Write-Host 'Conferir no ar (cache e compressão):'
  Write-Host '  curl.exe -sI https://lottoanalytics.com.br/sw.js | findstr /i "cache-control content-type"'
}
