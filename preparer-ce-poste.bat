@echo off
chcp 65001 >nul
title SpeedLinge - Preparer cet ordinateur
cd /d "%~dp0"

echo.
echo  ===============================================
echo    Preparer cet ordinateur pour la boutique
echo  ===============================================
echo.

set "RACINE=%~dp0"
set "RACINE=%RACINE:~0,-1%"

if not exist "bureau\SpeedLinge.vbs" (
    echo  [ERREUR] Le dossier "bureau" est introuvable.
    echo  Relancez ce fichier depuis le dossier SpeedLinge.
    echo.
    pause
    exit /b 1
)

echo  A faire une seule fois, sur l'ordinateur de la boutique.
echo  Apres cela, l'employe n'a plus rien a lancer :
echo.
echo    - SpeedLinge s'ouvre tout seul a chaque allumage du PC
echo    - une icone SpeedLinge reste sur le bureau, au cas ou
echo    - plus aucune fenetre noire, nulle part
echo.
echo     O = preparer cet ordinateur
echo     N = tout annuler sur cet ordinateur
echo.
set "REPONSE="
set /p "REPONSE=  Votre choix (O/N) : "

if /i "%REPONSE%"=="N" goto retirer
if /i "%REPONSE%"=="O" goto poser

echo.
echo  Choix non reconnu. Rien n'a ete modifie.
echo.
pause
exit /b 0

:poser
echo.
powershell -NoProfile -ExecutionPolicy Bypass -File "%RACINE%\bureau\raccourci.ps1" -Action poser -Racine "%RACINE%"
if errorlevel 1 goto echec
echo.
echo  C'est pret.
echo.
echo  A chaque allumage de cet ordinateur, SpeedLinge s'ouvrira
echo  tout seul dans sa fenetre. L'employe n'a rien a faire.
echo.
echo  Pensez maintenant a empecher la mise en veille :
echo  Parametres ^> Systeme ^> Alimentation ^> Ecran et veille
echo  ^> "Mettre mon appareil en veille apres" ^> Jamais.
echo.
echo  Sans cela, le patron ne pourra pas se connecter de chez lui
echo  quand l'ordinateur se sera endormi.
echo.
pause
exit /b 0

:retirer
echo.
powershell -NoProfile -ExecutionPolicy Bypass -File "%RACINE%\bureau\raccourci.ps1" -Action retirer -Racine "%RACINE%"
echo.
echo  Cet ordinateur est revenu comme avant : plus d'icone sur le
echo  bureau, plus de demarrage automatique.
echo.
echo  SpeedLinge reste installe : "demarrer.bat" fonctionne toujours,
echo  et aucune donnee n'a ete touchee.
echo.
pause
exit /b 0

:echec
echo.
echo  La preparation a echoue. Lisez le message ci-dessus.
echo.
pause
exit /b 1
