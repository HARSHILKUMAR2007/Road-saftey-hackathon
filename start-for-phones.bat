@echo off
rem Double-click to let phones on the same Wi-Fi join. If Windows asks, allow access.
if not exist "%~dp0start.bat" goto unpack
call "%~dp0start.bat" --share %*
exit /b
:unpack
echo.
echo Unpack the whole ZIP first: right-click it and choose Extract All.
echo Then double-click start-for-phones.bat in the new folder.
pause
exit /b 1
