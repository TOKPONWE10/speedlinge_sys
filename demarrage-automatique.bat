@echo off
chcp 65001 >nul
title SpeedLinge - Demarrage automatique
set "DOSSIER=%~dp0"
set "DEMARRAGE=%APPDATA%\Microsoft\Windows\Start Menu\Programs\Startup"
set "RACCOURCI=%DEMARRAGE%\SpeedLinge.lnk"

echo.
echo  ==========================================
echo    SpeedLinge - Demarrage automatique
echo  ==========================================
echo.

if exist "%RACCOURCI%" goto deja

echo  SpeedLinge se lancera tout seul a chaque allumage de
echo  cet ordinateur. Le proprietaire pourra donc se connecter
echo  a distance sans que personne touche a la machine.
echo.
set "REPONSE="
set /p "REPONSE=  Activer le demarrage automatique ? (O/N) "
if /i not "%REPONSE%"=="O" goto annule

powershell -NoProfile -Command "$r=(New-Object -ComObject WScript.Shell).CreateShortcut('%RACCOURCI%'); $r.TargetPath='%DOSSIER%demarrer.bat'; $r.WorkingDirectory='%DOSSIER%'; $r.WindowStyle=7; $r.Description='Serveur SpeedLinge'; $r.Save()"

if not exist "%RACCOURCI%" (
    echo.
    echo  [ECHEC] Le raccourci n'a pas pu etre cree.
    echo  Copiez "demarrer.bat" a la main dans le dossier :
    echo    %DEMARRAGE%
    goto fin
)

echo.
echo  [OK] C'est active.
echo.
echo  A chaque allumage du PC, SpeedLinge demarre en fenetre
echo  reduite dans la barre des taches. Ne fermez pas cette
echo  fenetre pendant la journee.
echo.
echo  Pensez aussi a regler Windows pour que l'ordinateur ne
echo  se mette jamais en veille : Parametres ^> Systeme ^>
echo  Alimentation ^> Ecran et veille ^> "Jamais".
goto fin

:deja
echo  Le demarrage automatique est DEJA ACTIVE.
echo.
set "REPONSE="
set /p "REPONSE=  Voulez-vous le desactiver ? (O/N) "
if /i not "%REPONSE%"=="O" goto annule
del "%RACCOURCI%"
echo.
echo  [OK] Desactive. SpeedLinge ne demarrera plus tout seul :
echo  il faudra lancer "demarrer.bat" a la main chaque matin.
goto fin

:annule
echo.
echo  Rien n'a ete change.

:fin
echo.
pause
