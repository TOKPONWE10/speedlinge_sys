# Prepare ou retire ce qu'il faut pour que SpeedLinge soit pret a l'usage :
# l'icone sur le bureau, et le demarrage automatique a l'allumage du PC.
# Appele par preparer-ce-poste.bat ; pas prevu pour etre lance directement.

param(
    [Parameter(Mandatory = $true)][ValidateSet('poser', 'retirer')][string]$Action,
    [Parameter(Mandatory = $true)][string]$Racine
)

$ErrorActionPreference = 'Stop'

# Le guillemet est retire par precaution : un chemin passe avec son antislash
# final arrive avec un guillemet colle au bout.
$racine = $Racine.Trim('"').TrimEnd('\')
$lanceur = Join-Path $racine 'bureau\SpeedLinge.vbs'
$icone = Join-Path $racine 'bureau\speedlinge.ico'
# wscript.exe lance le script sans console : aucune fenetre noire, ni au
# double-clic sur l'icone, ni a l'allumage de l'ordinateur.
$wscript = Join-Path $env:SystemRoot 'System32\wscript.exe'

$bureau = [Environment]::GetFolderPath('Desktop')
$demarrage = Join-Path $env:APPDATA 'Microsoft\Windows\Start Menu\Programs\Startup'

$surBureau = Join-Path $bureau 'SpeedLinge.lnk'
$auDemarrage = Join-Path $demarrage 'SpeedLinge.lnk'

# Une version precedente posait aussi une icone "Arreter SpeedLinge" sur le bureau.
# Un seul clic dessus coupait l'acces du patron depuis chez lui : elle n'a rien a
# faire sous la main de l'employe. Le fichier reste disponible dans le dossier
# "bureau" pour les rares fois ou il sert vraiment.
$heritage = @(Join-Path $bureau 'Arreter SpeedLinge.lnk')

function Retirer-Lien {
    param($Chemin, $Libelle)
    if (Test-Path $Chemin) {
        Remove-Item $Chemin -Force
        Write-Host ("  Retire : " + $Libelle)
        return $true
    }
    return $false
}

function Poser-Lien {
    param($Chemin, $Libelle, $Description)
    $lien = (New-Object -ComObject WScript.Shell).CreateShortcut($Chemin)
    $lien.TargetPath = $wscript
    $lien.Arguments = '"' + $lanceur + '"'
    $lien.WorkingDirectory = $racine
    $lien.Description = $Description
    if (Test-Path $icone) { $lien.IconLocation = $icone }
    $lien.Save()
    Write-Host ("  Pose : " + $Libelle)
}

foreach ($vieux in $heritage) { Retirer-Lien $vieux 'ancienne icone "Arreter SpeedLinge"' | Out-Null }

if ($Action -eq 'retirer') {
    $rien = $true
    if (Retirer-Lien $surBureau 'icone sur le bureau') { $rien = $false }
    if (Retirer-Lien $auDemarrage 'demarrage automatique') { $rien = $false }
    if ($rien) { Write-Host "  Il n'y avait rien a retirer." }
    exit 0
}

if (-not (Test-Path $lanceur)) {
    Write-Host ("  [ERREUR] Introuvable : " + $lanceur)
    exit 1
}

Poser-Lien $surBureau 'icone sur le bureau' 'Ouvre SpeedLinge'
Poser-Lien $auDemarrage 'demarrage automatique' 'Demarre SpeedLinge a l''allumage'
