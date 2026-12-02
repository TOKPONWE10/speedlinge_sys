' SpeedLinge - ouvre l'application.
'
' Lance par l'icone du bureau et par le demarrage automatique de Windows.
' Demarre le serveur en arriere-plan s'il ne tourne pas deja (aucune fenetre noire),
' puis ouvre une vraie fenetre d'application, sans barre d'adresse ni onglets.
'
' Peut etre relance sans risque : si le serveur tourne deja, il n'est pas redemarre ;
' si un demarrage est en cours, le second double-clic ne fait rien - le message
' d'attente est deja a l'ecran et une seule fenetre finira par s'ouvrir.

Option Explicit

Const ADRESSE = "http://localhost:8000"
Const SONDE   = "http://127.0.0.1:8000/app/"
' Un demarrage a froid peut demander une minute sur un ordinateur lent.
Const PATIENCE = 180
' Au-dela, un verrou oublie par un lancement interrompu est ignore.
Const VERROU_PERIME = 240

Dim shell, fso, racine, backend, verrou
Set shell = CreateObject("WScript.Shell")
Set fso = CreateObject("Scripting.FileSystemObject")

racine = fso.GetParentFolderName(fso.GetParentFolderName(WScript.ScriptFullName))
backend = fso.BuildPath(racine, "backend")
verrou = fso.BuildPath(fso.GetSpecialFolder(2), "speedlinge-demarrage.txt")

If Not fso.FolderExists(backend) Then
    MsgBox "SpeedLinge ne trouve plus ses fichiers." & vbCrLf & vbCrLf & _
           "Prevenez le patron ou la personne qui a installe SpeedLinge." & vbCrLf & _
           "Rien n'est perdu : c'est le dossier qui a ete deplace ou renomme." & vbCrLf & vbCrLf & _
           "Dossier attendu : " & backend, vbCritical, "SpeedLinge"
    WScript.Quit 1
End If

If Not fso.FileExists(fso.BuildPath(backend, "public\app\index.html")) Then
    MsgBox "SpeedLinge n'est pas encore installe sur cet ordinateur." & vbCrLf & vbCrLf & _
           "Prevenez le patron ou la personne qui a installe SpeedLinge :" & vbCrLf & _
           "il reste a lancer ""installer.bat"" dans le dossier SpeedLinge.", vbExclamation, "SpeedLinge"
    WScript.Quit 1
End If

' Un autre lancement est deja en train de demarrer le serveur : sa fenetre va
' s'ouvrir. En ouvrir une seconde ne ferait que semer la confusion.
If DemarrageEnCours() Then WScript.Quit 0

' Serveur deja debout : la fenetre s'ouvre tout de suite.
If EnMarche() Then
    OuvrirFenetre
    WScript.Quit 0
End If

PoserVerrou

shell.CurrentDirectory = backend
shell.Run "php artisan serve --host=0.0.0.0 --port=8000", 0, False

Dim debut, tours, mot, rappel
debut = Timer
tours = 0
mot = False
rappel = False

Do While Not EnMarche()
    If Ecoule(debut) > PATIENCE Then
        RetirerVerrou
        MsgBox "SpeedLinge n'a pas pu demarrer." & vbCrLf & vbCrLf & _
               "Les depots peuvent etre notes sur papier en attendant :" & vbCrLf & _
               "aucune donnee n'est perdue." & vbCrLf & vbCrLf & _
               "Prevenez le patron ou la personne qui a installe SpeedLinge." & vbCrLf & _
               "Pour trouver la cause : lancer ""demarrer.bat"", qui l'affiche en clair." & vbCrLf & _
               "Le plus souvent, PHP n'est pas installe sur cet ordinateur.", vbCritical, "SpeedLinge"
        WScript.Quit 1
    End If

    ' Sur un ordinateur en forme le serveur repond en deux ou trois secondes :
    ' inutile d'afficher quoi que ce soit, la fenetre arrive. Au-dela, un mot
    ' s'affiche, sinon le double-clic a l'air d'etre tombe dans le vide.
    If Not mot And Ecoule(debut) > 3 Then
        mot = True
        Attendre "SpeedLinge demarre, un instant..." & vbCrLf & vbCrLf & _
                 "Ce message se ferme tout seul, et SpeedLinge s'ouvrira ensuite.", 8
    ElseIf Not rappel And Ecoule(debut) > 20 Then
        rappel = True
        Attendre "Le demarrage est plus long que d'habitude." & vbCrLf & vbCrLf & _
                 "Patientez : SpeedLinge va s'ouvrir tout seul." & vbCrLf & _
                 "Inutile de recliquer sur l'icone.", 30
    Else
        WScript.Sleep 400
    End If

    tours = tours + 1
    ' Le verrou est rafraichi toutes les dix secondes environ.
    If tours Mod 20 = 0 Then PoserVerrou
Loop

OuvrirFenetre

' Le verrou tient encore quelques secondes, le temps que la fenetre s'affiche :
' un double-clic dans cet intervalle n'ouvrirait pas une fenetre de plus.
WScript.Sleep 5000
RetirerVerrou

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

' Message qui se ferme tout seul au bout de quelques secondes, sans rien a cliquer.
Sub Attendre(texte, secondes)
    On Error Resume Next
    shell.Popup texte, secondes, "SpeedLinge", vbInformation
    On Error GoTo 0
End Sub

' Secondes depuis un instant donne, en tenant compte du passage de minuit.
Function Ecoule(depuis)
    Ecoule = Timer - depuis
    If Ecoule < 0 Then Ecoule = Ecoule + 86400
End Function

' Vrai si un autre lancement est en train de demarrer le serveur.
Function DemarrageEnCours()
    Dim age
    DemarrageEnCours = False
    If Not fso.FileExists(verrou) Then Exit Function
    On Error Resume Next
    age = DateDiff("s", fso.GetFile(verrou).DateLastModified, Now)
    If Err.Number <> 0 Then
        On Error GoTo 0
        Exit Function
    End If
    On Error GoTo 0
    DemarrageEnCours = (age >= 0 And age < VERROU_PERIME)
End Function

' Le verrou est reecrit pendant toute l'attente : s'il cesse d'etre rafraichi,
' c'est que le lancement a ete interrompu, et il finit par etre ignore.
Sub PoserVerrou()
    Dim f
    On Error Resume Next
    Set f = fso.CreateTextFile(verrou, True)
    f.WriteLine Now
    f.Close
    On Error GoTo 0
End Sub

Sub RetirerVerrou()
    On Error Resume Next
    If fso.FileExists(verrou) Then fso.DeleteFile verrou, True
    On Error GoTo 0
End Sub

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
