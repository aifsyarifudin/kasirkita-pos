@echo off
title Buat Shortcut KasirKita POS di Desktop
cd /d "%~dp0"

set "APP_DIR=%~dp0"
if "%APP_DIR:~-1%"=="\" set "APP_DIR=%APP_DIR:~0,-1%"

powershell -NoProfile -ExecutionPolicy Bypass -Command "$d=$env:APP_DIR; $q=[char]34; $ws=New-Object -ComObject WScript.Shell; $desk=[Environment]::GetFolderPath('Desktop'); $p=Join-Path $desk 'KasirKita POS.lnk'; $l=$ws.CreateShortcut($p); $l.TargetPath=Join-Path $env:WINDIR 'System32\wscript.exe'; $l.Arguments=$q+$d+'\launch-app.vbs'+$q; $l.WorkingDirectory=$d; $l.IconLocation=$d+'\assets\app.ico,0'; $l.Description='KasirKita - Aplikasi Kasir Offline'; $l.Save(); Write-Host ''; Write-Host 'BERHASIL! Shortcut KasirKita POS sudah dibuat di Desktop.' -ForegroundColor Green; Write-Host ('Lokasi: '+$p)"

echo.
pause
