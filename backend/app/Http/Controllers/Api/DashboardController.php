<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\CommandeResource;
use App\Http\Resources\StockArticleResource;
use App\Models\Commande;
use App\Models\Paiement;
use App\Models\StockArticle;
use App\Services\Sauvegarde;

class DashboardController extends Controller
{
    public function index(Sauvegarde $sauvegarde)
    {
        $debutJour = now()->startOfDay();

        $commandes = Commande::with(['client', 'employe', 'articles', 'paiements.employe'])
            ->where(function ($q) use ($debutJour) {
                // Les commandes retirées ne restent affichées que le jour de leur retrait.
                $q->where('statut', '!=', 'retire')
                    ->orWhere('updated_at', '>=', $debutJour);
            })
            ->orderBy('created_at')
            ->get();

        $commandesDuJour = Commande::where('created_at', '>=', $debutJour);
        $stockBas = StockArticle::bas()->orderBy('nom')->get();

        return [
            'stats' => [
                'commandes_jour' => (clone $commandesDuJour)->count(),
                'chiffre_affaires_jour' => (int) (clone $commandesDuJour)->sum('total_montant'),
                'encaisse_jour' => (int) Paiement::where('date_paiement', '>=', $debutJour)->sum('montant_paye'),
                'en_cours' => Commande::where('statut', '!=', 'retire')->count(),
                'stock_bas' => $stockBas->count(),
            ],
            'stock_bas' => StockArticleResource::collection($stockBas),
            'sauvegarde' => $sauvegarde->infos(),
            'commandes' => CommandeResource::collection($commandes),
        ];
    }
}
