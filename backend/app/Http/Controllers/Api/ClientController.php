<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\CommandeResource;
use App\Models\Client;
use App\Models\Commande;
use Illuminate\Http\Request;

class ClientController extends Controller
{
    /**
     * L'accueil a besoin de retrouver un client et sa commande en cours.
     * Ce qu'il a dépensé au fil des mois ne regarde que le propriétaire.
     */
    private static function estProprietaire(Request $request): bool
    {
        return (bool) $request->attributes->get('employe')?->estProprietaire();
    }

    /** Liste des clients, avec recherche par nom ou téléphone (?q=). */
    public function index(Request $request)
    {
        $recherche = trim((string) $request->query('q', ''));
        $chiffres = preg_replace('/\D/', '', $recherche);
        $proprietaire = self::estProprietaire($request);

        $clients = Client::query()
            ->withCount(['commandes as en_cours_count' => fn ($q) => $q->where('statut', '!=', 'retire')])
            ->when($proprietaire, fn ($q) => $q
                ->withCount('commandes')
                ->withSum('commandes', 'total_montant')
                ->withMax('commandes', 'created_at'))
            ->when($recherche !== '', function ($q) use ($recherche, $chiffres) {
                $q->where(function ($q) use ($recherche, $chiffres) {
                    $q->where('nom', 'like', '%'.$recherche.'%');
                    if (strlen($chiffres) >= 2) {
                        $q->orWhere('telephone', 'like', '%'.$chiffres.'%');
                    }
                });
            })
            ->orderBy('nom')
            ->limit(min(500, $request->integer('limit', 500)))
            ->get();

        return [
            'data' => $clients->map(fn (Client $c) => array_filter([
                'id' => $c->id,
                'nom' => $c->nom,
                'telephone' => $c->telephone,
                'civilite' => $c->civilite,
                'en_cours' => $c->en_cours_count,
                'nb_commandes' => $proprietaire ? $c->commandes_count : null,
                'total_depense' => $proprietaire ? (int) $c->commandes_sum_total_montant : null,
                'derniere_commande' => $proprietaire ? $c->commandes_max_created_at : null,
            ], fn ($v) => $v !== null)),
        ];
    }

    /** Fiche client : identité, statistiques et historique des commandes. */
    public function show(Request $request, Client $client)
    {
        $proprietaire = self::estProprietaire($request);

        $commandes = $client->commandes()
            ->with(['client', 'employe', 'articles', 'paiements.employe'])
            // L'accueil ne voit que le linge encore à la boutique, pas l'historique.
            ->when(! $proprietaire, fn ($q) => $q->where('statut', '!=', 'retire'))
            ->latest()
            ->get();

        $stats = ['en_cours' => $commandes->where('statut', '!=', 'retire')->count()];

        if ($proprietaire) {
            $stats = [
                'nb_commandes' => $commandes->count(),
                'total_depense' => (int) $commandes->sum('total_montant'),
                'total_paye' => (int) $commandes->sum(fn (Commande $c) => $c->montantPaye()),
            ] + $stats;
        }

        return [
            'data' => [
                'id' => $client->id,
                'nom' => $client->nom,
                'telephone' => $client->telephone,
                'civilite' => $client->civilite,
                'created_at' => $client->created_at?->toIso8601String(),
                'historique' => $proprietaire,
                'stats' => $stats,
                'commandes' => CommandeResource::collection($commandes),
            ],
        ];
    }
}
