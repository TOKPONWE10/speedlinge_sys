<?php

namespace Database\Seeders;

use App\Models\Employe;
use App\Models\Tarif;
use Illuminate\Database\Seeder;

/**
 * Données indispensables au fonctionnement : tarifs et employés.
 */
class EssentielSeeder extends Seeder
{
    public function run(): void
    {
        $tarifs = [
            // Lavage : prix à la pièce
            ['categorie' => 'linge', 'libelle' => 'Linge', 'groupe' => 'lavage', 'prix_unitaire' => 100, 'ordre' => 1],
            ['categorie' => 'serviette', 'libelle' => 'Serviette', 'groupe' => 'lavage', 'prix_unitaire' => 200, 'ordre' => 2],
            ['categorie' => 'drap', 'libelle' => 'Drap', 'groupe' => 'lavage', 'prix_unitaire' => 200, 'ordre' => 3],
            ['categorie' => 'pull', 'libelle' => 'Pull', 'groupe' => 'lavage', 'prix_unitaire' => 200, 'ordre' => 4],

            // Options
            ['categorie' => 'sechage', 'libelle' => 'Séchage', 'groupe' => 'option', 'prix_unitaire' => 500,
                'calcul' => 'forfait', 'pieces_max' => 25, 'ordre' => 10],
            ['categorie' => 'repassage', 'libelle' => 'Repassage', 'groupe' => 'option', 'prix_unitaire' => 200, 'ordre' => 11],
            ['categorie' => 'pressing', 'libelle' => 'Pressing', 'groupe' => 'option', 'prix_unitaire' => 1000,
                'ordre' => 12],
        ];

        foreach ($tarifs as $tarif) {
            Tarif::updateOrCreate(['categorie' => $tarif['categorie']], $tarif + ['calcul' => 'piece']);
        }

        // Profils de démonstration et leurs codes PIN : à changer dans l'écran Paramètres.
        $employes = [
            ['nom' => 'BOSS', 'initiales' => 'BS', 'role' => 'owner', 'pin' => '1234'],
            ['nom' => 'Fatouma Bio', 'role' => 'employe', 'pin' => '1111'],
            ['nom' => 'Koffi Dossou', 'role' => 'employe', 'pin' => '2222'],
        ];

        foreach ($employes as $employe) {
            Employe::firstOrCreate(
                ['nom' => $employe['nom']],
                [
                    'initiales' => $employe['initiales'] ?? Employe::initialesDepuis($employe['nom']),
                    'role' => $employe['role'],
                    'pin' => $employe['pin'],
                ]
            );
        }
    }
}
