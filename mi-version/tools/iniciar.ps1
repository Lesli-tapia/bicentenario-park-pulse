param([switch]$Abrir)
$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path -Parent $PSScriptRoot
$nodePath = Join-Path $projectRoot '.tools\node.exe'
$serverPath = Join-Path $projectRoot 'tools\dev-server.mjs'
$address = 'http://127.0.0.1:8080/'
function Test-App {
    try {
        $response = Invoke-WebRequest ($address + 'events.js') -UseBasicParsing -TimeoutSec 3
        return ($response.StatusCode -eq 200 -and $response.Content -match 'proyecto-3')
    } catch { return $false }
}
try {
    if (-not (Test-App)) {
        if (-not (Test-Path -LiteralPath $nodePath)) { throw 'No se encuentra .tools\node.exe dentro del proyecto.' }
        Start-Process -FilePath $nodePath -ArgumentList ('"' + $serverPath + '"') -WorkingDirectory $projectRoot -WindowStyle Hidden -RedirectStandardOutput (Join-Path $projectRoot '.tools\servidor.log') -RedirectStandardError (Join-Path $projectRoot '.tools\servidor-error.log')
        for ($attempt = 0; $attempt -lt 15; $attempt++) {
            Start-Sleep -Milliseconds 400
            if (Test-App) { break }
        }
        if (-not (Test-App)) { throw 'El servidor no pudo iniciarse. Revise .tools\servidor-error.log; el puerto 8080 puede estar ocupado.' }
    }
    Write-Host ('Aplicacion disponible: ' + $address)
    if ($Abrir) { Start-Process $address }
} catch {
    Write-Host $_.Exception.Message -ForegroundColor Red
    exit 1
}

