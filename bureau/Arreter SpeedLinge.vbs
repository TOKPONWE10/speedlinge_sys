' Arrete le serveur SpeedLinge qui tourne en arriere-plan.
'
' Ce fichier n'est volontairement pas pose sur le bureau : tant que le serveur
' tourne, le patron peut se connecter de chez lui, et l'arreter par megarde lui
' couperait l'acces. Il ne sert qu'avant une mise a jour, ou si le systeme bloque.
' Eteindre l'ordinateur arrete le serveur de toute facon.

Option Explicit

Dim reponse
reponse = MsgBox( _
    "Arreter SpeedLinge sur cet ordinateur ?" & vbCrLf & vbCrLf & _
    "Tant qu'il est arrete, le patron ne pourra pas se connecter" & vbCrLf & _
    "depuis chez lui, et l'accueil ne pourra plus enregistrer de depot." & vbCrLf & vbCrLf & _
    "Les donnees ne sont pas touchees.", _
    vbYesNo + vbQuestion + vbDefaultButton2, "SpeedLinge")

If reponse <> vbYes Then WScript.Quit 0

Dim wmi, processus, p, ligne, arretes
Set wmi = GetObject("winmgmts:\.\root\cimv2")
Set processus = wmi.ExecQuery("SELECT ProcessId, CommandLine FROM Win32_Process WHERE Name = 'php.exe'")

arretes = 0
For Each p In processus
    If Not IsNull(p.CommandLine) Then
        ligne = LCase(p.CommandLine)
        ' Le serveur Laravel, et le processus PHP qu'il lance lui-meme sur le port 8000.
        If InStr(ligne, "artisan serve") > 0 Or InStr(ligne, ":8000") > 0 Then
            On Error Resume Next
            p.Terminate()
            If Err.Number = 0 Then arretes = arretes + 1
            On Error GoTo 0
        End If
    End If
Next

If arretes > 0 Then
    MsgBox "SpeedLinge est arrete." & vbCrLf & vbCrLf & _
           "Les donnees sont intactes. Double-cliquez sur l'icone SpeedLinge" & vbCrLf & _
           "du bureau pour le relancer.", vbInformation, "SpeedLinge"
Else
    MsgBox "SpeedLinge ne tournait pas.", vbInformation, "SpeedLinge"
End If
