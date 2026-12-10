@echo off
setlocal EnableExtensions
cd /d "%~dp0"

echo ========================================
echo        TAB FILES - ETAPA 08
echo ========================================
echo.

where node >nul 2>&1
if errorlevel 1 (
  echo ERRO: Node.js nao foi encontrado. Instale o Node.js 18 ou superior e tente novamente.
  pause
  exit /b 1
)
where npm >nul 2>&1
if errorlevel 1 (
  echo ERRO: npm nao foi encontrado. Verifique a instalacao do Node.js.
  pause
  exit /b 1
)

REM ---- 1. Dependencias da API ----
if exist "src\backend\node_modules\express" if exist "src\backend\node_modules\pg" goto API_DEPS_OK
echo Instalando dependencias da API...
pushd "src\backend"
call npm install
if errorlevel 1 (
  popd
  echo ERRO ao instalar as dependencias da API.
  pause
  exit /b 1
)
popd
:API_DEPS_OK

REM ---- 2. Configuracao do banco (.env) ----
if exist "src\backend\.env" goto ENV_OK
copy "src\backend\.env.example" "src\backend\.env" >nul
echo.
echo O arquivo src\backend\.env foi criado. Abra-o, informe a senha do PostgreSQL
echo em DB_PASSWORD, salve e execute este arquivo novamente.
start notepad "src\backend\.env"
pause
exit /b 1
:ENV_OK

REM ---- 3. Interface React (build) ----
if exist "src\frontend\node_modules\esbuild" if exist "src\frontend\node_modules\react-dom" goto FRONT_DEPS_OK
echo Instalando dependencias da interface React...
pushd "src\frontend"
call npm install
popd
:FRONT_DEPS_OK

if not exist "src\frontend\node_modules\esbuild" goto FRONT_SKIP_BUILD
echo Compilando a interface...
pushd "src\frontend"
call npm run build
set BUILD_STATUS=%errorlevel%
popd
if not "%BUILD_STATUS%"=="0" goto FRONT_BUILD_FAIL
goto FRONT_BUILD_OK

:FRONT_SKIP_BUILD
echo AVISO: nao foi possivel instalar as dependencias da interface.
:FRONT_BUILD_FAIL
if not exist "src\frontend\dist\index.html" goto FRONT_FATAL
echo AVISO: usando a versao ja compilada da interface em src\frontend\dist.
goto FRONT_BUILD_OK
:FRONT_FATAL
echo ERRO: a interface nao esta compilada. Verifique a internet e execute: cd src\frontend, npm install, npm run build
pause
exit /b 1
:FRONT_BUILD_OK

REM ---- 4. Iniciar API + interface (porta 3000) ----
echo Iniciando o Tab Files...
start "Tab Files" cmd /k "cd /d ""%~dp0src\backend"" && npm start"

echo Aguardando a API e o banco de dados...
set /a TENTATIVAS=0
:WAIT_API
set /a TENTATIVAS+=1
if %TENTATIVAS% GTR 30 goto API_ERROR
powershell -NoProfile -ExecutionPolicy Bypass -Command "try { $r=Invoke-WebRequest -UseBasicParsing http://localhost:3000/api/health -TimeoutSec 2; if ($r.StatusCode -eq 200) { exit 0 } else { exit 1 } } catch { exit 1 }" >nul 2>&1
if %errorlevel%==0 goto API_OK
timeout /t 2 /nobreak >nul
goto WAIT_API

:API_OK
echo.
echo ========================================
echo TAB FILES INICIADO COM SUCESSO!
echo ========================================
echo Aplicacao: http://localhost:3000/
echo API:       http://localhost:3000/api
echo Mantenha a janela "Tab Files" aberta enquanto usa o sistema.
start "" "http://localhost:3000/"
pause
exit /b 0

:API_ERROR
echo.
echo ERRO: a API nao respondeu. Veja a janela "Tab Files": normalmente e a senha do
echo PostgreSQL no arquivo src\backend\.env ou o PostgreSQL desligado.
pause
exit /b 1
