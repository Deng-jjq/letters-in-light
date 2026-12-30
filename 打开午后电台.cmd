@echo off
setlocal
pushd "%~dp0" || exit /b 1
where.exe node.exe >nul 2>&1 || goto problem
set "page="
for /f "delims=" %%i in ('node.exe studio\start.cjs') do set "page=%%i"
if not defined page goto problem
if /i "%~1"=="--check" (
    echo %page%
) else (
    start "" "%page%"
)
popd
exit /b 0
:problem
echo Please check Node.js 22+ and the studio and preview folders.
if /i not "%~1"=="--check" pause
popd
exit /b 1
