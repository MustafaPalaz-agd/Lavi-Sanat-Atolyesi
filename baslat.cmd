@echo off
chcp 65001 >nul
cd /d "%~dp0"

echo.
echo   LAVI Sanat Atolyesi
echo   -------------------
echo.

if not exist node_modules (
  echo   Bagimliliklar kuruluyor...
  call npm install
  if errorlevel 1 goto hata
)

if not exist .env (
  copy .env.example .env >nul
  echo   .env olusturuldu. Once ADMIN_EMAIL / ADMIN_PASSWORD alanlarini doldurun.
)

start "" http://localhost:4321
echo   Site:  http://localhost:4321
echo   Panel: http://localhost:4321/panel
echo.
call npm run dev
goto son

:hata
echo.
echo   Kurulum basarisiz oldu. Node 24 kurulu mu kontrol edin.
pause

:son
