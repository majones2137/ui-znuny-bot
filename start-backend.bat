@echo off
set NODE_PATH=C:\Users\d.betkier\Desktop\node\node-v22.23.1-win-x64
set PATH=%NODE_PATH%;%NODE_PATH%\node_modules\npm\bin;%PATH%

cd /d "%~dp0backend"

if not exist node_modules (
    echo Instalowanie zaleznosci backendu...
    call npm install
)

echo Uruchamianie backendu na porcie 4000...
node src/server.js
