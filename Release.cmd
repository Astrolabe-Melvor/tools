@echo off
setlocal
rem Builds Astrolabe.exe (Windows, nothing to install) and AstrolabeTools-<date>.zip (the scripts with node.exe), then
rem uploads both to the GitHub release of Astrolabe-Melvor/tools named for today's date, with RELEASE-NOTES.md as its text.
rem Running it again the same day replaces the files. Needs Node 20.12 or newer and the gh CLI, logged in.
cd /d "%~dp0"
where gh >nul 2>nul || ( echo The gh CLI is needed to upload: https://cli.github.com & pause & exit /b 1 )
for /f %%D in ('powershell -NoProfile -Command "Get-Date -Format yyyy.MM.dd"') do set "VER=%%D"
call "%~dp0Build-App.cmd" nopause || exit /b 1
call "%~dp0Package.cmd" nopause
set "ZIP=%~dp0dist\AstrolabeTools-%VER%.zip"
if not exist "%ZIP%" ( echo %ZIP% was not built. & pause & exit /b 1 )
if not exist "%~dp0dist\Astrolabe.exe" ( echo dist\Astrolabe.exe was not built. & pause & exit /b 1 )
set "TAG=v%VER%"
echo Uploading to the GitHub release %TAG% of Astrolabe-Melvor/tools...
gh release view %TAG% -R Astrolabe-Melvor/tools >nul 2>nul && gh release edit %TAG% -R Astrolabe-Melvor/tools -F "%~dp0RELEASE-NOTES.md" || gh release create %TAG% -R Astrolabe-Melvor/tools -t "Astrolabe Tools %VER%" -F "%~dp0RELEASE-NOTES.md"
gh release upload %TAG% "%~dp0dist\Astrolabe.exe" "%ZIP%" -R Astrolabe-Melvor/tools --clobber
if errorlevel 1 ( echo Upload failed. & pause & exit /b 1 )
echo Done: https://github.com/Astrolabe-Melvor/tools/releases/latest
pause
