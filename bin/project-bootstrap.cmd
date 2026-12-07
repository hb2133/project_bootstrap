@echo off
rem Terminal command for Project Bootstrap.
rem The app executable is a window program, so a shell does not wait for it.
rem Going through this file waits until it ends and passes the output and exit code through.
setlocal
rem Commands are written after "call". Anything else would open the window and leave the caller waiting, so it is refused here.
if "%~1"=="" goto run
if /i "%~1"=="call" goto run
echo {"Ok":false,"Error":"Commands are written as: project-bootstrap call COMMAND --ARG=VALUE. List them with: project-bootstrap call --list"}
exit /b 2
:run
start "" /wait /b "%~dp0..\..\project-bootstrap.exe" %*
exit /b %ERRORLEVEL%
