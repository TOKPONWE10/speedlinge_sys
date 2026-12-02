@echo off
chcp 65001 >nul
title SpeedLinge - Installation
echo.
echo  ==========================================
echo    SpeedLinge - Installation
echo  ==========================================
echo.

cd /d "%~dp0backend"

echo [1/5] Installation des composants PHP (composer install)...
call composer install --no-interaction
if errorlevel 1 goto erreur

echo.
echo [2/5] Configuration...
if not exist .env copy .env.example .env >nul
findstr /r /c:"^APP_KEY=base64" .env >nul
if errorlevel 1 php artisan key:generate --force

echo.
echo [3/5] Base de donnees...
if exist database\database.sqlite (
    echo Base existante conservee : mise a jour de la structure uniquement.
    php artisan migrate --force
) else (
    type nul > database\database.sqlite
    php artisan migrate --seed --force
)
if errorlevel 1 goto erreur

cd /d "%~dp0frontend"

echo.
echo [4/5] Installation des composants de l'interface (npm install)...
call npm install
if errorlevel 1 goto erreur

echo.
echo [5/5] Preparation de l'interface (npm run build)...
call npm run build
if errorlevel 1 goto erreur

echo.
echo  Installation terminee !
echo.
echo  Etape suivante : double-cliquez sur "preparer-ce-poste.bat".
echo  SpeedLinge s'ouvrira alors tout seul a chaque allumage du PC,
echo  et l'employe n'aura plus rien a lancer.
echo.
pause
exit /b 0

:erreur
echo.
echo  Une erreur est survenue. Lisez le message ci-dessus,
echo  puis consultez la section "En cas de probleme" du README.
echo.
pause
exit /b 1
