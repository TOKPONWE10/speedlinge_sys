@echo off
chcp 65001 >nul
title SpeedLinge - Icone sur le bureau
cd /d "%~dp0"

echo.
echo  ==========================================
echo    Icone SpeedLinge sur le bureau
echo  ==========================================
echo.

if not exist "bureau\SpeedLinge.vbs" (
    echo  [ERREUR] Le dossier "bureau" est introuvable.
    echo  Relancez ce fichier depuis le dossier SpeedLinge.
    echo.
    pause
    exit /b 1
)

echo  Que voulez-vous faire ?
echo.
echo     O = poser les icones sur le bureau
echo     N = les retirer
echo.
set "REPONSE="
set /p "REPONSE=Votre choix (O/N) : "

if /i "%REPONSE%"=="N" goto retirer
if /i "%REPONSE%"=="O" goto poser

echo.
echo  Choix non reconnu. Rien n'a ete modifie.
echo.
pause
exit /b 0

:poser
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0bureau\raccourci.ps1" -Action poser -Racine "%~dp0"
echo.
echo  Deux icones sont maintenant sur le bureau :
echo.
echo     SpeedLinge            - ouvre l'application
echo     Arreter SpeedLinge    - arrete le serveur
echo.
echo  Un double-clic sur "SpeedLinge" demarre tout : plus de fenetre noire.
echo.
pause
exit /b 0

:retirer
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0bureau\raccourci.ps1" -Action retirer -Racine "%~dp0"
echo.
echo  Les icones ont ete retirees du bureau.
echo  SpeedLinge reste installe : "demarrer.bat" fonctionne toujours.
echo.
pause
exit /b 0
