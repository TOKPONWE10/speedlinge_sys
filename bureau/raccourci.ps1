# Pose ou retire les raccourcis SpeedLinge sur le bureau.
# Appele par installer-raccourci.bat ; pas prevu pour etre lance directement.

param(
    [Parameter(Mandatory = $true)][ValidateSet('poser', 'retirer')][string]$Action,
    [Parameter(Mandatory = $true)][string]$Racine
)

$ErrorActionPreference = 'Stop'

$bureau = [Environment]::GetFolderPath('Desktop')
$dossier = Join-Path $Racine 'bureau'

$raccourcis = @(
    @{
        Nom   = 'SpeedLinge'
        Cible = Join-Path $dossier 'SpeedLinge.vbs'
        Icone = Join-Path $dossier 'speedlinge.ico'
        Info  = 'Ouvre SpeedLinge'
    },
    @{
        Nom   = 'Arreter SpeedLinge'
        Cible = Join-Path $dossier 'Arreter SpeedLinge.vbs'
        Icone = Join-Path $dossier 'arreter.ico'
        Info  = 'Arrete le serveur SpeedLinge'
    }
)

if ($Action -eq 'retirer') {
    foreach ($r in $raccourcis) {
        $lien = Join-Path $bureau ($r.Nom + '.lnk')
        if (Test-Path $lien) {
            Remove-Item $lien -Force
            Write-Host ("  Retire : " + $r.Nom)
        }
    }
    exit 0
}

$shell = New-Object -ComObject WScript.Shell

foreach ($r in $raccourcis) {
    if (-not (Test-Path $r.Cible)) {
        Write-Host ("  [ERREUR] Introuvable : " + $r.Cible)
        continue
    }

    $lien = $shell.CreateShortcut((Join-Path $bureau ($r.Nom + '.lnk')))
    # wscript.exe sans console : le script VBS s'execute sans fenetre noire.
    $lien.TargetPath = Join-Path $env:SystemRoot 'System32\wscript.exe'
    $lien.Arguments = '"' + $r.Cible + '"'
    $lien.WorkingDirectory = $Racine.TrimEnd('\')
    $lien.Description = $r.Info
    if (Test-Path $r.Icone) { $lien.IconLocation = $r.Icone }
    $lien.Save()
    Write-Host ("  Pose : " + $r.Nom)
}
