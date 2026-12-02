# Mise en route de SpeedLinge — à faire une seule fois

Ce document se suit **dans l'ordre, de haut en bas**, le jour où vous installez SpeedLinge dans la boutique. Chaque étape se termine par un « ✅ C'est bon si… » : ne passez à la suivante que si cette phrase est vraie.

Comptez **2 à 3 heures** la première fois, et prévoyez internet pour les étapes 2, 6 et 7.

> Pour le détail de chaque écran et les réglages de tous les jours, voir [README.md](README.md). Ce document-ci ne sert qu'au démarrage.

---

## Étape 1 — Copier SpeedLinge sur l'ordinateur de la boutique

1. Sur l'ordinateur où se trouve SpeedLinge aujourd'hui, ouvrez le dossier `Sys_SpeedLinge`.
2. **Pour alléger la copie**, supprimez d'abord ces deux dossiers s'ils existent — ils seront recréés automatiquement :
   - `frontend\node_modules`
   - `backend\vendor`
3. Copiez le dossier `Sys_SpeedLinge` entier sur une clé USB.
4. Collez-le sur l'ordinateur de la boutique, par exemple dans `C:\SpeedLinge`.

> **Évitez le Bureau et « Mes documents »** : un dossier simple comme `C:\SpeedLinge` évite les problèmes de chemins trop longs.

✅ **C'est bon si** le dossier `C:\SpeedLinge` existe sur l'ordinateur de la boutique et contient `installer.bat`, `demarrer.bat` et les dossiers `backend` et `frontend`.

---

## Étape 2 — Installer les trois logiciels gratuits *(internet nécessaire)*

Sur l'ordinateur de la boutique :

| Logiciel | Où le trouver |
|---|---|
| **PHP 8.2+** | [apachefriends.org](https://www.apachefriends.org/fr/) — installez XAMPP, PHP est dedans |
| **Composer** | [getcomposer.org](https://getcomposer.org/download/) → `Composer-Setup.exe` |
| **Node.js (LTS)** | [nodejs.org](https://nodejs.org/fr) → bouton **LTS** |

**Puis activez SQLite dans PHP** (sinon rien ne marchera) :

1. Ouvrez `C:\xampp\php\php.ini` avec le Bloc-notes.
2. Cherchez `;extension=pdo_sqlite` et `;extension=sqlite3`.
3. **Supprimez le point-virgule** au début de ces deux lignes.
4. Enregistrez et fermez.

**Vérification.** Touche Windows → tapez `cmd` → Entrée. Tapez ces trois commandes une par une :

```bash
php -v
```

```bash
composer --version
```

```bash
node -v
```

✅ **C'est bon si** les trois affichent un numéro de version. Si l'une répond « n'est pas reconnu », le logiciel n'est pas installé ou l'ordinateur doit être redémarré.

---

## Étape 3 — Installer SpeedLinge *(internet nécessaire)*

Dans `C:\SpeedLinge`, **double-cliquez sur `installer.bat`** et laissez tourner (plusieurs minutes).

✅ **C'est bon si** le message **« Installation terminee ! »** s'affiche (sans accent, c'est normal) à la fin.

> Si le script s'arrête sur une erreur, la méthode manuelle commande par commande est décrite dans le [README, section 2](README.md#2-installer-speedlinge).

---

## Étape 4 — Préparer l'ordinateur, puis ouvrir SpeedLinge

Double-cliquez sur **`preparer-ce-poste.bat`** et répondez `O`.

Ce fichier fait deux choses, une fois pour toutes :

- il pose une icône **SpeedLinge** sur le bureau ;
- il fait ouvrir SpeedLinge **tout seul à chaque allumage** de cet ordinateur.

Double-cliquez ensuite sur l'icône **SpeedLinge**, puis connectez-vous en **BOSS**, code `1234`.

✅ **C'est bon si** SpeedLinge s'ouvre en quelques secondes dans une fenêtre **sans barre d'adresse ni onglets**, et si vous voyez le tableau de bord avec des commandes de démonstration.

> **Ce que l'employé aura à faire : rien.** L'ordinateur s'allume, SpeedLinge s'ouvre. L'icône ne sert qu'à rouvrir la fenêtre si elle a été fermée dans la journée : la fermer n'arrête pas le système, et le boss reste joignable depuis chez lui.
>
> Il n'y a **pas** d'icône pour arrêter SpeedLinge, volontairement : un clic de trop couperait l'accès du boss. Pour l'arrêter vraiment, avant une mise à jour par exemple, le fichier `bureau\Arreter SpeedLinge.vbs` est là, et il demande confirmation.
>
> `demarrer.bat` ne sert plus qu'à vous : il affiche les adresses réseau, et la raison exacte si un jour l'icône ne répond pas.

---

## Étape 5 — Répétition générale *(à faire maintenant, pas après)*

⚠️ **Faites ce test AVANT de vider les données de démonstration.** Une commande enregistrée ne peut pas être supprimée : il vaut mieux faire ses essais sur les fausses données.

Faites un dépôt complet, de bout en bout, **avec votre propre numéro de téléphone** comme client :

1. **Nouveau dépôt** → Madame/Monsieur, votre nom, votre numéro WhatsApp
2. Comptez des pièces (linges, draps…), choisissez une formule avec séchage et repassage
3. Écrivez un commentaire, par exemple « faire attention à la chemise blanche »
4. Vérifiez que **le total correspond à ce que vous auriez facturé à la main**
5. Validez, puis sur le tableau de bord faites avancer la commande : *Déposé → En lavage → Prêt*
6. Appuyez sur **WhatsApp**, lisez le message en entier, envoyez-le-vous à vous-même
7. Faites *Retiré* : le système doit **refuser** tant que ce n'est pas payé
8. Encaissez, puis retirez

✅ **C'est bon si** le total est juste, si le message WhatsApp arrive correctement sur votre téléphone, et si le système vous a bien empêché de retirer sans encaisser.

> **Si le total est faux**, ce sont les tarifs qu'il faut corriger : *Paramètres → Tarifs*. Refaites ce test jusqu'à ce que le total soit juste. C'est l'étape la plus importante de tout ce document.

---

## Étape 6 — Tailscale sur l'ordinateur de la boutique *(internet nécessaire)*

C'est ce qui permet au boss d'entrer dans le système depuis chez lui, **sans exposer SpeedLinge sur internet**.

1. Téléchargez Tailscale (version Windows) sur [tailscale.com/download](https://tailscale.com/download) et installez-le.
2. Lancez-le et connectez-vous, par exemple avec un compte Google. **Retenez bien ce compte : le même servira sur la tablette.**
3. Dans les réglages de Tailscale, activez **« Run unattended »**, pour que la liaison tienne même sans personne devant l'ordinateur.
4. Double-cliquez sur **`demarrer.bat`** : il affiche les adresses du poste sans rien arrêter.
5. Si Windows demande d'autoriser PHP sur un nouveau réseau : cochez **« Réseaux privés »** et acceptez.

✅ **C'est bon si** la fenêtre affiche, sous « Acces du proprietaire », une adresse du type `http://100.x.x.x:8000` et la ligne `Internet : OK`. Fermez-la ensuite : cela n'arrête pas SpeedLinge.

**Notez cette adresse sur un papier**, vous en avez besoin à l'étape suivante.

---

## Étape 7 — Tailscale sur la tablette du boss *(internet nécessaire)*

1. Installez **Tailscale** depuis le Play Store (Android) ou l'App Store (iPad).
2. Connectez-vous avec **exactement le même compte** qu'à l'étape 6.
3. Activez la liaison (un seul bouton ; elle peut rester active en permanence).
4. Ouvrez Chrome et tapez l'adresse notée à l'étape 6 : `http://100.x.x.x:8000`
5. Connectez-vous en BOSS.
6. Menu du navigateur → **« Ajouter à l'écran d'accueil »** : SpeedLinge devient une icône.

**Test décisif :** coupez le Wi-Fi de la tablette, laissez seulement les données mobiles, et rouvrez SpeedLinge.

✅ **C'est bon si** SpeedLinge s'ouvre sur la tablette **en données mobiles**, sans le Wi-Fi de la boutique. C'est la preuve que le boss pourra travailler de chez lui.

---

## Étape 8 — Le compte WhatsApp

Le compte WhatsApp de SpeedLinge sert à écrire aux clients. Pour que **l'employé n'ait aucun contact avec les clients** :

- ✅ Le compte SpeedLinge est connecté **sur la tablette du boss** et sur le téléphone qui porte la puce.
- ❌ Le compte SpeedLinge **ne doit PAS** être connecté sur l'ordinateur de la boutique — ni WhatsApp Web, ni WhatsApp Desktop.

**Vérifiez maintenant sur l'ordinateur de la boutique :** ouvrez `web.whatsapp.com` dans le navigateur.

✅ **C'est bon si** la page demande de scanner un code QR. Si au contraire des conversations s'affichent, allez dans le menu → **Se déconnecter**.

---

## Étape 9 — L'ordinateur ne doit pas s'endormir

Le boss ne peut se connecter que si l'ordinateur de la boutique est **allumé et réveillé**. Le démarrage automatique de SpeedLinge, lui, est déjà en place depuis l'étape 4.

*Paramètres Windows → Système → Alimentation → Écran et veille* :

- « Mettre mon appareil en veille après » → **Jamais**
- l'écran, lui, peut s'éteindre : ce n'est pas gênant

**Test :** redémarrez l'ordinateur et attendez une minute sans rien toucher.

✅ **C'est bon si** la fenêtre SpeedLinge est revenue toute seule, sans que personne n'ait rien lancé, et si la tablette du boss arrive à se connecter.

---

## Étape 10 — Vider les données de démonstration

⚠️ **C'est le vrai départ. Cette commande efface tout : les fausses commandes, les faux clients, et aussi votre dépôt d'essai.** Ne la lancez qu'une fois, quand tout le reste fonctionne.

1. Arrêtez SpeedLinge : double-cliquez sur `bureau\Arreter SpeedLinge.vbs` et confirmez.
2. Touche Windows → `cmd` → Entrée.
3. Tapez :

```bash
cd C:\SpeedLinge\backend
```

```bash
php artisan migrate:fresh --seeder=EssentielSeeder
```

4. Rouvrez SpeedLinge avec l'icône du bureau.

✅ **C'est bon si** le tableau de bord est vide : 0 commande, 0 client, et les quatre colonnes sont vides.

---

## Étape 11 — Les vrais comptes et les vrais codes

Connectez-vous en **BOSS / `1234`**, puis allez dans **Paramètres → Employés et codes PIN**.

1. **Changez immédiatement le code de BOSS** (*Modifier* → nouveau code à 4 chiffres). Ne gardez jamais `1234`.
2. **Ajoutez les vrais employés** avec leur nom et un code à 4 chiffres, chacun le sien.
3. **Supprimez les deux profils de démonstration** : Fatouma Bio et Koffi Dossou.

> **Code du propriétaire oublié ?** Dans une Invite de commandes, dans `C:\SpeedLinge\backend` :
>
> ```bash
> php artisan speedlinge:pin "BOSS" 5678
> ```

✅ **C'est bon si** l'écran de connexion n'affiche plus que les vrais profils, et si chacun arrive à se connecter avec son propre code.

---

## Étape 12 — Vérifier les tarifs et le message

**Paramètres → Tarifs** : vérifiez chaque ligne par rapport à ce que vous facturez vraiment.

| | Prix attendu |
|---|---|
| 1 linge | 100 F |
| Drap, pull, serviette (l'unité) | 200 F |
| Séchage, de 1 à 25 pièces | 500 F (au-delà, l'accueil saisit le prix) |
| Repassage, la pièce | 200 F |
| Pressing | 1 000 F |

**Paramètres → Message WhatsApp et MoMo Pay** : ces champs sont **vides ou génériques à l'installation** (le vrai code MoMo n'est pas stocké dans le projet, pour ne pas le diffuser). Saisissez-les maintenant :

| Champ | Ce qu'il faut saisir |
|---|---|
| Heure limite de retrait | L'heure annoncée aux clients (ex. `19h30`) |
| Code marchand MoMo Pay | Le code marchand de la boutique, **sans** le montant ni le `#` — le système les ajoute |
| Nom du bénéficiaire | Le nom qui apparaît sur la capture de paiement du client |
| Signature des messages | Le nom signé en bas des messages WhatsApp |

> Le vrai code MoMo n'est écrit **nulle part dans le projet**, volontairement : il ne doit pas circuler avec les fichiers. Demandez-le au propriétaire. Si vous réinstallez sur une machine où SpeedLinge tournait déjà, vous le retrouverez dans l'ancien fichier `backend\.env`.

⚠️ **Tant que le code MoMo n'est pas saisi, les messages WhatsApp partiront avec `*000*00*000000` et le client ne pourra pas payer.** Vérifiez-le en envoyant un message d'essai à votre propre numéro.

✅ **C'est bon si** tout correspond à la réalité de la boutique.

---

## Étape 13 — Mettre les sauvegardes à l'abri

La sauvegarde est automatique : une copie par jour, les 30 dernières conservées, sans rien avoir à lancer. **Mais par défaut, les copies restent sur le même ordinateur que les données.** Un PC volé, un disque mort, un incendie — et tout part ensemble, sauvegardes comprises.

Cette étape déplace les copies dans un dossier synchronisé. Elle prend deux minutes et c'est la plus importante de toutes.

**1. Installez Google Drive ou OneDrive sur le PC de la boutique** et connectez-le au compte du patron.
OneDrive est déjà présent sur Windows 11 : il suffit de se connecter. Google Drive se télécharge sur `google.com/drive/download`.

**2. Créez un dossier** `SpeedLinge` dans le dossier synchronisé, par exemple :

```
C:\Users\<nom-du-PC>\OneDrive\Sauvegardes SpeedLinge
```

**3. Dans l'application : Paramètres → Sauvegarde automatique.**
Collez ce chemin dans le champ **« Dossier où sont rangées les copies »**, puis **Enregistrer les réglages**.

> Si le chemin est faux ou inaccessible, l'application le dit **tout de suite**, en rouge sous le champ. Tant qu'il n'y a pas de message rouge, le dossier est bon.

**4. Appuyez sur « Sauvegarder maintenant ».**

✅ **C'est bon si** un fichier `speedlinge-2026-11-05_17h27.sqlite` (avec la date du jour) apparaît dans le dossier, **et** que l'icône de synchronisation passe au vert à côté.

Ensuite, plus rien à faire : chaque jour une copie se crée et remonte toute seule dans le nuage. Si aucune sauvegarde n'a eu lieu depuis 2 jours, une **alerte rouge** apparaît sur le tableau de bord du boss.

> **Si le patron ne veut pas de compte dans le nuage :** laissez le dossier par défaut et branchez une clé USB en permanence, avec le dossier de sauvegarde dessus (`E:\Sauvegardes SpeedLinge`). C'est moins pratique — il faut que la clé reste branchée — mais ça met quand même les données à l'abri d'un disque mort.

---

## Vous êtes prêt

Le premier vrai client peut arriver.

### Chaque matin

Rien à faire : l'ordinateur s'allume, SpeedLinge s'ouvre. Si quelqu'un a fermé la fenêtre, l'icône du bureau la rouvre.

### Pendant la première semaine, notez trois choses

Sur un cahier, chaque soir :

1. **Un client a-t-il contesté son compte de pièces ?** (combien de fois)
2. **La caisse était-elle juste le soir ?** (comparez l'argent du tiroir avec ce que le système dit avoir encaissé en espèces)
3. **Le boss a-t-il envoyé tous les messages « lessive prête » ?** (ou en a-t-il oublié)

Ces trois réponses décideront des prochaines améliorations : un reçu de dépôt envoyé au client, une clôture de caisse le soir, ou un écran listant les messages à envoyer. Tant qu'on n'a pas ces réponses, ce serait construire à l'aveugle.

---

## Si quelque chose ne va pas

| Problème | Quoi faire |
|---|---|
| La fenêtre SpeedLinge a été fermée | Double-cliquez sur l'icône du bureau. Aucune donnée n'est perdue. |
| L'icône ne fait rien | Lancez `demarrer.bat` : il affiche la raison en clair. |
| « Serveur injoignable » sur la tablette | L'ordinateur de la boutique est éteint ou en veille. |
| La tablette ne se connecte plus de l'extérieur | Ouvrez Tailscale sur les deux appareils et vérifiez qu'ils sont connectés au **même compte**. |
| Un employé ne peut plus se connecter | Après 5 codes faux, le profil est bloqué **une minute**. Attendez, puis réessayez. |
| Le total d'un dépôt est faux | *Paramètres → Tarifs*. Les commandes déjà enregistrées gardent leur ancien prix. |
| Alerte rouge « sauvegarde manquante » | *Paramètres → Sauvegarde → Sauvegarder maintenant*, et vérifiez que le dossier existe. |

Le détail complet est dans le [README, section 8](README.md#8-en-cas-de-problème).
