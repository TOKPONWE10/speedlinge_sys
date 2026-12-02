# SpeedLinge — Système de gestion de la buanderie

Application de gestion pour **SpeedLinge** (Parakou, Quartier Arafat) : dépôts de linge, suivi des commandes, paiements, clients et consommables de la boutique.

Deux postes de travail :

- **L'accueil** travaille sur **l'ordinateur de la boutique**, qui fait aussi office de serveur. Il fonctionne **sans internet**.
- **Le propriétaire** travaille sur **sa tablette**, depuis la boutique ou de n'importe où, grâce à un réseau privé (voir la [section 5](#5-le-propriétaire-à-distance-hors-de-la-boutique)).

Les deux voient les mêmes données en même temps : elles sont écrites à un seul endroit, l'ordinateur de la boutique.

---

## Aperçu

**Tableau de bord** — les commandes suivent le trajet réel du linge : *Déposé → En lavage → Prêt → Retiré*. Un appui fait passer une commande à l'étape suivante.

![Tableau de bord](captures/2-tableau-de-bord.png)

**Le message « votre lessive est prête »** — rédigé tout seul à partir de la commande : le détail des pièces, le total, l'heure limite, et le code MoMo Pay avec le montant déjà inséré. Il reste à appuyer sur *Envoyer*.

![Message WhatsApp](captures/4-message-whatsapp.png)

**Nouveau dépôt** — on compte les pièces avec le client, on choisit la formule, on note son commentaire. Le total se calcule au fur et à mesure, et il est **recalculé côté serveur** à l'enregistrement.

![Nouveau dépôt](captures/3-nouveau-depot.png)

**Produits** — aucune quantité à tenir à jour : quand un bidon se termine, l'accueil appuie sur le bouton et le propriétaire le voit sur son tableau de bord jusqu'à ce qu'il l'ait racheté.

![Produits](captures/7-produits.png)

**Statistiques** *(propriétaire uniquement)* — chiffre d'affaires, encaissé, panier moyen, comparés à la même période du mois précédent.

![Statistiques](captures/5-statistiques.png)

**Connexion par code PIN** et **affichage adapté à la tablette** — menu latéral sur ordinateur, onglets en bas sur tablette en portrait.

| | |
|:---:|:---:|
| ![Connexion](captures/1-connexion.png) | ![Tablette](captures/6-tablette.png) |

---

> **Vous installez SpeedLinge dans la boutique pour la première fois ?**
> Suivez [MISE-EN-ROUTE.md](MISE-EN-ROUTE.md) : les 13 étapes dans l'ordre, avec une vérification après chacune.
> Ce README-ci est la référence complète, à consulter ensuite au besoin.

## Sommaire

1. [Ce qu'il faut installer (une seule fois)](#1-ce-quil-faut-installer-une-seule-fois)
2. [Installer SpeedLinge](#2-installer-speedlinge)
3. [Utiliser SpeedLinge au quotidien](#3-utiliser-speedlinge-au-quotidien)
4. [Connecter un autre appareil dans la boutique](#4-connecter-un-autre-appareil-dans-la-boutique)
5. [Le propriétaire à distance](#5-le-propriétaire-à-distance-hors-de-la-boutique)
6. [Réglages courants](#6-réglages-courants)
7. [Sauvegarder les données](#7-sauvegarder-les-données)
8. [En cas de problème](#8-en-cas-de-problème)
9. [Informations techniques](#9-informations-techniques)

---

## 1. Ce qu'il faut installer (une seule fois)

Sur l'ordinateur de la boutique (Windows), il faut trois logiciels gratuits. Cette étape demande internet **une seule fois** ; ensuite SpeedLinge fonctionne hors ligne.

| Logiciel | À quoi il sert | Où le trouver |
|---|---|---|
| **PHP 8.2 ou plus récent** | Fait tourner le serveur | Le plus simple : installer [XAMPP](https://www.apachefriends.org/fr/) (PHP est inclus) |
| **Composer** | Installe les composants PHP | [getcomposer.org](https://getcomposer.org/download/) → « Composer-Setup.exe » |
| **Node.js (version LTS)** | Prépare l'interface | [nodejs.org](https://nodejs.org/fr) → bouton « LTS » |

> **Important pour PHP :** l'extension SQLite doit être activée. Ouvrez le fichier `php.ini` (avec XAMPP : `C:\xampp\php\php.ini`), cherchez les lignes `;extension=pdo_sqlite` et `;extension=sqlite3`, et **supprimez le point-virgule** au début. Enregistrez.

Pour vérifier que tout est prêt, ouvrez l'« Invite de commandes » (touche Windows, tapez `cmd`) et tapez ces trois commandes, une par une. Chacune doit afficher un numéro de version :

```bash
php -v
```

```bash
composer --version
```

```bash
node -v
```

---

## 2. Installer SpeedLinge

### Méthode simple (recommandée)

Dans le dossier `Sys_SpeedLinge`, **double-cliquez sur `installer.bat`**.

Le script installe tout, crée la base de données avec des données de démonstration, et prépare l'interface. Cela prend quelques minutes. À la fin, le message « Installation terminée ! » s'affiche.

### Méthode manuelle (commande par commande)

Si vous préférez (ou si le script échoue), ouvrez une Invite de commandes **dans le dossier `backend`** et tapez :

```bash
composer install
```

```bash
copy .env.example .env
```

```bash
php artisan key:generate
```

```bash
php artisan migrate --seed
```

(Si on vous demande de créer le fichier de base de données, répondez `yes`.)

Puis, **dans le dossier `frontend`** :

```bash
npm install
```

```bash
npm run build
```

---

## 3. Utiliser SpeedLinge au quotidien

### Démarrer

**Rien à faire.** L'ordinateur de la boutique s'allume, et SpeedLinge s'ouvre tout seul dans une fenêtre d'application : ni barre d'adresse, ni onglets, ni fenêtre noire.

- Si la fenêtre a été fermée dans la journée, **un double-clic sur l'icône `SpeedLinge`** du bureau la rouvre. Fermer la fenêtre n'arrête pas le serveur : le propriétaire reste joignable depuis chez lui.
- Deux double-clics de suite n'ouvrent pas deux fenêtres et ne lancent pas un second serveur.
- Si le démarrage dépasse trois secondes, un message « SpeedLinge démarre, un instant… » s'affiche et se ferme tout seul.

L'icône et le démarrage automatique s'installent en une fois avec **`preparer-ce-poste.bat`** (le même fichier sert à tout annuler).

> **Il n'y a pas d'icône d'arrêt sur le bureau**, volontairement : un clic de trop couperait l'accès du propriétaire. Pour arrêter le serveur sans éteindre l'ordinateur — avant une mise à jour, par exemple — double-cliquez sur `bureau\Arreter SpeedLinge.vbs`, qui demande confirmation.

> Les adresses pour la tablette et pour le propriétaire à distance restent affichées par `demarrer.bat`, qui sert aussi à diagnostiquer : si l'icône ne fait rien, lancez-le, la fenêtre noire dira pourquoi. Quand le serveur tourne déjà, il affiche les adresses et s'arrête là, sans rien relancer.

### Démarrer en mode fenêtre visible

**Double-cliquez sur `demarrer.bat`.**

- Une fenêtre noire s'ouvre : **ne la fermez pas** tant que la boutique est ouverte. Vous pouvez la **réduire** (bouton « − »), elle continue de travailler.
- Le navigateur s'ouvre automatiquement sur SpeedLinge : c'est le poste de l'accueil, rien d'autre à faire.
- La fenêtre affiche aussi les adresses pour les autres appareils : celle du Wi-Fi de la boutique (par exemple `http://192.168.1.20:8000`) et, si Tailscale est installé, celle du propriétaire à distance.

Pour arrêter SpeedLinge le soir : fermez la fenêtre noire.

Ce mode n'est plus nécessaire au quotidien : il sert à lire les adresses réseau et à voir les erreurs en clair. Le démarrage automatique, lui, est posé par `preparer-ce-poste.bat`.

> Réglez aussi Windows pour que l'ordinateur ne se mette **jamais en veille** : *Paramètres → Système → Alimentation → Écran et veille → « Jamais »* (pour la mise en veille, l'écran peut s'éteindre). Un ordinateur en veille coupe l'accès du propriétaire.

> Équivalent en ligne de commande, dans le dossier `backend` :
>
> ```bash
> php artisan serve --host=0.0.0.0 --port=8000
> ```

### Les écrans

| Écran | Ce qu'on y fait |
|---|---|
| **Connexion** | Chacun touche son profil puis tape **son code PIN à 4 chiffres**. Après 5 codes faux, le profil est bloqué une minute. « Changer de profil » en bas du menu. |
| **Tableau de bord** | Chiffres du jour, et les commandes rangées en 4 colonnes : *Déposé → En lavage → Prêt → Retiré*. Le bouton sous chaque carte fait passer la commande à l'étape suivante. Toucher une carte ouvre sa fiche (détail, commentaire, paiements). La barre de recherche retrouve une commande par nom, téléphone ou numéro quand le client vient récupérer. |
| **Nouveau dépôt** | Madame/Monsieur, nom et téléphone WhatsApp du client ; nombre de linges, serviettes, draps et pulls (+ / −) ; formule (lavage simple, + séchage, + repassage avec le nombre de pièces à repasser) ; pressing ; commentaire du client. Le total se calcule tout seul. Un client déjà connu est reconnu par son numéro. |
| **Clients** | Recherche par nom ou téléphone. Le propriétaire voit l'historique complet et le total dépensé ; l'accueil voit le linge encore à la boutique. |
| **Produits** | La liste des consommables (détergent, adoucissant, sachets, cintres…). Aucune quantité n'est comptée : quand un produit se termine, l'accueil appuie sur **« Ce produit se termine »** et le propriétaire le voit aussitôt sur son tableau de bord. Lui seul peut clôturer le signalement — **« Je l'ai racheté »** — et créer, renommer ou retirer un produit. Chaque signalement reste dans l'historique avec qui l'a fait et quand. |
| **Statistiques** *(propriétaire)* | Pour chaque mois : chiffre d'affaires, encaissé, nombre de dépôts et panier moyen, comparés à la même période du mois précédent ; dépôts jour par jour, jours les plus chargés (du mardi au dimanche), formules, pièces lavées, moyens de paiement, meilleurs clients, travail de chaque employé. Tout est calculé à partir des dépôts et paiements enregistrés. |
| **Paramètres** *(propriétaire)* | Modifier les tarifs, ajouter un type de pièce (couverture, rideau…), le message WhatsApp et le code MoMo, la fidélité, les employés et leurs codes PIN, et suivre les **sauvegardes**. |

Sur tablette en portrait, les écrans du propriétaire sont regroupés dans l'onglet **Gestion** en bas.

### Qui voit quoi

Le propriétaire est l'**administrateur** : il peut tout faire, y compris le travail de l'accueil (enregistrer un dépôt, encaisser, faire avancer une commande). L'accueil, lui, voit ce dont il a besoin pour servir les clients — pas la gestion de la boutique.

| | Accueil | Propriétaire |
|---|:---:|:---:|
| Enregistrer un dépôt, encaisser, faire avancer les commandes | ✅ | ✅ |
| Retrouver une commande en cours ou retirée aujourd'hui | ✅ | ✅ |
| Fiche d'un client : nom, téléphone, linge encore à la boutique | ✅ | ✅ |
| Signaler qu'un produit se termine et voir l'historique | ✅ | ✅ |
| Chiffres du jour sur le tableau de bord | ✅ | ✅ |
| Historique d'un client : anciennes commandes, total dépensé | ❌ | ✅ |
| Commandes retirées les jours précédents | ❌ | ✅ |
| Clôturer un signalement (« Je l'ai racheté ») | ❌ | ✅ |
| Créer, renommer ou retirer un produit de la liste | ❌ | ✅ |
| Envoyer le message WhatsApp « votre lessive est prête » | ❌ | ✅ |
| Statistiques du mois | ❌ | ✅ |
| Paramètres : tarifs, message, fidélité, employés, sauvegardes | ❌ | ✅ |

Ce n'est pas qu'un bouton caché : **le serveur refuse lui-même** ces actions à un profil employé, même si quelqu'un tape l'adresse directement dans le navigateur.

**Bon à savoir :**

- Les écrans se mettent à jour **automatiquement toutes les 4 secondes** : ce qui est fait sur la tablette apparaît sur l'ordinateur, et inversement.
- Le paiement se fait normalement **au retrait** (choix par défaut au dépôt). Quand on passe une commande à *Retiré* sans qu'elle soit payée, la fiche s'ouvre pour **encaisser** : il est impossible de marquer une commande retirée tant qu'elle n'est pas entièrement payée.
- Paiement **MoMo** : SpeedLinge affiche ce qu'il faut vérifier sur la capture d'écran du client (date, heure, montant, nom du bénéficiaire). Le bouton *Encaisser* ne s'active qu'après avoir coché « J'ai vérifié la capture ».
- **Le propriétaire est prévenu** dès qu'une commande passe en *Prêt* : un petit son se fait entendre et le nombre de lessives à annoncer s'affiche dans l'onglet du navigateur — `(2) SpeedLinge`. Il n'a donc pas besoin de fixer l'écran. Il faut que SpeedLinge reste **ouvert dans un onglet** de la tablette.
- Le bouton **« WhatsApp »** apparaît sur les commandes *Prêt*, **uniquement pour le propriétaire**. Il affiche le message « Votre lessive est prête » déjà rédigé (détail, total, heure limite, code MoMo Pay avec le montant, signature). On peut le modifier, puis *Ouvrir WhatsApp* : il reste à appuyer sur *Envoyer*. L'appareil doit avoir internet **à ce moment-là** ; le reste de SpeedLinge n'en a pas besoin.
- Les commandes retirées restent visibles dans la colonne *Retiré* jusqu'au soir, puis dans l'historique du client.
- **Sauvegarde** : une copie complète des données est enregistrée automatiquement chaque jour dans `Documents\Sauvegardes SpeedLinge`. Si aucune sauvegarde n’a eu lieu depuis 2 jours, une alerte rouge s’affiche sur le tableau de bord du propriétaire.
- **Fidélité** : quand un client connu fait son 10ᵉ dépôt (puis 20ᵉ, 30ᵉ…), l'écran de dépôt l'annonce et applique automatiquement **10 % de réduction**. La réduction apparaît sur la fiche et dans le message WhatsApp. Réglable ou désactivable dans *Paramètres*.

---

## 4. Connecter un autre appareil dans la boutique

L'accueil n'a rien à connecter : il travaille directement sur l'ordinateur. Cette étape ne sert que pour un **deuxième appareil sur place** (tablette du propriétaire quand il est à la boutique, téléphone de dépannage, deuxième poste).

1. L'appareil doit être sur **le même Wi-Fi** que l'ordinateur.
2. Ouvrez Chrome (ou un autre navigateur).
3. Tapez l'adresse affichée par `demarrer.bat`, par exemple `http://192.168.1.20:8000`.
4. Astuce : dans le menu du navigateur, choisissez **« Ajouter à l'écran d'accueil »** pour avoir une icône SpeedLinge.

L'affichage s'adapte tout seul : menu à gauche sur un ordinateur ou une tablette en paysage, onglets en bas sur une tablette en portrait ou un téléphone.

**Si l'appareil n'arrive pas à se connecter :**

- **Pare-feu Windows** : au premier lancement, Windows demande s'il faut autoriser PHP. Cochez **« Réseaux privés »** et cliquez sur *Autoriser*. Si vous avez refusé par erreur : Panneau de configuration → Pare-feu Windows → « Autoriser une application » → cochez PHP (réseaux privés).
- Le Wi-Fi de l'ordinateur doit être réglé en **réseau privé** (Paramètres → Réseau et Internet → Wi-Fi → Propriétés).
- **Adresse qui change** : l'adresse de l'ordinateur peut changer après un redémarrage de la box. Pour l'éviter, demandez à la personne qui gère votre box de faire une « réservation d'adresse IP » (DHCP) pour l'ordinateur.

---

## 5. Le propriétaire à distance (hors de la boutique)

L'accueil travaille sur l'ordinateur de la boutique. Le propriétaire, lui, doit pouvoir entrer dans le système **depuis sa tablette, de n'importe où** — notamment pour envoyer les messages WhatsApp « votre lessive est prête ».

Pour cela, on relie sa tablette à l'ordinateur de la boutique par un **réseau privé (Tailscale)**. C'est gratuit, et **le système n'est jamais visible sur internet** : seuls les appareils que vous avez ajoutés peuvent le joindre.

**Ce qu'il faut de chaque côté :**

| | Internet | Remarque |
|---|---|---|
| **Ordinateur de la boutique** (accueil) | oui, en permanence | C'est lui qui garde les données. Sans internet, l'accueil continue de travailler normalement ; c'est seulement l'accès du propriétaire qui est coupé. |
| **Tablette du propriétaire** | oui, en permanence | Sauf quand il est à la boutique : le Wi-Fi local suffit. |

L'ordinateur doit donc rester **allumé, non mis en veille, avec SpeedLinge démarré** pendant les heures d'ouverture — voir le démarrage automatique en [section 3](#3-utiliser-speedlinge-au-quotidien).

### À installer une seule fois

**Sur l'ordinateur de la boutique :**

1. Téléchargez Tailscale sur [tailscale.com/download](https://tailscale.com/download) (version Windows) et installez-le.
2. Lancez-le et connectez-vous (avec un compte Google, par exemple). **Utilisez le même compte sur tous les appareils.**
3. Dans les réglages de Tailscale, activez **« Run unattended »** (fonctionner sans utilisateur connecté), pour que la liaison tienne même après un redémarrage.
4. Relancez `demarrer.bat` : la fenêtre affiche maintenant une adresse supplémentaire du type `http://100.x.x.x:8000` — c'est l'adresse à distance.
5. Si Windows demande d'autoriser PHP sur un nouveau réseau, cochez **« Réseaux privés »** et acceptez.

**Sur la tablette du propriétaire :**

1. Installez **Tailscale** depuis le Play Store (Android) ou l'App Store (iPad), et connectez-vous avec le **même compte**.
2. Activez la liaison (un seul bouton dans l'application ; elle peut rester active en permanence).
3. Ouvrez Chrome et tapez l'adresse `http://100.x.x.x:8000` notée à l'étape 4.
4. Menu du navigateur → **« Ajouter à l'écran d'accueil »** : SpeedLinge devient une icône, comme une vraie application.

> La même tablette sert aussi **dans la boutique** : sur le Wi-Fi local, l'adresse `http://192.168.1.20:8000` fonctionne. Avec Tailscale activé, l'adresse `http://100.x.x.x:8000` marche **partout**, boutique comprise : le plus simple est de garder celle-là sur l'écran d'accueil.

### Au quotidien

- Le propriétaire se connecte avec **son profil et son code PIN**, comme en boutique, et voit tout : commandes, statistiques, paramètres, et le bouton **WhatsApp** sur les commandes prêtes.
- **Il est prévenu quand une lessive devient prête** : un son et un compteur dans l'onglet (`(2) SpeedLinge`). Il garde simplement SpeedLinge ouvert dans un onglet de la tablette.
- **Tout le monde travaille en même temps sur les mêmes données.** Ce que l'accueil enregistre sur l'ordinateur apparaît sur la tablette du propriétaire en 4 secondes, et inversement. Si deux personnes agissent sur la même commande, le système garde la première action et prévient la seconde (« cette commande est déjà entièrement payée »).
- Les employés n'ont **rien à installer** : ils travaillent sur l'ordinateur de la boutique comme avant.
- Au démarrage, `demarrer.bat` indique en clair si Tailscale est bien connecté et si internet répond. En cas de problème, la fenêtre dit quoi faire.
- Si internet tombe à la boutique, l'accueil continue de travailler normalement ; seul l'accès à distance est interrompu, et il revient tout seul avec la connexion.
- **Consommation de données :** faible. Quand rien ne change, le serveur ne renvoie aucune donnée, seulement un accusé de quelques octets.

### Sécurité

- Le système **n'a aucune adresse publique** : impossible de tomber dessus par hasard ou de le chercher sur internet.
- Seuls les appareils connectés à **votre compte Tailscale** peuvent l'atteindre. Si un téléphone est perdu, retirez-le depuis [login.tailscale.com](https://login.tailscale.com) : il n'a plus accès.
- Gardez un **mot de passe solide sur le Wi-Fi de la boutique**, et ne le donnez pas aux clients.

---

## 6. Réglages courants

La plupart des réglages se font dans l'écran **Paramètres** (profil propriétaire). Les commandes ci-dessous se tapent dans une Invite de commandes ouverte **dans le dossier `backend`**.

### Employés et codes PIN

Dans **Paramètres → Employés et codes PIN** : *Ajouter* (nom, rôle, code à 4 chiffres) ou *Modifier* (changer le code, le rôle, désactiver temporairement un employé) ou **Supprimer le compte** d’un ancien employé : il ne peut plus se connecter et disparaît des listes, mais son nom reste dans l’historique des commandes qu’il a enregistrées. On ne peut supprimer ni son propre compte, ni le dernier propriétaire. Quand un code est changé, l'employé doit se reconnecter sur ses appareils.

Codes des profils de démonstration — **à changer tout de suite** :

| Profil | Code |
|---|---|
| BOSS (propriétaire) | `1234` |
| Fatouma Bio | `1111` |
| Koffi Dossou | `2222` |

**Code du propriétaire oublié ?** Sur l'ordinateur de la boutique :

```bash
php artisan speedlinge:pin "BOSS" 5678
```

Voir la liste des profils :

```bash
php artisan speedlinge:employes
```

### Ajouter le logo

Enregistrez le logo (fond blanc) sous le nom **`logo.png`** dans le dossier `backend\public`. Il apparaît sur l'écran de connexion (actualisez la page). Sans ce fichier, le nom « SpeedLinge » s'affiche à la place.

### Démarrer avec une base vide (sans les exemples)

L'installation ajoute des clients, deux mois de commandes et des produits **de démonstration**, ainsi que 3 profils : BOSS (propriétaire) et 2 employés fictifs. Avant d'utiliser SpeedLinge pour de vrai :

```bash
php artisan migrate:fresh --seeder=EssentielSeeder
```

> ⚠️ Cette commande **efface toutes les données** (commandes, clients, produits). Ne la lancez qu'au début.
> Elle recrée les tarifs et les 3 profils d’exemple : connectez-vous en BOSS (code `1234`), changez son code, ajoutez les vrais employés et désactivez les exemples dans *Paramètres*.

### Les tarifs

| Catégorie | Prix | Calcul |
|---|---|---|
| `linge` | 100 F | par pièce lavée |
| `serviette`, `drap`, `pull` | 200 F | par pièce lavée |
| `sechage` | 500 F | forfait de 1 à 25 pièces ; **au-delà de 25 pièces, l'accueil saisit le prix** lors du dépôt |
| `repassage` | 200 F | par pièce repassée |
| `pressing` | 1 000 F | par pièce |

Ils se modifient dans **Paramètres → Tarifs**. On peut aussi y ajouter un type de pièce (couverture, rideau…) qui apparaît aussitôt dans l'écran de dépôt, ou masquer un type qui ne sert plus. Le nouveau prix s'applique aux **nouveaux dépôts** ; les commandes existantes gardent leur prix.

### Message WhatsApp, MoMo Pay et fidélité

Dans **Paramètres** : heure limite de retrait, signature, code marchand MoMo Pay, nom du bénéficiaire à vérifier sur les captures, et programme de fidélité (tous les combien de dépôts, pourcentage de réduction, ou désactivé).

Les valeurs de départ viennent de la fin du fichier `backend\.env` (`SPEEDLINGE_HEURE_RETRAIT`, `SPEEDLINGE_MOMO_CODE`, `SPEEDLINGE_MOMO_BENEFICIAIRE`, `SPEEDLINGE_SIGNATURE`) ; ce qui est enregistré dans Paramètres a priorité.

### La liste des produits

Dans **Produits → Nouveau produit** : saisissez simplement le nom de chaque consommable que la boutique rachète (détergent, adoucissant, sachets de livraison, cintres, détachant…). Rien d'autre n'est demandé — ni unité, ni quantité, ni seuil.

Ensuite, l'accueil appuie sur **« Ce produit se termine »** dès qu'un bidon touche à sa fin. Le produit remonte en tête de liste, s'affiche en rouge sur le tableau de bord du propriétaire, et y reste jusqu'à ce que celui-ci appuie sur **« Je l'ai racheté »**. Un second appui de l'accueil ne crée pas de doublon.

---

## 7. Sauvegarder les données

Toutes les données sont dans **un seul fichier** : `backend\database\database.sqlite`.

### C'est automatique

SpeedLinge en fait une copie complète **une fois par jour**, sans rien faire de votre côté :

- la copie part le soir après 19h, ou au démarrage suivant si l'ordinateur était éteint ;
- elle est enregistrée dans **`Documents\Sauvegardes SpeedLinge`** — à remplacer par un dossier Google Drive ou OneDrive dans *Paramètres*, voir plus bas ;
- les **30 derniers jours** sont conservés, les plus anciennes copies sont effacées ;
- la copie se fait même pendant que des employés travaillent, sans les bloquer.

Dans **Paramètres → Sauvegarde automatique**, le propriétaire voit la date de la dernière copie, peut changer le dossier et lancer une sauvegarde immédiate avec **Sauvegarder maintenant**. Si plus rien n'a été sauvegardé depuis 2 jours, une **alerte rouge** apparaît sur le tableau de bord.

> En ligne de commande : `php artisan speedlinge:sauvegarder`

### Restaurer une sauvegarde

1. Arrêtez SpeedLinge : `bureau\Arreter SpeedLinge.vbs`, et confirmez.
2. Ouvrez `Documents\Sauvegardes SpeedLinge` et copiez le fichier voulu (le nom contient la date).
3. Collez-le dans `backend\database`, puis renommez-le **`database.sqlite`** (remplacez l'ancien).
4. Rouvrez SpeedLinge avec l'icône du bureau.

### Mettre les copies hors de la boutique

Par défaut, les sauvegardes sont sur le **même ordinateur** que les données : elles protègent d'une fausse manœuvre, pas d'un vol ni d'un incendie.

La solution tient en un champ : dans **Paramètres → Sauvegarde automatique**, remplacez le dossier par un dossier synchronisé Google Drive ou OneDrive, par exemple `C:\Users\<nom>\OneDrive\Sauvegardes SpeedLinge`. Chaque copie quotidienne remonte alors dans le nuage toute seule.

Le dossier saisi est **vérifié à l'enregistrement** : SpeedLinge le crée s'il n'existe pas et y écrit un fichier d'essai. Si le disque est débranché ou le chemin faux, l'erreur s'affiche tout de suite sous le champ, au lieu de se découvrir deux jours plus tard par l'alerte du tableau de bord.

---

## 8. En cas de problème

| Problème | Solution |
|---|---|
| `php` n'est pas reconnu | PHP n'est pas installé ou pas dans le « PATH ». Avec XAMPP, ajoutez `C:\xampp\php` à la variable d'environnement PATH, puis rouvrez l'invite de commandes. |
| « could not find driver » | L'extension SQLite n'est pas activée : voir la note de la [section 1](#1-ce-quil-faut-installer-une-seule-fois). |
| La page affiche « L'interface n'est pas encore compilée » | Dans le dossier `frontend`, lancez `npm run build`. |
| Bandeau rouge « Serveur injoignable » | L'ordinateur de la boutique est éteint ou en veille, le serveur a été arrêté, ou la tablette n'est plus sur le Wi-Fi. Rallumer l'ordinateur suffit : SpeedLinge repart tout seul. |
| « Session expirée. Reconnectez-vous » | Le code de l'employé a été changé, son profil désactivé, ou l'appareil n'a pas servi depuis 30 jours : se reconnecter avec le code. |
| « Trop d'essais » | 5 codes faux de suite : attendre une minute. Code oublié : le propriétaire le change dans *Paramètres* (ou `php artisan speedlinge:pin`). |
| Un profil « sans code » dans Paramètres | Profil créé avant l'arrivée des codes PIN : cliquez *Modifier* et donnez-lui un code. |
| Le port 8000 est déjà utilisé | SpeedLinge tourne déjà dans une autre fenêtre : fermez-la, ou utilisez celle-ci. |
| Mettre l'ordinateur en veille | À éviter pendant les heures d'ouverture : Paramètres → Système → Alimentation → « Mise en veille : jamais » (sur secteur). |

---

## 9. Informations techniques

*Cette section s'adresse aux développeurs.*

### Architecture

```
Sys_SpeedLinge/
├── backend/     Laravel 12 — API REST + base SQLite, sert aussi l'interface compilée
├── frontend/    React 19 + Vite + Tailwind CSS 4
├── .vscode/     Tâches VS Code (serveurs, tests, compilation) et extensions conseillées
├── bureau/      Lanceur sans fenêtre noire (SpeedLinge.vbs, arrêt, icône, raccourcis)
├── installer.bat
├── demarrer.bat                Démarrage visible — sert aux adresses et au diagnostic
├── preparer-ce-poste.bat       Icône du bureau + démarrage automatique (ou les retire)
├── MISE-EN-ROUTE.md            Les 13 étapes de l'installation en boutique
└── README.md
```

- `npm run build` compile l'interface dans `backend/public/app`. Laravel renvoie `public/app/index.html` pour toute URL qui n'est pas une route API (`routes/web.php`).
- Synchronisation entre appareils par **polling toutes les 4 s** (`frontend/src/lib/usePolling.js`), pas de WebSocket.
- Les polices (Inter, Space Grotesk) sont embarquées via `@fontsource` : aucune ressource externe n'est chargée.
- Connexion : `POST /api/connexion` vérifie le code PIN (haché en base, 5 essais par minute) et renvoie un jeton de session ; seule son empreinte SHA-256 est stockée (`jetons_employes`). Le jeton est envoyé en `Authorization: Bearer` (`app/Http/Middleware/IdentifierEmploye.php`) et expire après 30 jours d'inactivité. Les routes de gestion passent en plus par `ReserveProprietaire`. L'application reste prévue pour le réseau local de la boutique (HTTP sans TLS).
- Séparation des rôles : en plus des routes `(P)`, deux contrôleurs adaptent leur réponse au rôle — `ClientController` (l'accueil ne reçoit ni le total dépensé ni les commandes retirées) et `CommandeController` (l'accueil ne reçoit que les commandes en cours ou retirées le jour même ; `show` répond `403` au-delà). Le filtrage est fait **côté serveur**, l'interface ne fait que masquer les boutons correspondants.
- Alerte du propriétaire (`frontend/src/lib/alerte.js`) : à chaque rafraîchissement, les commandes passées en `pret` depuis le tour précédent déclenchent un son (Web Audio) et un compteur dans `document.title`. L'API `Notification` n'est utilisée que si le navigateur l'autorise — en HTTP elle ne l'est pas, d'où le repli sur le son et le titre.
- Accès distant : le serveur écoute sur `0.0.0.0`, il est donc joignable sur le réseau local **et** sur le réseau privé Tailscale, sans rien exposer sur internet. Les réponses `GET` de l'API portent un `ETag` (`ReponseInchangee`) : quand rien n'a changé, le serveur répond `304` et n'envoie aucune donnée — utile sur les données mobiles du propriétaire.
- Sauvegarde : `app/Services/Sauvegarde.php` (copie SQLite par `VACUUM INTO`, cohérente sans verrouiller la base), déclenchée après la réponse HTTP par `SauvegardeQuotidienne` — aucune tâche planifiée Windows n'est nécessaire.
- La fidélité (`Tarification::remiseFidelite`) est appliquée côté serveur ; réglages dans la table `parametres` (valeurs par défaut : `config/speedlinge.php`).
- Statistiques : chiffre d'affaires = total des commandes créées sur la période ; encaissé = paiements reçus. Les jours de la semaine vont du mardi au dimanche (fermé le lundi). Le mois en cours est comparé au même nombre de jours du mois précédent.
- Le montant d'une commande est toujours **recalculé côté serveur** à partir de la table `tarifs`.
- Les téléphones sont normalisés (chiffres seuls, sans l'indicatif 229, préfixe `01` ajouté aux anciens numéros à 8 chiffres) pour qu'un client soit reconnu quelle que soit la saisie.

### Mode développement

#### Avec VS Code (recommandé)

Ouvrez le dossier `Sys_SpeedLinge` dans VS Code. Tout passe par **Terminal → Exécuter la tâche…** :

| Tâche | Ce qu'elle fait | Raccourci |
|---|---|---|
| **▶ Développement (Laravel + Vite)** | Lance les deux serveurs en parallèle | `Ctrl+Maj+B` |
| **✔ Tests (serveur)** | Les 18 tests : prix, droits, paiements, sauvegarde | `Ctrl+Maj+P` → *Run Test Task* |
| **✔ Vérifier le code (interface)** | oxlint sur le code React | |
| **📦 Compiler l'interface pour la boutique** | `npm run build` | |
| **💾 Sauvegarder la base maintenant** | Copie immédiate | |
| **👤 Liste des profils et des codes** | Tableau des employés | |
| **⚠ EFFACER TOUT…** | Réinitialisation (démo ou base vide) | |

Pour arrêter les serveurs : la corbeille du terminal concerné, ou `Ctrl+C` dedans.

#### Sans VS Code

Dans deux invites de commandes séparées :

```bash
cd backend
php artisan serve
```

```bash
cd frontend
npm run dev
```

> ⚠️ En PowerShell, `cd backend && php artisan serve` ne fonctionne pas : `&&` n'existe pas en PowerShell 5.1. Tapez les deux lignes séparément.

#### Les deux adresses, à ne pas confondre

| Adresse | Quoi | Quand |
|---|---|---|
| `http://localhost:5173` | Vite — **recharge à chaque modification** | Pendant le développement |
| `http://localhost:8000` | Laravel — sert l'interface **compilée** | C'est ce que voit la boutique |

Vite relaie `/api` vers Laravel (port 8000), les deux partagent donc la même base.

#### La règle d'or

**Après toute modification de l'interface, il faut recompiler :**

```bash
cd frontend
npm run build
```

Sans ça, `http://localhost:5173` montre bien la nouveauté, mais **la boutique garde l'ancienne version** — `npm run build` écrit dans `backend/public/app`, et c'est ce dossier que Laravel sert. Le back-end (PHP), lui, n'a rien à recompiler : les modifications sont prises en compte immédiatement.

Avant de considérer une modification comme terminée : lancez les **tests**, puis **recompilez**.

### Modèle de données

`clients`, `employes`, `jetons_employes`, `tarifs`, `parametres`, `commandes`, `commande_articles`, `paiements`, `stock_articles`, `stock_signalements` — voir `backend/database/migrations`.

Le statut de paiement global d'une commande (payé / acompte / en attente) est déduit de la somme des lignes de `paiements`. Chaque paiement et chaque signalement de produit enregistre l'employé qui l'a saisi.

### API

Toutes les routes sauf `GET /api/employes` et `POST /api/connexion` exigent le jeton de session (`Authorization: Bearer …`). Les routes marquées *(P)* sont réservées au propriétaire.

| Méthode | Route | Rôle |
|---|---|---|
| GET | `/api/employes` | Profils pour l'écran de connexion |
| POST | `/api/connexion` · `/api/deconnexion` | Ouvrir une session avec `employe_id` + `pin` / la fermer |
| GET | `/api/tarifs` | Tarifs actifs et réglages du message WhatsApp |
| GET | `/api/dashboard` | Statistiques du jour, commandes du Kanban, produits à racheter |
| GET | `/api/commandes` | Liste (`?statut=`, `?client_id=`) — l'accueil ne voit que le jour en cours |
| POST | `/api/commandes` | Nouveau dépôt (total recalculé par `app/Services/Tarification.php`) |
| GET | `/api/commandes/{id}` | Détail — `403` pour l'accueil si la commande a été retirée un autre jour |
| POST | `/api/commandes/{id}/avancer` | Statut suivant |
| POST | `/api/commandes/{id}/paiements` | Ajouter un paiement |
| GET | `/api/clients` | Liste (`?q=` recherche nom/téléphone) — montant dépensé pour le propriétaire seul |
| GET | `/api/clients/{id}` | Fiche ; historique complet et total dépensé pour le propriétaire, linge en cours pour l'accueil |
| GET | `/api/stock` | Liste des produits, les signalés en tête |
| POST | `/api/stock` | *(P)* Nouveau produit |
| PUT / DELETE | `/api/stock/{id}` | *(P)* Renommer / retirer un produit |
| GET | `/api/stock/{id}/signalements` | Historique des signalements |
| POST | `/api/stock/{id}/signaler` | « Ce produit se termine » |
| POST | `/api/stock/{id}/regler` | *(P)* « Je l'ai racheté » |
| GET | `/api/statistiques?mois=2026-09` | *(P)* Statistiques du mois |
| GET | `/api/parametres` | *(P)* Tarifs, réglages, employés, état des sauvegardes |
| POST | `/api/parametres/sauvegarder` | *(P)* Sauvegarde immédiate |
| PUT | `/api/parametres/reglages` | *(P)* Message WhatsApp, MoMo, fidélité |
| POST / PUT | `/api/parametres/tarifs` · `/api/parametres/tarifs/{id}` | *(P)* Ajouter / modifier un tarif |
| POST / PUT / DELETE | `/api/parametres/employes` · `/api/parametres/employes/{id}` | *(P)* Ajouter / modifier / supprimer un employé |

Exemple de création de dépôt :

```json
POST /api/commandes
{
  "client": { "nom": "Aïcha Moussa", "telephone": "01 97 45 23 10", "civilite": "madame" },
  "formule": "lavage_sechage_repassage",
  "articles": { "linge": 20, "serviette": 4, "drap": 2, "pull": 2 },
  "options": { "repassage": 5, "pressing": 1 },
  "prix": { "sechage": 700 },
  "livraison": false,
  "note": "Faire attention à la chemise blanche",
  "paiement": { "statut": "en_attente", "mode": null }
}
```

### Hors périmètre V1

Envoi automatique SMS/WhatsApp, calcul des frais de livraison, exports comptables, clôture de caisse, copie des sauvegardes hors de la boutique.
