@echo off
setlocal
cd /d "%~dp0"
if exist "%ProgramFiles%\nodejs\node.exe" (
  "%ProgramFiles%\nodejs\node.exe" scripts\start-game.mjs
) else (
  node scripts\start-game.mjs
)
echo.
pause
