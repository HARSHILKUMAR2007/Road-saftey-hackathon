@echo off
rem Double-click to open Ek Second on this computer. Needs Python 3.8 or newer.
cd /d "%~dp0"
if not exist server.py goto unpack
python -c "import sys; sys.exit(sys.version_info < (3, 8))" >nul 2>nul
if not errorlevel 1 ( python server.py %* & goto end )
py -3 -c "import sys; sys.exit(sys.version_info < (3, 8))" >nul 2>nul
if not errorlevel 1 ( py -3 server.py %* & goto end )
echo.
echo Python 3.8 or newer is needed. Get it from https://www.python.org/downloads/
echo and tick "Add python.exe to PATH" while installing. Then double-click this file again.
:end
if errorlevel 1 pause
exit /b
:unpack
echo.
echo Unpack the whole ZIP first: right-click it and choose Extract All.
echo Then double-click start.bat in the new folder.
pause
exit /b 1
