@echo off
set NODE_PATH=C:\Users\d.betkier\Desktop\node\node-v22.23.1-win-x64
set PATH=%NODE_PATH%;%NODE_PATH%\node_modules\npm\bin;%PATH%

cd /d "%~dp0frontend"

if not exist node_modules (
    echo Instalowanie zaleznosci frontendu...
    call npm install
)

echo Uruchamianie frontendu na http://localhost:3000
call npm run dev
