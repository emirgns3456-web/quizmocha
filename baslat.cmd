@echo off
setlocal
title QuizMocha

cd /d "%~dp0"

where go >nul 2>nul
if errorlevel 1 (
  echo [HATA] Go bulunamadi. https://go.dev/dl/ adresinden kurup tekrar dene.
  pause
  exit /b 1
)

where npm >nul 2>nul
if errorlevel 1 (
  echo [HATA] Node.js / npm bulunamadi. https://nodejs.org adresinden kurup tekrar dene.
  pause
  exit /b 1
)

if not exist "web\node_modules" (
  echo Web bagimliliklari yukleniyor, bu ilk seferde biraz surebilir...
  pushd "web"
  call npm install
  if errorlevel 1 (
    popd
    echo [HATA] npm install basarisiz oldu.
    pause
    exit /b 1
  )
  popd
)

echo.
echo  QuizMocha aciliyor...
echo  - Sunucu (API) : http://localhost:8080
echo  - Oyun         : http://localhost:3000
echo.
echo  Iki pencere acilacak; oyun hazir olunca tarayici kendiliginden acilir.
echo  Kapatmak icin bu iki pencereyi kapatman yeterli.
echo.

start "QuizMocha - API" /D "%~dp0server" cmd /k "go run ./cmd/quizle"
start "QuizMocha - Web" /D "%~dp0web" cmd /k "npm run dev"

where curl >nul 2>nul
if errorlevel 1 (
  timeout /t 6 /nobreak >nul
  goto open
)

set /a tries=0
:wait
curl -s -o nul --max-time 2 http://localhost:3000 >nul 2>nul
if not errorlevel 1 goto open
set /a tries+=1
if %tries% geq 45 goto open
timeout /t 1 /nobreak >nul
goto wait

:open
if not defined BK_NO_BROWSER start "" "http://localhost:3000"
endlocal
