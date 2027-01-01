param(
  [switch]$DryRun
)

$ErrorActionPreference = 'Stop'
$appDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$dataDir = Join-Path $appDir 'data'
$logFile = Join-Path $dataDir 'launcher.log'
if (-not (Test-Path $dataDir)) {
  New-Item -ItemType Directory -Force -Path $dataDir | Out-Null
}

function Write-Log($msg) {
  $ts = (Get-Date).ToString('yyyy-MM-dd HH:mm:ss')
  Add-Content -Path $logFile -Value "[$ts] $msg" -Encoding UTF8
}

function Test-PortOpen($hostName, $port) {
  try {
    $client = New-Object System.Net.Sockets.TcpClient
    $iar = $client.BeginConnect($hostName, $port, $null, $null)
    $ok = $iar.AsyncWaitHandle.WaitOne(350, $false)
    if ($ok -and $client.Connected) {
      $client.EndConnect($iar)
      $client.Close()
      return $true
    }
    $client.Close()
    return $false
  } catch {
    return $false
  }
}

function Find-Node {
  $cmd = Get-Command node -ErrorAction SilentlyContinue
  if ($cmd) { return $cmd.Source }
  $candidates = @(
    (Join-Path $env:ProgramFiles 'nodejs\node.exe'),
    (Join-Path ${env:ProgramFiles(x86)} 'nodejs\node.exe')
  )
  foreach ($p in $candidates) {
    if ($p -and (Test-Path $p)) { return $p }
  }
  return $null
}

function Find-Browser {
  $candidates = @(
    (Join-Path ${env:ProgramFiles(x86)} 'Microsoft\Edge\Application\msedge.exe'),
    (Join-Path $env:ProgramFiles 'Microsoft\Edge\Application\msedge.exe'),
    (Join-Path $env:ProgramFiles 'Google\Chrome\Application\chrome.exe'),
    (Join-Path ${env:ProgramFiles(x86)} 'Google\Chrome\Application\chrome.exe'),
    (Join-Path $env:LOCALAPPDATA 'Google\Chrome\Application\chrome.exe')
  )
  foreach ($p in $candidates) {
    if ($p -and (Test-Path $p)) { return $p }
  }
  return $null
}

try {
  $port = 3035
  $appUrl = "http://127.0.0.1:$port"
  $serverJs = Join-Path $appDir 'server.js'
  $isRunning = Test-PortOpen '127.0.0.1' $port

  if (-not $isRunning) {
    $nodeExe = Find-Node
    if ($nodeExe) {
      Write-Log "Starting server with $nodeExe"
      Start-Process -FilePath $nodeExe -ArgumentList "`"$serverJs`"" -WorkingDirectory $appDir -WindowStyle Hidden
      for ($i = 0; $i -lt 30; $i++) {
        Start-Sleep -Milliseconds 200
        if (Test-PortOpen '127.0.0.1' $port) {
          $isRunning = $true
          break
        }
      }
      Write-Log "Server ready: $isRunning"
    } else {
      Write-Log "Node.js not found, using standalone file:// fallback"
    }
  } else {
    Write-Log "Server already running on port $port"
  }

  $browser = Find-Browser
  $targetUrl = if ($isRunning) { $appUrl } else { 'file:///' + ($appDir -replace '\\', '/') + '/index.html' }

  if ($DryRun) {
    Write-Output "DRYRUN running=$isRunning browser=$browser target=$targetUrl"
    exit 0
  }

  if ($browser) {
    Start-Process -FilePath $browser -ArgumentList "--app=$targetUrl", '--window-size=1280,820'
  } else {
    Start-Process $targetUrl
  }
} catch {
  Write-Log "ERROR: $($_.Exception.Message)"
  Add-Type -AssemblyName PresentationFramework -ErrorAction SilentlyContinue
  [System.Windows.MessageBox]::Show("Gagal membuka KasirKita: $($_.Exception.Message)", 'KasirKita POS') | Out-Null
}
