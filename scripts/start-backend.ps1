<#
Khởi động backend UniShare (Spring Boot, cổng 8080, MySQL).
- Nếu backend đã chạy sẵn: báo và thoát, tránh khởi động trùng.
- Mặc định chạy nền, log ghi vào logs\backend.log.
- Dùng -Foreground để chạy trực tiếp trong terminal hiện tại.
#>
param(
  [int]$Port = 8080,
  [switch]$Foreground
)

$ErrorActionPreference = 'Stop'

$projectRoot = Split-Path -Parent $PSScriptRoot
Set-Location $projectRoot

function Test-UniShareBackend {
  try {
    $response = Invoke-WebRequest `
      -Uri "http://127.0.0.1:$Port/api/categories" `
      -UseBasicParsing `
      -TimeoutSec 2 `
      -ErrorAction Stop
    return $response.StatusCode -eq 200
  } catch {
    $statusCode = $null
    if ($_.Exception.Response) {
      try { $statusCode = [int]$_.Exception.Response.StatusCode } catch { }
    }
    # 401 Unauthenticated là phản hồi hợp lệ của backend đang chạy.
    return $statusCode -in @(200, 401)
  }
}

if (Test-UniShareBackend) {
  Write-Host "Backend UniShare đã chạy tại http://localhost:$Port (không khởi động trùng)."
  exit 0
}

$listener = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue |
  Select-Object -First 1

if ($listener) {
  $owner = Get-Process -Id $listener.OwningProcess -ErrorAction SilentlyContinue
  $ownerName = if ($owner) { $owner.ProcessName } else { 'không xác định' }
  Write-Error "Cổng $Port đang bị chiếm bởi PID $($listener.OwningProcess) ($ownerName) nhưng chưa phản hồi đúng API UniShare. Hãy kiểm tra tiến trình này trước khi khởi động lại."
  exit 1
}

$mvn = $env:UNISHARE_MVN
if (-not $mvn -and (Test-Path 'D:\hust\web\tools\apache-maven-3.9.9\bin\mvn.cmd')) {
  $mvn = 'D:\hust\web\tools\apache-maven-3.9.9\bin\mvn.cmd'
}
if (-not $mvn) {
  $mvnCommand = Get-Command mvn.cmd -ErrorAction SilentlyContinue
  if (-not $mvnCommand) {
    $mvnCommand = Get-Command mvn -ErrorAction SilentlyContinue
  }
  if ($mvnCommand) {
    $mvn = $mvnCommand.Source
  } else {
    Write-Error 'Không tìm thấy Maven. Cài Maven hoặc đặt biến UNISHARE_MVN trỏ tới mvn.cmd.'
    exit 1
  }
}
if (-not (Test-Path $mvn)) {
  Write-Error "Không tìm thấy Maven tại: $mvn"
  exit 1
}

if ($Foreground) {
  & $mvn -B -DskipTests spring-boot:run
  exit $LASTEXITCODE
}

$logDir = Join-Path $projectRoot 'logs'
New-Item -ItemType Directory -Force -Path $logDir | Out-Null
$logFile = Join-Path $logDir 'backend.log'

# Ghi log qua cmd để gộp cả stdout/stderr và tách tiến trình khỏi cửa sổ terminal.
$commandLine = "`"$mvn`" -B -DskipTests spring-boot:run > `"$logFile`" 2>&1"
$launcher = Start-Process `
  -FilePath 'cmd.exe' `
  -ArgumentList @('/d', '/s', '/c', "`"$commandLine`"") `
  -WorkingDirectory $projectRoot `
  -WindowStyle Hidden `
  -PassThru

Set-Content -Path (Join-Path $logDir 'backend.pid') -Value $launcher.Id -Encoding ASCII
Write-Host "Đang khởi động backend UniShare (launcher PID $($launcher.Id))..."

for ($i = 0; $i -lt 60; $i++) {
  Start-Sleep -Seconds 1
  if (Test-UniShareBackend) {
    Write-Host "Backend đã sẵn sàng tại http://localhost:$Port"
    Write-Host "Log: $logFile"
    exit 0
  }
  if ($launcher.HasExited) {
    Write-Host "Tiến trình khởi động đã thoát trước khi backend sẵn sàng. 30 dòng log cuối:"
    Get-Content $logFile -Tail 30 -ErrorAction SilentlyContinue
    exit 1
  }
}

Write-Host "Backend chưa sẵn sàng sau 60 giây. 30 dòng log cuối:"
Get-Content $logFile -Tail 30 -ErrorAction SilentlyContinue
exit 1
