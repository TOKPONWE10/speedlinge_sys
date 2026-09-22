<?php

use App\Models\Employe;
use App\Services\Sauvegarde;
use Illuminate\Support\Facades\Artisan;

/*
 * Les employés se gèrent normalement dans l'écran Paramètres de l'application.
 * Ces commandes servent de secours (par exemple si le propriétaire a oublié son code) :
 *   php artisan speedlinge:pin "BOSS" 1234                         → change le code PIN
 *   php artisan speedlinge:employe "Nom Prénom" --pin=1234             → ajoute un employé
 *   php artisan speedlinge:employe "Nom Prénom" --pin=1234 --owner     → ajoute un propriétaire
 *   php artisan speedlinge:employe "Nom Prénom" --retirer              → retire l'employé de l'écran de connexion
 *   php artisan speedlinge:employes                                    → liste les employés
 */
Artisan::command('speedlinge:employe {nom} {--owner} {--pin=} {--initiales=} {--retirer}', function (string $nom) {
    if ($this->option('retirer')) {
        $n = Employe::where('nom', $nom)->update(['actif' => false]);
        $n ? $this->info("« {$nom} » n'apparaît plus sur l'écran de connexion.") : $this->error("Aucun employé nommé « {$nom} ».");

        return;
    }

    $pin = $this->option('pin');
    if ($pin !== null && ! preg_match('/^\d{4}$/', $pin)) {
        $this->error('Le code doit contenir exactement 4 chiffres.');

        return 1;
    }

    $employe = Employe::updateOrCreate(['nom' => $nom], array_filter([
        'initiales' => $this->option('initiales') ?: Employe::initialesDepuis($nom),
        'role' => $this->option('owner') ? 'owner' : 'employe',
        'actif' => true,
        'pin' => $pin,
    ], fn ($v) => $v !== null));

    $role = $employe->role === 'owner' ? 'Propriétaire' : 'Employé';
    $this->info("{$role} « {$employe->nom} » ({$employe->initiales}) enregistré.");
    if ($employe->pin === null) {
        $this->warn('Aucun code PIN : ajoutez-en un avec --pin=1234.');
    }
})->purpose('Ajouter, modifier ou retirer un employé SpeedLinge');

Artisan::command('speedlinge:pin {nom} {pin}', function (string $nom, string $pin) {
    if (! preg_match('/^\d{4}$/', $pin)) {
        $this->error('Le code doit contenir exactement 4 chiffres.');

        return 1;
    }

    $employe = Employe::where('nom', $nom)->first();
    if (! $employe) {
        $this->error("Aucun employé nommé « {$nom} ». Voir : php artisan speedlinge:employes");

        return 1;
    }

    $employe->update(['pin' => $pin, 'actif' => true]);
    $employe->jetons()->delete();
    $this->info("Nouveau code enregistré pour « {$employe->nom} ».");
})->purpose("Changer le code PIN d'un employé");

Artisan::command('speedlinge:sauvegarder', function (Sauvegarde $sauvegarde) {
    try {
        $fichier = $sauvegarde->executer();
    } catch (Throwable $e) {
        $this->error($e->getMessage());

        return 1;
    }

    $this->info('Sauvegarde enregistrée : '.$fichier);
})->purpose('Sauvegarder maintenant la base de données SpeedLinge');

Artisan::command('speedlinge:employes', function () {
    $this->table(
        ['ID', 'Nom', 'Initiales', 'Rôle', 'Code PIN', 'Actif'],
        Employe::withTrashed()->orderBy('id')->get()->map(fn ($e) => [
            $e->id, $e->nom, $e->initiales, $e->role === 'owner' ? 'Propriétaire' : 'Employé',
            $e->pin ? 'oui' : 'non', $e->trashed() ? 'supprimé' : ($e->actif ? 'oui' : 'non'),
        ])
    );
})->purpose('Lister les employés SpeedLinge');
