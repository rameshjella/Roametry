Param(
    [string]$BindHost = "127.0.0.1",
    [int]$BackendPort = 8000,
    [int]$FrontendPort = 5173,
    [switch]$BackendOnly,
    [switch]$FrontendOnly,
    [switch]$NoWait,
    [switch]$ProbeOnly
)

$ErrorActionPreference = "Stop"

if ($BackendOnly -and $FrontendOnly) {
    throw "Use only one of -BackendOnly or -FrontendOnly."
}

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$frontendPath = Join-Path $root "frontend"

if (-not (Test-Path $frontendPath)) {
    throw "Frontend directory not found at $frontendPath"
}

function Test-CommandAvailable {
    Param([string]$Name)

    if (-not (Get-Command $Name -ErrorAction SilentlyContinue)) {
        throw "Required command not found: $Name"
    }
}

function Wait-Url {
    Param(
        [string]$Url,
        [int]$MaxSeconds = 30
    )

    $start = Get-Date
    while (((Get-Date) - $start).TotalSeconds -lt $MaxSeconds) {
        try {
            $response = Invoke-WebRequest -UseBasicParsing -TimeoutSec 2 $Url
            if ($response.StatusCode -ge 200 -and $response.StatusCode -lt 500) {
                return $true
            }
        } catch {
            Start-Sleep -Milliseconds 500
        }
    }

    return $false
}

function Stop-ProcessTree {
    Param([int]$ProcessId)

    try {
        Start-Process -FilePath "taskkill.exe" -ArgumentList @("/PID", "$ProcessId", "/T", "/F") -NoNewWindow -Wait | Out-Null
    } catch {
        Stop-Process -Id $ProcessId -Force -ErrorAction SilentlyContinue
    }
}

Test-CommandAvailable -Name "python"
if (-not $BackendOnly) {
    Test-CommandAvailable -Name "npm"
}

$backendProcess = $null
$frontendProcess = $null

try {
    if (-not $FrontendOnly) {
        $backendArgs = @(
            "-m", "uvicorn", "app.main:app",
            "--host", $BindHost,
            "--port", $BackendPort,
            "--reload"
        )

        $backendProcess = Start-Process -FilePath "python" -ArgumentList $backendArgs -WorkingDirectory $root -PassThru -NoNewWindow
        Write-Host "Backend started (PID: $($backendProcess.Id)) at http://$BindHost`:$BackendPort"

        if (-not $NoWait) {
            if (-not (Wait-Url -Url "http://$BindHost`:$BackendPort/health" -MaxSeconds 30)) {
                throw "Backend health check failed at http://$BindHost`:$BackendPort/health"
            }
        }
    }

    if (-not $BackendOnly) {
        $frontendArgs = @(
            "run", "dev", "--",
            "--host", $BindHost,
            "--port", $FrontendPort,
            "--strictPort"
        )

        $frontendProcess = Start-Process -FilePath "npm.cmd" -ArgumentList $frontendArgs -WorkingDirectory $frontendPath -PassThru -NoNewWindow
        Write-Host "Frontend started (PID: $($frontendProcess.Id)) at http://$BindHost`:$FrontendPort"

        if (-not $NoWait) {
            if (-not (Wait-Url -Url "http://$BindHost`:$FrontendPort/" -MaxSeconds 45)) {
                throw "Frontend check failed at http://$BindHost`:$FrontendPort/"
            }
        }
    }

    if ($ProbeOnly) {
        Write-Host "Probe checks passed. Exiting after verification."
        return
    }

    Write-Host ""
    Write-Host "Roametry is running. Press Ctrl+C in this window to stop started processes."

    while ($true) {
        Start-Sleep -Seconds 1

        if ($backendProcess -and $backendProcess.HasExited) {
            throw "Backend process exited unexpectedly with code $($backendProcess.ExitCode)."
        }

        if ($frontendProcess -and $frontendProcess.HasExited) {
            throw "Frontend process exited unexpectedly with code $($frontendProcess.ExitCode)."
        }
    }
}
finally {
    if ($frontendProcess -and -not $frontendProcess.HasExited) {
        Stop-ProcessTree -ProcessId $frontendProcess.Id
        Write-Host "Stopped frontend process ($($frontendProcess.Id))."
    }

    if ($backendProcess -and -not $backendProcess.HasExited) {
        Stop-ProcessTree -ProcessId $backendProcess.Id
        Write-Host "Stopped backend process ($($backendProcess.Id))."
    }
}

