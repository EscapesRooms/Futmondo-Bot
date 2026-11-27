$ErrorActionPreference = "Stop"

$taskName = "Futmondo-Bot-Daily"
$probabilityTaskName = "Futmondo-Bot-Lineup-Probabilities"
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

$probabilityAction = New-ScheduledTaskAction `
    -Execute $nodePath `
    -Argument "--use-system-ca --env-file=.env send-probabilities.js" `
    -WorkingDirectory $PSScriptRoot
$probabilityTriggers = @(
    (New-ScheduledTaskTrigger -Weekly -DaysOfWeek Friday -At "19:30"),
    (New-ScheduledTaskTrigger -Weekly -DaysOfWeek Friday -At "20:15")
)

Register-ScheduledTask `
    -TaskName $probabilityTaskName `
    -Action $probabilityAction `
    -Trigger $probabilityTriggers `
    -Principal $principal `
    -Settings $settings `
    -Description "Envía las probabilidades de titularidad de FútbolFantasy los viernes." `
    -Force | Out-Null

Write-Output "Tarea '$taskName' instalada para ejecutarse diariamente a las 08:00, cuando tu sesión de Windows esté iniciada."
Write-Output "Tarea '$probabilityTaskName' instalada para enviar el informe los viernes a las 19:30 y 20:15."
