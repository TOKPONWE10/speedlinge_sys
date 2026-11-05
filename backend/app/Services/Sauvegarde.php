<?php

namespace App\Services;

use App\Models\Parametre;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use RuntimeException;

/**
 * Copie de sécurité de la base SQLite dans un dossier de l'ordinateur.
 *
 * La copie se fait avec « VACUUM INTO » : elle reste cohérente même si des employés
 * utilisent l'application au même moment, et ne bloque personne.
 */
class Sauvegarde
{
    public function dossier(): string
    {
        try {
            $dossier = trim((string) (Parametre::tous()['dossier_sauvegarde'] ?? ''));
        } catch (\Throwable) {
            // Base illisible : on retombe sur le dossier par défaut du fichier .env.
            $dossier = '';
        }


        return rtrim($dossier !== '' ? $dossier : config('speedlinge.dossier_sauvegarde'), "/\\ ");
    }

    /** Date de la copie la plus récente présente dans le dossier. */
    public function derniere(): ?Carbon
    {
        $fichiers = $this->fichiers();

        return $fichiers ? Carbon::parse($fichiers[0]['date']) : null;
    }

    /** Une sauvegarde par jour : le soir après la fermeture, ou dès le lendemain au démarrage. */
    public function estNecessaire(): bool
    {
        $derniere = $this->derniere();

        if (! $derniere) {
            return true;
        }

        return ! $derniere->isToday() && (now()->hour >= 19 || $derniere->lt(now()->subDay()));
    }

    /** Liste des copies existantes, de la plus récente à la plus ancienne. */
    public function fichiers(): array
    {
        $fichiers = glob($this->dossier().'/speedlinge-*.sqlite') ?: [];
        rsort($fichiers);

        return array_map(fn ($f) => [
            'nom' => basename($f),
            'date' => Carbon::createFromTimestamp(filemtime($f))->toIso8601String(),
            'taille' => filesize($f),
        ], $fichiers);
    }

    public function infos(): array
    {
        $fichiers = $this->fichiers();
        $derniere = $fichiers ? Carbon::parse($fichiers[0]['date']) : null;

        return [
            'dossier' => $this->dossier(),
            'derniere' => $derniere?->toIso8601String(),
            'copies' => count($fichiers),
            // Alerte si rien n'a été sauvegardé depuis 2 jours.
            'alerte' => ! $derniere || $derniere->lt(now()->subDays(2)),
            'fichiers' => array_slice($fichiers, 0, 10),
        ];
    }

    /**
     * Dit pourquoi un dossier ne peut pas recevoir les sauvegardes, ou null s'il convient.
     * Le dossier est créé au passage s'il n'existe pas encore, et une écriture est réellement
     * tentée : un dossier de Google Drive ou OneDrive non synchronisé est ainsi repéré tout de suite.
     */
    public function raisonInutilisable(string $dossier): ?string
    {
        $dossier = rtrim(trim($dossier), "/\\ ");

        if ($dossier === '') {
            return 'Indiquez un dossier.';
        }

        if (! is_dir($dossier) && ! @mkdir($dossier, 0o777, true) && ! is_dir($dossier)) {
            return "Ce dossier n'existe pas et n'a pas pu être créé. Vérifiez le chemin, et que le disque ou la clé sont bien branchés.";
        }

        $test = $dossier.'/.speedlinge-ecriture';

        if (@file_put_contents($test, 'ok') === false) {
            return "Ce dossier existe, mais SpeedLinge n'a pas le droit d'y écrire.";
        }

        @unlink($test);

        return null;
    }

    /** Fait une copie maintenant et supprime les plus anciennes. */
    public function executer(): string
    {
        $dossier = $this->dossier();

        if ($raison = $this->raisonInutilisable($dossier)) {
            throw new RuntimeException("Dossier de sauvegarde inutilisable ({$dossier}) : {$raison}");
        }

        $fichier = $dossier.'/speedlinge-'.now()->format('Y-m-d_H\hi').'.sqlite';

        // Deuxième sauvegarde dans la même minute : on remplace le fichier.
        if (file_exists($fichier) && ! @unlink($fichier)) {
            throw new RuntimeException("Une sauvegarde de cette minute existe déjà : {$fichier}");
        }

        try {
            DB::statement('VACUUM INTO '.DB::getPdo()->quote($fichier));
        } catch (\Throwable $e) {
            throw new RuntimeException('La copie des données a échoué. Vérifiez le dossier de sauvegarde. ('.$e->getMessage().')');
        }

        $this->nettoyer();

        return $fichier;
    }

    /** Ne garde que les N dernières copies. */
    private function nettoyer(): void
    {
        $garder = (int) config('speedlinge.sauvegardes_gardees', 30);

        foreach (array_slice($this->fichiers(), $garder) as $ancienne) {
            @unlink($this->dossier().'/'.$ancienne['nom']);
        }
    }
}
