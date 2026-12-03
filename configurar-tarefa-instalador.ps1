# Cria (uma vez) a tarefa agendada do Windows que mantem a pasta de backup do instalador SEMPRE na versao mais recente.
# A tarefa roda baixar-instalador.ps1 ao entrar no Windows e a cada 30 minutos. Se a pasta ja esta em dia, nao faz nada.
# Uso: powershell -ExecutionPolicy Bypass -File configurar-tarefa-instalador.ps1
# Remover: Unregister-ScheduledTask -TaskName 'LottoAnalytics - Instalador de backup' -Confirm:$false
$nome = 'LottoAnalytics - Instalador de backup'
$script = Join-Path $PSScriptRoot 'baixar-instalador.ps1'
if (-not (Test-Path -LiteralPath $script)) { Write-Host "Nao achei $script" -ForegroundColor Red; exit 1 }

$acao = New-ScheduledTaskAction -Execute 'powershell.exe' -Argument ('-NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File "{0}"' -f $script)
$t1 = New-ScheduledTaskTrigger -AtLogOn -User $env:USERNAME
$t2 = New-ScheduledTaskTrigger -Once -At (Get-Date).AddMinutes(2) -RepetitionInterval (New-TimeSpan -Minutes 30)
$cfg = New-ScheduledTaskSettingsSet -StartWhenAvailable -RunOnlyIfNetworkAvailable -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -ExecutionTimeLimit (New-TimeSpan -Minutes 15) -MultipleInstances IgnoreNew
$prin = New-ScheduledTaskPrincipal -UserId $env:USERNAME -LogonType Interactive -RunLevel Limited
Register-ScheduledTask -TaskName $nome -Action $acao -Trigger @($t1, $t2) -Settings $cfg -Principal $prin `
  -Description 'Mantem a pasta Downloads\LottoAnalytics Instalador com o instalador da versao mais recente (baixar-instalador.ps1).' -Force | Out-Null

Get-ScheduledTask -TaskName $nome | Select-Object TaskName, State | Format-List
Write-Host "Pronto. A pasta de backup vai se atualizar sozinha (ao entrar no Windows e a cada 30 minutos)."
