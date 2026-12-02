@echo off
chcp 65001 >nul
title SpeedLinge - Serveur (NE PAS FERMER CETTE FENETRE)
cd /d "%~dp0backend"

if not exist public\app\index.html (
    echo L'interface n'est pas encore preparee. Lancez d'abord "installer.bat".
    pause
    exit /b 1
)

rem Depuis "preparer-ce-poste.bat", le serveur demarre tout seul avec
rem l'ordinateur. Ce fichier ne sert alors qu'a lire les adresses : il ne
rem doit pas essayer de demarrer un second serveur sur le meme port.
set "DEJA=non"
netstat -an | findstr /c:":8000" | findstr /i /c:"LISTENING" >nul 2>&1
if not errorlevel 1 set "DEJA=oui"
if "%DEJA%"=="oui" title SpeedLinge - Adresses et diagnostic

echo.
echo  ==========================================
echo    SpeedLinge est en marche
echo  ==========================================
echo.
echo  Sur cet ordinateur (accueil) :  http://localhost:8000
echo.
echo  Sur un autre appareil du Wi-Fi de la boutique :
for /f "tokens=2 delims=:" %%a in ('ipconfig ^| findstr /c:"IPv4"') do (
    for /f "tokens=*" %%b in ("%%a") do echo      http://%%b:8000
)

echo.
echo  ------------------------------------------
echo    Acces du proprietaire, hors de la boutique
echo  ------------------------------------------

set "INTERNET=non"
ping -n 1 -w 2000 1.1.1.1 >nul 2>&1
if not errorlevel 1 set "INTERNET=oui"
if "%INTERNET%"=="non" (
    ping -n 1 -w 2000 8.8.8.8 >nul 2>&1
    if not errorlevel 1 set "INTERNET=oui"
)

set "TAILSCALE=%ProgramFiles%\Tailscale\tailscale.exe"
set "TSIP="
if exist "%TAILSCALE%" (
    for /f "tokens=*" %%t in ('"%TAILSCALE%" ip -4 2^>nul') do if not defined TSIP set "TSIP=%%t"
)

if not exist "%TAILSCALE%" (
    echo.
    echo  [A FAIRE] Tailscale n'est pas installe sur cet ordinateur.
    echo  Le proprietaire ne peut donc pas entrer dans le systeme
    echo  depuis l'exterieur. Voir la section 5 du fichier README.
    goto suite
)

if not defined TSIP (
    echo.
    echo  [ATTENTION] Tailscale est installe mais pas connecte.
    echo  Ouvrez Tailscale dans la barre des taches et connectez-vous :
    echo  sans cela, la tablette du proprietaire n'aura pas acces.
    goto suite
)

echo.
echo  Adresse a utiliser sur la tablette du proprietaire :
echo      http://%TSIP%:8000
if "%INTERNET%"=="oui" (
    echo  Internet : OK - le proprietaire peut se connecter.
) else (
    echo.
    echo  [A VERIFIER] Internet ne repond pas sur cet ordinateur.
    echo  La boutique continue de fonctionner normalement. Mais si la
    echo  connexion est vraiment coupee, le proprietaire ne pourra pas
    echo  entrer dans le systeme depuis l'exterieur.
)

:suite
echo.
echo  ------------------------------------------
echo.

if "%DEJA%"=="oui" (
    echo  SpeedLinge tournait deja : il a demarre tout seul avec
    echo  l'ordinateur. Cette fenetre n'a servi qu'a afficher les
    echo  adresses ci-dessus.
    echo.
    echo  Vous pouvez la fermer : cela n'arrete rien.
    echo.
    pause
    exit /b 0
)

echo  Laissez cette fenetre ouverte pendant la journee.
echo  Vous pouvez la reduire, elle continue de travailler.
echo  Pour arreter SpeedLinge : fermez cette fenetre.
echo.

start "" cmd /c "timeout /t 3 >nul & start http://localhost:8000"
php artisan serve --host=0.0.0.0 --port=8000
pause
