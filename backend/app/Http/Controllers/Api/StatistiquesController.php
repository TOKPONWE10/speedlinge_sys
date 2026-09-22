<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Commande;
use App\Models\Paiement;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;

/**
 * Statistiques d'un mois :
 *  - chiffre d'affaires = total des dépôts enregistrés dans le mois ;
 *  - encaissé = paiements reçus dans le mois ;
 *  - SpeedLinge étant fermé le lundi, les jours de la semaine vont du mardi au dimanche.
 */
class StatistiquesController extends Controller
{
    public static function debutMois(?string $mois): Carbon
    {
        if ($mois && preg_match('/^\d{4}-\d{2}$/', $mois)) {
            return Carbon::createFromFormat('Y-m-d', "{$mois}-01")->startOfDay();
        }

        return now()->startOfMonth();
    }

    public function index(Request $request)
    {
        $debut = self::debutMois($request->query('mois'));
        $enCours = $debut->isSameMonth(now());
        $fin = $enCours ? now() : $debut->copy()->endOfMonth();

        // Mois en cours : comparaison avec la même période du mois précédent (du 1er au même jour).
        $precedent = $debut->copy()->subMonthNoOverflow();
        $finPrecedent = $enCours
            ? $precedent->copy()->day(min(now()->day, $precedent->daysInMonth))->endOfDay()
            : $precedent->copy()->endOfMonth();

        $actuel = $this->resume($debut, $fin);
        $avant = $this->resume($precedent, $finPrecedent) + ['jusqu_au' => $enCours ? $finPrecedent->day : null];

        $commandes = Commande::with(['client', 'employe', 'articles'])
            ->whereBetween('created_at', [$debut, $debut->copy()->endOfMonth()])
            ->get();
        $paiements = Paiement::with('employe')
            ->whereBetween('date_paiement', [$debut, $debut->copy()->endOfMonth()])
            ->where('montant_paye', '>', 0)
            ->get();

        $parJour = collect(range(1, $debut->daysInMonth))->map(function ($jour) use ($debut, $commandes, $paiements) {
            $date = $debut->copy()->day($jour)->toDateString();

            return [
                'date' => $date,
                'chiffre_affaires' => $commandes->filter(fn ($c) => $c->created_at->toDateString() === $date)->sum('total_montant'),
                'encaisse' => $paiements->filter(fn ($p) => $p->date_paiement->toDateString() === $date)->sum('montant_paye'),
                'commandes' => $commandes->filter(fn ($c) => $c->created_at->toDateString() === $date)->count(),
            ];
        });

        $joursSemaine = collect([2 => 'Mardi', 3 => 'Mercredi', 4 => 'Jeudi', 5 => 'Vendredi', 6 => 'Samedi', 7 => 'Dimanche'])
            ->map(fn ($nom, $iso) => [
                'jour' => $nom,
                'commandes' => $commandes->filter(fn ($c) => $c->created_at->dayOfWeekIso === $iso)->count(),
            ]);

        $pieces = $commandes->flatMap->articles->whereNotIn('categorie', ['sechage', 'repassage', 'pressing']);

        return [
            'mois' => $debut->format('Y-m'),
            'resume' => $actuel + [
                'panier_moyen' => $actuel['commandes'] ? (int) round($actuel['chiffre_affaires'] / $actuel['commandes']) : 0,
                'clients' => $commandes->pluck('client_id')->unique()->count(),
                'pieces' => $pieces->sum('quantite'),
                'remises' => $commandes->sum('remise'),
            ],
            'mois_precedent' => $avant,
            'par_jour' => $parJour->values(),
            'jours_semaine' => $joursSemaine->values(),
            'formules' => $commandes->groupBy('formule')->map(fn ($groupe, $formule) => [
                'formule' => $formule,
                'commandes' => $groupe->count(),
                'chiffre_affaires' => $groupe->sum('total_montant'),
            ])->sortByDesc('commandes')->values(),
            'options' => collect(['sechage', 'repassage', 'pressing'])->map(fn ($cat) => [
                'categorie' => $cat,
                'quantite' => $commandes->flatMap->articles->where('categorie', $cat)->sum('quantite'),
                'montant' => $commandes->flatMap->articles->where('categorie', $cat)->sum('sous_total'),
            ]),
            'pieces' => $pieces->groupBy('categorie')->map(fn ($g, $cat) => ['categorie' => $cat, 'quantite' => $g->sum('quantite')])
                ->sortByDesc('quantite')->values(),
            'modes_paiement' => $paiements->groupBy('mode')->map(fn ($g, $mode) => ['mode' => $mode, 'montant' => $g->sum('montant_paye')])
                ->sortByDesc('montant')->values(),
            'meilleurs_clients' => $commandes->groupBy('client_id')->map(fn ($g) => [
                'id' => $g->first()->client->id,
                'nom' => $g->first()->client->nom,
                'commandes' => $g->count(),
                'total' => $g->sum('total_montant'),
            ])->sortByDesc('total')->take(5)->values(),
            'employes' => $commandes->groupBy('employe_id')->map(fn ($g) => [
                'nom' => $g->first()->employe->nom,
                'depots' => $g->count(),
                'encaisse' => $paiements->where('employe_id', $g->first()->employe_id)->sum('montant_paye'),
            ])->sortByDesc('depots')->values(),
        ];
    }

    private function resume(Carbon $debut, Carbon $fin): array
    {
        $commandes = Commande::whereBetween('created_at', [$debut, $fin]);
        $encaisse = (int) Paiement::whereBetween('date_paiement', [$debut, $fin])->sum('montant_paye');

        return [
            'chiffre_affaires' => (int) (clone $commandes)->sum('total_montant'),
            'commandes' => (clone $commandes)->count(),
            'encaisse' => $encaisse,
        ];
    }
}
