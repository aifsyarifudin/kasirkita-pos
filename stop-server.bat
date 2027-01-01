@echo off
title Hentikan Server KasirKita
powershell -NoProfile -ExecutionPolicy Bypass -Command "$ports = @(3035, 3030); $found = $false; foreach ($port in $ports) { $conns = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue; if ($conns) { foreach ($c in $conns) { $proc = Get-Process -Id $c.OwningProcess -ErrorAction SilentlyContinue; if ($proc -and $proc.ProcessName -eq 'node') { Stop-Process -Id $proc.Id -Force; Write-Host ('Server KasirKita di port ' + $port + ' (PID ' + $proc.Id + ') berhasil dihentikan.') -ForegroundColor Green; $found = $true } } } }; if (-not $found) { Write-Host 'Server KasirKita sedang tidak berjalan.' -ForegroundColor Cyan }"
echo.
pause
