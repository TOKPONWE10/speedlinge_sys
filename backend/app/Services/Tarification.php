<?php

namespace App\Services;

use App\Models\Parametre;
use App\Models\Tarif;
use Illuminate\Support\Collection;
use Illuminate\Validation\ValidationException;

/**
 * Transforme ce qui a été compté au dépôt en lignes facturées :
 *  - une ligne par type de pièce lavée (linge, serviette, drap, pull) ;
 *  - séchage : forfait jusqu'à 25 pièces, prix saisi par l'accueil au-delà, si la formule l'inclut ;
 *  - repassage : à la pièce, si la formule l'inclut ;
 *  - pressing : à la pièce, indépendamment de la formule.
 */
class Tarification
{
    public const FORMULES = ['lavage', 'lavage_sechage', 'lavage_sechage_repassage'];

    /** @var Collection<string, Tarif> */
    private Collection $tarifs;

    public function __construct()
    {
        $this->tarifs = Tarif::where('actif', true)->get()->keyBy('categorie');
    }

    /**
     * @param  array<string, int>  $articles  quantités par catégorie de lavage
     * @param  array{repassage?: int, pressing?: int}  $options  quantités des options
     * @param  array<string, int|null>  $prix  prix saisis par l'accueil (séchage de plus de 25 pièces)
     */
    public function lignes(string $formule, array $articles, array $options = [], array $prix = []): Collection
    {
        $lignes = collect();

        foreach ($this->tarifs->where('groupe', 'lavage')->sortBy('ordre') as $tarif) {
            $quantite = (int) ($articles[$tarif->categorie] ?? 0);
            if ($quantite > 0) {
                $lignes->push($this->ligne($tarif, $quantite));
            }
        }

        $pieces = $lignes->sum('quantite');

        if ($pieces > 0 && in_array($formule, ['lavage_sechage', 'lavage_sechage_repassage'], true)) {
            $lignes->push($this->ligne($this->tarif('sechage'), $pieces, $prix['sechage'] ?? null));
        }

        if ($formule === 'lavage_sechage_repassage') {
            $repassage = (int) ($options['repassage'] ?? 0);
            if ($repassage < 1 || $repassage > $pieces) {
                throw ValidationException::withMessages([
                    'options.repassage' => "Indiquez le nombre de pièces à repasser (entre 1 et {$pieces}).",
                ]);
            }
            $lignes->push($this->ligne($this->tarif('repassage'), $repassage, $prix['repassage'] ?? null));
        }

        $pressing = (int) ($options['pressing'] ?? 0);
        if ($pressing > 0) {
            $lignes->push($this->ligne($this->tarif('pressing'), $pressing, $prix['pressing'] ?? null));
        }

        if ($lignes->isEmpty()) {
            throw ValidationException::withMessages(['articles' => 'Ajoutez au moins une pièce.']);
        }

        return $lignes;
    }

    /** Réduction de fidélité pour le `$rang`-ième dépôt d'un client (0 si ce n'est pas un dépôt « fidélité »). */
    public function remiseFidelite(int $rang, int $total): int
    {
        $reglages = Parametre::tous();

        if (! $reglages['fidelite_active'] || $reglages['fidelite_nombre'] < 2 || $rang % $reglages['fidelite_nombre'] !== 0) {
            return 0;
        }

        // Arrondi aux 5 F inférieurs.
        return (int) (floor($total * $reglages['fidelite_remise'] / 100 / 5) * 5);
    }

    private function tarif(string $categorie): Tarif
    {
        return $this->tarifs[$categorie]
            ?? throw ValidationException::withMessages(['articles' => "Le tarif « {$categorie} » n'est pas configuré."]);
    }

    private function ligne(Tarif $tarif, int $quantite, ?int $prix = null): array
    {
        // Les prix sont fixes, sauf un forfait qui dépasse son nombre de pièces (séchage de plus de 25 pièces).
        if ($tarif->prixLibre($quantite)) {
            if (! $prix || $prix < 1) {
                throw ValidationException::withMessages([
                    "prix.{$tarif->categorie}" => "Plus de {$tarif->pieces_max} pièces : indiquez le prix du {$tarif->libelle}.",
                ]);
            }
        } else {
            $prix = $tarif->prix_unitaire;
        }

        return [
            'categorie' => $tarif->categorie,
            'quantite' => $quantite,
            'prix_unitaire' => $prix,
            'sous_total' => $tarif->montant($quantite, $prix),
        ];
    }
}
