$ErrorActionPreference = "Stop"

$taskName = "Futmondo-Bot-Daily"
$nodePath = (Get-Command node.exe -ErrorAction Stop).Source
$userName = [System.Security.Principal.WindowsIdentity]::GetCurrent().Name
$action = New-ScheduledTaskAction `
    -Execute $nodePath `
    -Argument "--use-system-ca --env-file=.env bot.js" `
    -WorkingDirectory $PSScriptRoot
$trigger = New-ScheduledTaskTrigger -Daily -At "08:00"
$principal = New-ScheduledTaskPrincipal `
    -UserId $userName `
    -LogonType Interactive `
    -RunLevel Limited
$settings = New-ScheduledTaskSettingsSet -StartWhenAvailable

Register-ScheduledTask `
    -TaskName $taskName `
    -Action $action `
    -Trigger $trigger `
    -Principal $principal `
    -Settings $settings `
    -Description "Envía el informe diario de mercado Futmondo Social por Telegram." `
    -Force | Out-Null

Write-Output "Tarea '$taskName' instalada para ejecutarse diariamente a las 08:00, cuando tu sesión de Windows esté iniciada."
