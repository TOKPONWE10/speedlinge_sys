' Arrete le serveur SpeedLinge qui tourne en arriere-plan.
'
' Utile seulement pour liberer l'ordinateur sans l'eteindre : l'extinction
' du PC arrete le serveur de toute facon.

Option Explicit

Dim wmi, processus, p, ligne, arretes
Set wmi = GetObject("winmgmts:\\.\root\cimv2")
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
           "Les donnees sont intactes. Double-cliquez sur l'icone SpeedLinge pour le relancer.", _
           vbInformation, "SpeedLinge"
Else
    MsgBox "SpeedLinge ne tournait pas.", vbInformation, "SpeedLinge"
End If
