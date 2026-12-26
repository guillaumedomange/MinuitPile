@echo off
cd /d "%~dp0"
title Minuit Pile - serveur local
echo.
echo   Minuit Pile tourne sur http://localhost:8000
echo   Laisse cette fenetre ouverte pendant que tu joues.
echo   Pour arreter : ferme cette fenetre (ou Ctrl+C).
echo.
start "" cmd /c "timeout /t 2 >nul & start http://localhost:8000"
where python >nul 2>nul && (python -m http.server 8000) || (py -m http.server 8000)
pause
