<?php

namespace Database\Seeders;

use App\Models\Client;
use App\Models\Commande;
use App\Models\Employe;
use App\Models\StockArticle;
use App\Services\Tarification;
use Illuminate\Database\Seeder;
use Illuminate\Support\Carbon;

class DatabaseSeeder extends Seeder
{
    private Tarification $tarification;

    /**
     * Données de démonstration. Pour repartir d'une base vide (sans exemples),
     * lancez : php artisan migrate:fresh --seeder=EssentielSeeder
     */
    public function run(): void
    {
        $this->call(EssentielSeeder::class);

        $this->tarification = new Tarification;
        $employes = Employe::all()->keyBy('initiales');
        mt_srand(2026);

        $clients = collect([
            ['Aïcha Moussa', '0197452310', 'madame'],
            ['Serge Houngbédji', '0166231847', 'monsieur'],
            ['Mariam Yaro', '0195887402', 'madame'],
            ['Codjo Agossou', '0161043592', 'monsieur'],
            ['Nafissatou Bio', '0190776124', 'madame'],
            ['Justin Kpadonou', '0167512039', 'monsieur'],
            ['Rosine Gbaguidi', '0196348851', 'madame'],
            ['Ibrahim Sanni', '0169920417', 'monsieur'],
        ])->map(fn ($c) => Client::create([
            'nom' => $c[0], 'telephone' => $c[1], 'civilite' => $c[2],
            'created_at' => now()->subDays(70), 'updated_at' => now()->subDays(70),
        ]));

        $this->historique($clients, $employes);

        // Commandes en cours : [client, employé, statut, il y a (heures), formule, pièces, options, payé ?, livraison, note]
        $exemples = [
            [3, 'FB', 'retire', 28, 'lavage', ['linge' => 8], ['pressing' => 1], true, false, 'Costume en pressing'],
            [4, 'KD', 'pret', 26, 'lavage_sechage_repassage', ['linge' => 15, 'drap' => 3], ['repassage' => 5], false, true, 'Livrer après 17h'],
            [5, 'BS', 'pret', 24, 'lavage_sechage', ['serviette' => 5, 'drap' => 2, 'pull' => 2], [], false, false, null],
            [6, 'FB', 'lavage', 20, 'lavage_sechage_repassage', ['linge' => 10, 'serviette' => 3], ['repassage' => 4], false, false, 'Attention à la chemise blanche'],
            [7, 'KD', 'lavage', 5, 'lavage', ['linge' => 7], [], false, false, null],
            [2, 'BS', 'depose', 2, 'lavage', ['serviette' => 6, 'pull' => 1], [], false, true, null],
            [1, 'KD', 'depose', 1, 'lavage_sechage_repassage', ['linge' => 4, 'serviette' => 1], ['repassage' => 3], false, false, 'Pantalon délicat'],
        ];

        foreach ($exemples as [$ci, $initiales, $statut, $heures, $formule, $pieces, $options, $paye, $livraison, $note]) {
            $date = now()->subHours($heures);
            if ($date->dayOfWeekIso === 1) {
                $date->subDay(); // SpeedLinge est fermé le lundi
            }
            $this->commande($clients[$ci], $employes[$initiales], $date, $statut, $formule, $pieces, $options, $paye ? 'cash' : null, $livraison, $note,
                // Une commande retirée dans le passé ne doit pas apparaître comme retirée aujourd'hui.
                $statut === 'depose' ? $date : $date->copy()->addHours(min($heures - 1, 20)));
        }

        $this->stock($employes['BS']);
    }

    /** Deux mois d'activité passée (commandes retirées et payées) pour les statistiques. */
    private function historique($clients, $employes): void
    {
        $formules = ['lavage', 'lavage', 'lavage_sechage', 'lavage_sechage', 'lavage_sechage_repassage'];
        $modes = ['cash', 'cash', 'mtn_momo', 'moov_money'];
        $n = 0;

        for ($jour = 60; $jour >= 3; $jour--) {
            $date = now()->subDays($jour)->setTime(9, 0);
            if ($date->dayOfWeekIso === 1) {
                continue; // fermé le lundi
            }

            $nombre = mt_rand(1, $date->dayOfWeekIso >= 6 ? 5 : 3);
            for ($i = 0; $i < $nombre; $i++, $n++) {
                // Aïcha est une cliente fidèle : son prochain dépôt sera son 10ᵉ.
                $client = $clients[$n % 11 === 0 && $clients[0]->commandes()->count() < 9 ? 0 : mt_rand(1, 7)];
                $formule = $formules[mt_rand(0, count($formules) - 1)];
                $pieces = array_filter([
                    'linge' => mt_rand(3, 20),
                    'serviette' => mt_rand(0, 4),
                    'drap' => mt_rand(0, 3),
                    'pull' => mt_rand(0, 2),
                ]);
                $options = [
                    'repassage' => $formule === 'lavage_sechage_repassage' ? mt_rand(1, min(8, array_sum($pieces))) : 0,
                    'pressing' => mt_rand(0, 9) === 0 ? 1 : 0,
                ];
                $prix = array_sum($pieces) > 25 ? ['sechage' => 800] : [];
                $depot = $date->copy()->addMinutes(mt_rand(0, 600));

                $this->commande($client, $employes->values()[mt_rand(0, 2)], $depot, 'retire', $formule, $pieces, $options,
                    $modes[mt_rand(0, 3)], mt_rand(0, 6) === 0, null, $depot->copy()->addDays(mt_rand(1, 2)), $prix);
            }
        }
    }

    private function commande(Client $client, Employe $employe, Carbon $date, string $statut, string $formule, array $pieces,
        array $options, ?string $modePaye, bool $livraison, ?string $note, Carbon $miseAJour, array $prix = []): void
    {
        $lignes = $this->tarification->lignes($formule, $pieces, $options, $prix);
        $remise = $this->tarification->remiseFidelite($client->commandes()->count() + 1, $lignes->sum('sous_total'));
        $total = $lignes->sum('sous_total') - $remise;

        $commande = new Commande([
            'numero' => Commande::prochainNumero(),
            'client_id' => $client->id,
            'employe_id' => $employe->id,
            'statut' => $statut,
            'formule' => $formule,
            'livraison' => $livraison,
            'note' => $note,
            'total_montant' => $total,
            'remise' => $remise,
        ]);
        $commande->created_at = $date;
        $commande->updated_at = $miseAJour;
        $commande->save();
        $commande->articles()->createMany($lignes->all());

        $commande->paiements()->create($modePaye ? [
            'employe_id' => $employe->id,
            'mode' => $modePaye,
            'statut' => 'paye',
            'montant_paye' => $total,
            'date_paiement' => $miseAJour,
        ] : [
            'employe_id' => $employe->id,
            'mode' => null,
            'statut' => 'en_attente',
            'montant_paye' => 0,
            'date_paiement' => $date,
        ]);
    }

    private function stock(Employe $proprietaire): void
    {
        // [nom, quantité, unité, seuil, consommation automatique, base]
        $stock = [
            ['Détergent liquide', 18, 'litres', 5, 0.2, 'depot'],
            ['Adoucissant', 3.5, 'litres', 4, 0.1, 'depot'],
            ['Sachets de livraison', 120, 'pièces', 30, 1, 'livraison'],
            ['Cintres', 45, 'pièces', 20, null, null],
            ['Détachant', 1, 'flacons', 2, null, null],
        ];

        foreach ($stock as [$nom, $quantite, $unite, $seuil, $conso, $base]) {
            $article = StockArticle::create([
                'nom' => $nom,
                'quantite_actuelle' => $quantite,
                'unite' => $unite,
                'seuil_alerte' => $seuil,
                'conso_quantite' => $conso,
                'conso_base' => $base,
            ]);
            $article->mouvements()->create([
                'type' => 'entree',
                'quantite' => $quantite,
                'employe_id' => $proprietaire->id,
                'date' => now()->subDays(5),
            ]);
        }
    }
}
