Param(
    [string]$BackendUrl = "http://127.0.0.1:8000",
    [switch]$StartBackend,
    [string]$BackendHost = "127.0.0.1",
    [int]$BackendPort = 8000
)

$ErrorActionPreference = "Stop"

$root = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
$frontendPath = Join-Path $root "frontend"

if (-not (Test-Path $frontendPath)) {
    Write-Host "Local E2E failed: frontend directory not found at $frontendPath" -ForegroundColor Red
    exit 1
}

function Test-BackendHealth {
    Param([string]$Url)

    try {
        $response = Invoke-WebRequest -UseBasicParsing -TimeoutSec 2 "$Url/health"
        return $response.StatusCode -eq 200
    } catch {
        return $false
    }
}

function Wait-BackendHealth {
    Param(
        [string]$Url,
        [int]$MaxSeconds = 30
    )

    $start = Get-Date
    while (((Get-Date) - $start).TotalSeconds -lt $MaxSeconds) {
        if (Test-BackendHealth -Url $Url) {
            return $true
        }
        Start-Sleep -Milliseconds 500
    }

    return $false
}

$startedBackend = $null

try {
    if (-not (Test-BackendHealth -Url $BackendUrl)) {
        if (-not $StartBackend) {
            throw "Backend is unreachable at $BackendUrl/health. Start it first or rerun with -StartBackend."
        }

        $backendArgs = @(
            "-m", "uvicorn", "app.main:app",
            "--host", $BackendHost,
            "--port", $BackendPort
        )

        $startedBackend = Start-Process -FilePath "python" -ArgumentList $backendArgs -WorkingDirectory $root -PassThru -NoNewWindow
        Write-Host "Started backend (PID: $($startedBackend.Id)) for local E2E at $BackendUrl"

        if (-not (Wait-BackendHealth -Url $BackendUrl -MaxSeconds 45)) {
            throw "Backend startup failed health check at $BackendUrl/health"
        }
    }

    $env:ROAMETRY_RUN_LOCAL_E2E = "true"
    $env:ROAMETRY_E2E_BACKEND_URL = $BackendUrl

    Write-Host "Running live local E2E against $BackendUrl"
    & npm.cmd run test:e2e:local --prefix $frontendPath
    if ($LASTEXITCODE -ne 0) {
        exit $LASTEXITCODE
    }
}
catch {
    $message = if ($_.Exception -and $_.Exception.Message) {
        $_.Exception.Message
    }
    else {
        "Unexpected local E2E failure."
    }
    Write-Host "Local E2E failed: $message" -ForegroundColor Red
    exit 1
}
finally {
    if ($startedBackend -and -not $startedBackend.HasExited) {
        Stop-Process -Id $startedBackend.Id -Force -ErrorAction SilentlyContinue
        Write-Host "Stopped backend process ($($startedBackend.Id))."
    }
}

