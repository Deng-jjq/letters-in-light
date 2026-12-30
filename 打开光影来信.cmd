@echo off
setlocal
pushd "%~dp0" || exit /b 1
set "page=Window.html"
if not exist "preview\index.html" goto open
if not exist "Window.html" set "page=preview\index.html"
where.exe node.exe >nul 2>&1 || goto open
node.exe "web\start.cjs"
if not errorlevel 1 set "page=http://127.0.0.1:5177/"
:open
if /i "%~1"=="--check" (
    echo %page%
) else (
    start "" "%page%"
)
popd
