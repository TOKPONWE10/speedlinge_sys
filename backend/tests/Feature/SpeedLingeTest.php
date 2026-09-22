<?php

namespace Tests\Feature;

use App\Models\Client;
use App\Models\Commande;
use App\Models\Employe;
use App\Models\JetonEmploye;
use App\Models\Parametre;
use App\Models\StockArticle;
use Database\Seeders\EssentielSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class SpeedLingeTest extends TestCase
{
    use RefreshDatabase;

    private Employe $employe;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(EssentielSeeder::class);
        $this->employe = Employe::where('role', 'employe')->first();
    }

    private function enTant(?Employe $employe = null): static
    {
        return $this->withToken(JetonEmploye::ouvrir($employe ?? $this->employe));
    }

    private function proprietaire(): Employe
    {
        return Employe::where('role', 'owner')->first();
    }

    private function depot(array $surcharge = []): array
    {
        return array_replace_recursive([
            'client' => ['nom' => 'Aïcha Moussa', 'telephone' => '01 97 45 23 10'],
            'formule' => 'lavage',
            'articles' => ['linge' => 5, 'serviette' => 2, 'drap' => 1],
            'livraison' => true,
            'note' => 'Taches',
            'paiement' => ['mode' => 'cash', 'statut' => 'paye'],
        ], $surcharge);
    }

    public function test_les_routes_exigent_un_profil_employe(): void
    {
        $this->getJson('/api/employes')->assertOk()->assertJsonCount(3, 'data')->assertJsonPath('data.0.a_un_pin', true);
        $this->getJson('/api/dashboard')->assertUnauthorized();
        $this->withToken('faux-jeton')->getJson('/api/dashboard')->assertUnauthorized();
    }

    public function test_un_depot_calcule_le_total_a_partir_des_tarifs_en_base(): void
    {
        $reponse = $this->enTant()->postJson('/api/commandes', $this->depot([
            // Des prix envoyés par le client doivent être ignorés.
            'articles' => ['linge' => 5, 'serviette' => 2, 'drap' => 1, 'inconnu' => 4],
        ]));

        $reponse->assertCreated()
            ->assertJsonPath('data.numero', 'SPL-0001')
            ->assertJsonPath('data.total_montant', 5 * 100 + 2 * 200 + 1 * 200)
            ->assertJsonPath('data.statut', 'depose')
            ->assertJsonPath('data.statut_paiement', 'paye')
            ->assertJsonPath('data.employe.id', $this->employe->id)
            ->assertJsonCount(3, 'data.articles');

        $this->enTant()->postJson('/api/commandes', $this->depot())->assertJsonPath('data.numero', 'SPL-0002');
    }

    public function test_formules_sechage_repassage_et_pressing(): void
    {
        // 25 pièces : forfait séchage de 500 F ; les prix envoyés pour les autres options sont ignorés.
        $this->enTant()->postJson('/api/commandes', $this->depot([
            'formule' => 'lavage_sechage_repassage',
            'articles' => ['linge' => 20, 'serviette' => 1, 'drap' => 0, 'pull' => 4],
            'options' => ['repassage' => 3, 'pressing' => 1],
            'prix' => ['sechage' => 5, 'repassage' => 1, 'pressing' => 1],
            'paiement' => ['statut' => 'en_attente', 'mode' => null],
        ]))
            ->assertCreated()
            ->assertJsonPath('data.formule', 'lavage_sechage_repassage')
            ->assertJsonPath('data.articles.3.categorie', 'sechage')
            ->assertJsonPath('data.articles.3.quantite', 25)
            ->assertJsonPath('data.articles.3.sous_total', 500)
            ->assertJsonPath('data.articles.4.sous_total', 3 * 200)
            ->assertJsonPath('data.articles.5.sous_total', 1000)
            ->assertJsonPath('data.total_montant', 2000 + 200 + 800 + 500 + 600 + 1000)
            ->assertJsonPath('data.statut_paiement', 'en_attente');

        // Plus de 25 pièces : le prix du séchage doit être saisi par l'accueil.
        $plusDe25 = ['formule' => 'lavage_sechage', 'articles' => ['linge' => 30, 'serviette' => 0, 'drap' => 0]];
        $this->enTant()->postJson('/api/commandes', $this->depot($plusDe25))
            ->assertUnprocessable()->assertJsonValidationErrors('prix.sechage');
        $this->enTant()->postJson('/api/commandes', $this->depot($plusDe25 + ['prix' => ['sechage' => 800]]))
            ->assertCreated()
            ->assertJsonPath('data.articles.1.sous_total', 800)
            ->assertJsonPath('data.total_montant', 3000 + 800);

        $this->enTant()->postJson('/api/commandes', $this->depot([
            'formule' => 'lavage_sechage_repassage', 'options' => ['repassage' => 50],
        ]))->assertUnprocessable()->assertJsonValidationErrors('options.repassage');

        // Pressing seul, sans lavage.
        $this->enTant()->postJson('/api/commandes', $this->depot([
            'articles' => ['linge' => 0, 'serviette' => 0, 'drap' => 0], 'options' => ['pressing' => 2],
        ]))->assertCreated()->assertJsonPath('data.total_montant', 2000);
    }

    public function test_un_meme_numero_saisi_differemment_designe_le_meme_client(): void
    {
        $this->enTant()->postJson('/api/commandes', $this->depot(['client' => ['telephone' => '+229 01 97 45 23 10']]))->assertCreated();
        $this->enTant()->postJson('/api/commandes', $this->depot(['client' => ['telephone' => '97452310']]))->assertCreated();

        $this->assertSame(1, Client::count());
        $this->assertSame('0197452310', Client::first()->telephone);
    }

    public function test_validation_du_depot(): void
    {
        $this->enTant()->postJson('/api/commandes', $this->depot(['articles' => ['linge' => 0, 'serviette' => 0, 'drap' => 0]]))
            ->assertUnprocessable()->assertJsonValidationErrors('articles');

        $this->enTant()->postJson('/api/commandes', $this->depot(['paiement' => ['statut' => 'paye', 'mode' => null]]))
            ->assertUnprocessable()->assertJsonValidationErrors('paiement.mode');

        $this->enTant()->postJson('/api/commandes', $this->depot(['client' => ['telephone' => '123']]))
            ->assertUnprocessable()->assertJsonValidationErrors('client.telephone');

        $this->enTant()->postJson('/api/commandes', $this->depot(['paiement' => ['statut' => 'acompte', 'montant' => 1100]]))
            ->assertUnprocessable()->assertJsonValidationErrors('paiement.montant');
    }

    public function test_cycle_complet_acompte_puis_solde_et_retrait(): void
    {
        $id = $this->enTant()->postJson('/api/commandes', $this->depot([
            'paiement' => ['mode' => 'mtn_momo', 'statut' => 'acompte', 'montant' => 400],
        ]))->assertJsonPath('data.statut_paiement', 'acompte')->json('data.id');

        foreach (['lavage', 'pret'] as $statut) {
            $this->enTant()->postJson("/api/commandes/{$id}/avancer")->assertJsonPath('data.statut', $statut);
        }

        // Impossible de remettre le linge tant que tout n'est pas payé.
        $this->enTant()->postJson("/api/commandes/{$id}/avancer")->assertUnprocessable();
        $this->assertSame('pret', Commande::find($id)->statut);

        $this->enTant()->postJson("/api/commandes/{$id}/paiements", ['mode' => 'cash', 'montant' => 1000])
            ->assertUnprocessable()->assertJsonValidationErrors('montant');

        $this->enTant()->postJson("/api/commandes/{$id}/paiements", ['mode' => 'cash', 'montant' => 700])
            ->assertOk()
            ->assertJsonPath('data.statut_paiement', 'paye')
            ->assertJsonPath('data.reste_a_payer', 0)
            ->assertJsonCount(2, 'data.paiements');

        $this->enTant()->postJson("/api/commandes/{$id}/avancer")->assertJsonPath('data.statut', 'retire');
        $this->enTant()->postJson("/api/commandes/{$id}/avancer")->assertUnprocessable();
    }

    public function test_tableau_de_bord_et_fiche_client(): void
    {
        $this->enTant()->postJson('/api/commandes', $this->depot())->assertCreated();
        StockArticle::create(['nom' => 'Adoucissant', 'quantite_actuelle' => 1, 'unite' => 'litres', 'seuil_alerte' => 4]);

        $this->enTant()->getJson('/api/dashboard')
            ->assertOk()
            ->assertJsonPath('stats.commandes_jour', 1)
            ->assertJsonPath('stats.chiffre_affaires_jour', 1100)
            ->assertJsonPath('stats.stock_bas', 1)
            ->assertJsonCount(1, 'commandes');

        $client = Client::first();
        $this->enTant()->getJson("/api/clients?q=9745")->assertJsonCount(1, 'data');
        $this->enTant($this->proprietaire())->getJson("/api/clients/{$client->id}")
            ->assertJsonPath('data.stats.nb_commandes', 1)
            ->assertJsonPath('data.stats.total_depense', 1100);
    }

    public function test_les_mouvements_de_stock_sont_traces(): void
    {
        $id = $this->enTant($this->proprietaire())->postJson('/api/stock', [
            'nom' => 'Détergent', 'unite' => 'litres', 'quantite_actuelle' => 5, 'seuil_alerte' => 3,
        ])->assertCreated()->json('data.id');

        $this->enTant()->postJson("/api/stock/{$id}/mouvements", ['type' => 'sortie', 'quantite' => 2.5])
            ->assertOk()
            ->assertJsonPath('data.quantite_actuelle', 2.5)
            ->assertJsonPath('data.stock_bas', true);

        $this->enTant()->postJson("/api/stock/{$id}/mouvements", ['type' => 'sortie', 'quantite' => 10])
            ->assertUnprocessable();

        $this->enTant()->getJson("/api/stock/{$id}/mouvements")
            ->assertJsonCount(2, 'data')
            ->assertJsonPath('data.0.type', 'sortie')
            ->assertJsonPath('data.0.employe', $this->employe->nom);
    }

    public function test_numero_de_commande_suivant(): void
    {
        $this->enTant()->postJson('/api/commandes', $this->depot())->assertCreated();
        $this->assertSame('SPL-0002', Commande::prochainNumero());
    }

    public function test_connexion_avec_code_pin(): void
    {
        $id = $this->employe->id; // Fatouma, code 1111

        $this->postJson('/api/connexion', ['employe_id' => $id, 'pin' => '0000'])->assertUnprocessable();

        $jeton = $this->postJson('/api/connexion', ['employe_id' => $id, 'pin' => '1111'])
            ->assertOk()
            ->assertJsonPath('employe.nom', 'Fatouma Bio')
            ->json('jeton');

        $this->withToken($jeton)->getJson('/api/dashboard')->assertOk();
        $this->withToken($jeton)->postJson('/api/deconnexion')->assertNoContent();
        $this->assertSame(0, JetonEmploye::count());

        // Après 5 codes faux, le profil est bloqué une minute, même avec le bon code.
        for ($i = 0; $i < 5; $i++) {
            $this->postJson('/api/connexion', ['employe_id' => $id, 'pin' => '9999']);
        }
        $this->postJson('/api/connexion', ['employe_id' => $id, 'pin' => '1111'])->assertStatus(429);
    }

    public function test_l_accueil_ne_voit_ni_le_stock_ni_l_historique_du_proprietaire(): void
    {
        $proprietaire = $this->proprietaire();

        // La liste des produits appartient au propriétaire ; l'accueil note seulement les quantités.
        $this->enTant()->postJson('/api/stock', ['nom' => 'Javel', 'unite' => 'litres', 'quantite_actuelle' => 2, 'seuil_alerte' => 1])
            ->assertForbidden();
        $id = $this->enTant($proprietaire)->postJson('/api/stock', ['nom' => 'Javel', 'unite' => 'litres', 'quantite_actuelle' => 2, 'seuil_alerte' => 1])
            ->assertCreated()->json('data.id');
        $this->enTant()->putJson("/api/stock/{$id}", ['nom' => 'Javel', 'unite' => 'litres', 'seuil_alerte' => 5])->assertForbidden();
        $this->enTant()->deleteJson("/api/stock/{$id}")->assertForbidden();
        $this->enTant()->postJson("/api/stock/{$id}/mouvements", ['type' => 'sortie', 'quantite' => 1])->assertOk();

        // Une commande retirée hier : invisible pour l'accueil, consultable par le propriétaire.
        $hier = $this->enTant()->postJson('/api/commandes', $this->depot())->json('data.id');
        DB::table('commandes')->where('id', $hier)->update(['statut' => 'retire', 'updated_at' => now()->subDay()]);
        $aujourdhui = $this->enTant()->postJson('/api/commandes', $this->depot())->json('data.id');

        $this->enTant()->getJson("/api/commandes/{$hier}")->assertForbidden();
        $this->enTant()->getJson("/api/commandes/{$aujourdhui}")->assertOk();
        $this->enTant($proprietaire)->getJson("/api/commandes/{$hier}")->assertOk();

        $this->enTant()->getJson('/api/commandes')->assertJsonCount(1, 'data');
        $this->enTant($proprietaire)->getJson('/api/commandes')->assertJsonCount(2, 'data');

        // Fiche client : l'accueil voit le linge en cours, pas ce que le client a dépensé.
        $client = Client::first();
        $this->enTant()->getJson("/api/clients/{$client->id}")
            ->assertJsonPath('data.historique', false)
            ->assertJsonPath('data.stats.en_cours', 1)
            ->assertJsonCount(1, 'data.commandes')
            ->assertJsonMissingPath('data.stats.total_depense');
        $this->enTant()->getJson('/api/clients')
            ->assertJsonPath('data.0.en_cours', 1)
            ->assertJsonMissingPath('data.0.total_depense');

        $this->enTant($proprietaire)->getJson("/api/clients/{$client->id}")
            ->assertJsonPath('data.historique', true)
            ->assertJsonPath('data.stats.nb_commandes', 2)
            ->assertJsonCount(2, 'data.commandes');
    }

    public function test_gestion_reservee_au_proprietaire(): void
    {
        $proprietaire = Employe::where('role', 'owner')->first();

        foreach (['/api/statistiques', '/api/parametres'] as $route) {
            $this->enTant()->getJson($route)->assertForbidden();
            $this->enTant($proprietaire)->getJson($route)->assertOk();
        }
    }

    public function test_reduction_fidelite_au_dixieme_depot(): void
    {
        for ($i = 1; $i <= 9; $i++) {
            $this->enTant()->postJson('/api/commandes', $this->depot())->assertJsonPath('data.remise', 0);
        }

        // 10ᵉ dépôt : 10 % de 1 100 F = 110 F, arrondi aux 5 F inférieurs.
        $this->enTant()->postJson('/api/commandes', $this->depot(['paiement' => ['statut' => 'en_attente', 'mode' => null]]))
            ->assertJsonPath('data.remise', 110)
            ->assertJsonPath('data.total_montant', 990);

        $this->enTant()->postJson('/api/commandes', $this->depot())->assertJsonPath('data.remise', 0);

        // Fidélité désactivée dans les paramètres.
        Parametre::definir(['fidelite_active' => false, 'fidelite_nombre' => 12]);
        $this->assertSame(0, (new \App\Services\Tarification)->remiseFidelite(12, 1000));
    }

    public function test_consommation_automatique_du_stock_au_lavage(): void
    {
        $proprietaire = Employe::where('role', 'owner')->first();
        $detergent = StockArticle::create(['nom' => 'Détergent', 'quantite_actuelle' => 5, 'unite' => 'litres', 'seuil_alerte' => 1, 'conso_quantite' => 0.2, 'conso_base' => 'depot']);
        $sachets = StockArticle::create(['nom' => 'Sachets', 'quantite_actuelle' => 10, 'unite' => 'pièces', 'seuil_alerte' => 2, 'conso_quantite' => 1, 'conso_base' => 'livraison']);
        $parPiece = StockArticle::create(['nom' => 'Lessive', 'quantite_actuelle' => 1, 'unite' => 'kg', 'seuil_alerte' => 0, 'conso_quantite' => 0.1, 'conso_base' => 'piece']);

        $id = $this->enTant()->postJson('/api/commandes', $this->depot())->json('data.id'); // 8 pièces, livraison
        $this->enTant($proprietaire)->postJson("/api/commandes/{$id}/avancer")->assertJsonPath('data.statut', 'lavage');

        $this->assertEquals(4.8, $detergent->fresh()->quantite_actuelle);
        $this->assertEquals(9, $sachets->fresh()->quantite_actuelle);
        $this->assertEquals(0.2, $parPiece->fresh()->quantite_actuelle); // 8 × 0,1 kg
        $this->assertSame(Commande::find($id)->numero, $this->enTant()->getJson("/api/stock/{$detergent->id}/mouvements")->json('data.0.commande'));

        // Pas de nouvelle consommation au passage à « Prêt ».
        $this->enTant()->postJson("/api/commandes/{$id}/avancer")->assertJsonPath('data.statut', 'pret');
        $this->assertEquals(4.8, $detergent->fresh()->quantite_actuelle);
    }

    public function test_statistiques_du_mois(): void
    {
        $proprietaire = Employe::where('role', 'owner')->first();
        $mois = now()->format('Y-m');

        $this->enTant()->postJson('/api/commandes', $this->depot())->assertCreated(); // 1 100 F payés
        $this->enTant()->postJson('/api/commandes', $this->depot(['paiement' => ['statut' => 'en_attente', 'mode' => null]]))->assertCreated();

        $reponse = $this->enTant($proprietaire)->getJson("/api/statistiques?mois={$mois}")
            ->assertOk()
            ->assertJsonPath('resume.chiffre_affaires', 2200)
            ->assertJsonPath('resume.encaisse', 1100)
            ->assertJsonPath('resume.commandes', 2)
            ->assertJsonPath('resume.panier_moyen', 1100)
            ->assertJsonPath('meilleurs_clients.0.nom', 'Aïcha Moussa')
            ->assertJsonMissingPath('resume.depenses')
            ->assertJsonMissingPath('resume.benefice');

        // Fermé le lundi : la semaine va du mardi au dimanche.
        $this->assertSame(['Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'], array_column($reponse->json('jours_semaine'), 'jour'));
    }

    public function test_parametres_tarifs_reglages_et_employes(): void
    {
        $proprietaire = Employe::where('role', 'owner')->first();
        $owner = fn () => $this->enTant($proprietaire);

        $linge = \App\Models\Tarif::where('categorie', 'linge')->first();
        $owner()->putJson("/api/parametres/tarifs/{$linge->id}", ['libelle' => 'Linge', 'prix_unitaire' => 150, 'actif' => true])->assertOk();
        $owner()->postJson('/api/parametres/tarifs', ['libelle' => 'Couverture', 'prix_unitaire' => 500])->assertCreated();

        $this->enTant()->postJson('/api/commandes', $this->depot(['articles' => ['linge' => 2, 'serviette' => 0, 'drap' => 0, 'couverture' => 1]]))
            ->assertJsonPath('data.total_montant', 2 * 150 + 500)
            ->assertJsonPath('data.articles.1.libelle', 'Couverture');

        $reglages = Parametre::tous();
        $owner()->putJson('/api/parametres/reglages', ['heure_retrait' => '19h'] + $reglages)->assertOk();
        $this->enTant()->getJson('/api/tarifs')->assertJsonPath('parametres.heure_retrait', '19h');

        $owner()->postJson('/api/parametres/employes', ['nom' => 'Sika Ahoui', 'role' => 'employe', 'pin' => '12'])
            ->assertUnprocessable()->assertJsonValidationErrors('pin');
        $sika = $owner()->postJson('/api/parametres/employes', ['nom' => 'Sika Ahoui', 'role' => 'employe', 'pin' => '4321'])
            ->assertCreated()->json('data.id');
        $this->postJson('/api/connexion', ['employe_id' => $sika, 'pin' => '4321'])->assertOk();

        // Il faut toujours garder au moins un propriétaire actif.
        $owner()->putJson("/api/parametres/employes/{$proprietaire->id}", ['nom' => 'BOSS', 'role' => 'employe', 'actif' => true])
            ->assertUnprocessable();

        // Nouveau code : les anciennes sessions de l'employé sont fermées.
        $jeton = JetonEmploye::ouvrir($this->employe);
        $owner()->putJson("/api/parametres/employes/{$this->employe->id}", ['nom' => 'Fatouma Bio', 'role' => 'employe', 'pin' => '5555', 'actif' => true])->assertOk();
        $this->withToken($jeton)->getJson('/api/dashboard')->assertUnauthorized();
    }

    public function test_suppression_du_compte_d_un_employe(): void
    {
        $proprietaire = Employe::where('role', 'owner')->first();
        $koffi = Employe::where('nom', 'Koffi Dossou')->first();

        // Koffi enregistre un dépôt, puis son compte est supprimé.
        $id = $this->enTant($koffi)->postJson('/api/commandes', $this->depot())->json('data.id');
        $jeton = JetonEmploye::ouvrir($koffi);

        $this->enTant()->deleteJson("/api/parametres/employes/{$koffi->id}")->assertForbidden();
        $this->enTant($proprietaire)->deleteJson("/api/parametres/employes/{$koffi->id}")->assertNoContent();

        // Il disparaît de la connexion et des paramètres, sa session est fermée…
        $this->getJson('/api/employes')->assertJsonMissing(['nom' => 'Koffi Dossou']);
        $this->enTant($proprietaire)->getJson('/api/parametres')->assertJsonMissing(['nom' => 'Koffi Dossou']);
        $this->withToken($jeton)->getJson('/api/dashboard')->assertUnauthorized();
        $this->postJson('/api/connexion', ['employe_id' => $koffi->id, 'pin' => '2222'])->assertUnprocessable();

        // … mais l'historique indique toujours qui a enregistré la commande.
        $this->enTant($proprietaire)->getJson("/api/commandes/{$id}")->assertJsonPath('data.employe.nom', 'Koffi Dossou');

        // Le nom peut être réutilisé pour un nouveau compte.
        $this->enTant($proprietaire)->postJson('/api/parametres/employes', ['nom' => 'Koffi Dossou', 'role' => 'employe', 'pin' => '3333'])->assertCreated();

        // Garde-fous : pas soi-même, pas le dernier propriétaire.
        $this->enTant($proprietaire)->deleteJson("/api/parametres/employes/{$proprietaire->id}")->assertUnprocessable();
        $this->assertNotSoftDeleted($proprietaire);
    }


    public function test_sauvegarde_de_la_base(): void
    {
        $proprietaire = Employe::where('role', 'owner')->first();
        $dossier = storage_path('framework/testing/sauvegardes-'.uniqid());
        Parametre::definir(['dossier_sauvegarde' => $dossier]);
        config(['speedlinge.dossier_sauvegarde' => $dossier]);
        $sauvegarde = app(\App\Services\Sauvegarde::class);

        // Tant qu'aucune copie n'existe, le tableau de bord alerte le propriétaire.
        $this->assertTrue($sauvegarde->estNecessaire());
        $this->enTant($proprietaire)->getJson('/api/dashboard')->assertJsonPath('sauvegarde.alerte', true);

        // La sauvegarde manuelle est réservée au propriétaire.
        $this->enTant()->postJson('/api/parametres/sauvegarder')->assertForbidden();

        // Copie réelle d'une base fichier (les tests tournent sinon dans une transaction,
        // ce que SQLite interdit pour ce type de copie ; en production il n'y en a pas).
        $base = $dossier.'/source.sqlite';
        @mkdir($dossier, 0o777, true);
        touch($base);
        config(['database.connections.base_fichier' => ['driver' => 'sqlite', 'database' => $base, 'prefix' => '']]);
        $defaut = config('database.default');
        config(['database.default' => 'base_fichier']);
        DB::connection('base_fichier')->statement('create table essai (valeur text)');
        DB::connection('base_fichier')->insert("insert into essai values ('bonjour')");

        $chemin = $sauvegarde->executer();

        config(['database.default' => $defaut]);

        $copie = new \PDO('sqlite:'.$chemin);
        $this->assertSame('bonjour', $copie->query('select valeur from essai')->fetchColumn());

        // Une seule sauvegarde par jour, et plus d'alerte.
        $this->assertFalse($sauvegarde->estNecessaire());
        $infos = $sauvegarde->infos();
        $this->assertFalse($infos['alerte']);
        $this->assertSame(1, $infos['copies']);
        $this->enTant($proprietaire)->getJson('/api/dashboard')->assertJsonPath('sauvegarde.alerte', false);

        DB::purge('base_fichier');
        unset($copie);
        array_map(fn ($f) => @unlink($f), glob($dossier.'/*'));
        @rmdir($dossier);
    }

}
