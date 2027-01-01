@echo off
title KasirKita - Aplikasi Kasir Offline
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 goto standalone

echo ===============================================
echo   MEMULAI KASIRKITA - APLIKASI KASIR OFFLINE
echo ===============================================
echo.
echo Menjalankan server lokal dan membuka browser...
echo Alamat: http://127.0.0.1:3035
echo.
set AUTO_OPEN=true
node server.js
echo.
echo Server berhenti. Tekan tombol apa saja untuk menutup jendela ini.
pause
goto end

:standalone
echo Node.js tidak ditemukan.
echo Membuka KasirKita mode standalone langsung di browser...
start "" "%~dp0index.html"

:end
