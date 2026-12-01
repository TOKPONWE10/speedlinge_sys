' SpeedLinge - ouvre l'application.
'
' Demarre le serveur en arriere-plan s'il ne tourne pas deja (aucune fenetre noire),
' puis ouvre une vraie fenetre d'application, sans barre d'adresse ni onglets.
' Un second double-clic ne relance pas le serveur : il rouvre simplement la fenetre.

Option Explicit

Const ADRESSE = "http://localhost:8000"
Const SONDE   = "http://127.0.0.1:8000/app/"

Dim shell, fso, racine, backend
Set shell = CreateObject("WScript.Shell")
Set fso = CreateObject("Scripting.FileSystemObject")

racine = fso.GetParentFolderName(fso.GetParentFolderName(WScript.ScriptFullName))
backend = fso.BuildPath(racine, "backend")

If Not fso.FolderExists(backend) Then
    MsgBox "Le dossier " & backend & " est introuvable." & vbCrLf & vbCrLf & _
           "Le raccourci doit rester dans le dossier SpeedLinge.", vbCritical, "SpeedLinge"
    WScript.Quit 1
End If

If Not fso.FileExists(fso.BuildPath(backend, "public\app\index.html")) Then
    MsgBox "L'interface n'est pas encore preparee." & vbCrLf & vbCrLf & _
           "Lancez d'abord ""installer.bat"" dans le dossier SpeedLinge.", vbExclamation, "SpeedLinge"
    WScript.Quit 1
End If

' Serveur deja en marche ? On ouvre simplement la fenetre.
If Not EnMarche() Then
    shell.CurrentDirectory = backend
    shell.Run "php artisan serve --host=0.0.0.0 --port=8000", 0, False

    Dim essais
    essais = 0
    Do While essais < 40 And Not EnMarche()
        WScript.Sleep 500
        essais = essais + 1
    Loop

    If Not EnMarche() Then
        MsgBox "SpeedLinge n'a pas pu demarrer." & vbCrLf & vbCrLf & _
               "Lancez ""demarrer.bat"" : la fenetre noire affichera la raison exacte." & vbCrLf & _
               "Le plus souvent, PHP n'est pas installe sur cet ordinateur.", vbCritical, "SpeedLinge"
        WScript.Quit 1
    End If
End If

OuvrirFenetre

' ---------------------------------------------------------------- fonctions

' Vrai si le serveur repond deja sur le port 8000.
Function EnMarche()
    Dim requete
    EnMarche = False
    On Error Resume Next
    Set requete = CreateObject("MSXML2.ServerXMLHTTP.6.0")
    requete.setTimeouts 1000, 1000, 2000, 2000
    requete.open "GET", SONDE, False
    requete.send
    If Err.Number = 0 Then EnMarche = (requete.status = 200)
    On Error GoTo 0
End Function

' Fenetre d'application : Edge ou Chrome en mode --app, sinon le navigateur par defaut.
Sub OuvrirFenetre()
    Dim navigateurs, chemin
    navigateurs = Array( _
        shell.ExpandEnvironmentStrings("%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe"), _
        shell.ExpandEnvironmentStrings("%ProgramFiles%\Microsoft\Edge\Application\msedge.exe"), _
        shell.ExpandEnvironmentStrings("%ProgramFiles%\Google\Chrome\Application\chrome.exe"), _
        shell.ExpandEnvironmentStrings("%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe"))

    For Each chemin In navigateurs
        If fso.FileExists(chemin) Then
            shell.Run """" & chemin & """ --app=" & ADRESSE & " --window-size=1280,860", 1, False
            Exit Sub
        End If
    Next

    shell.Run ADRESSE, 1, False
End Sub
