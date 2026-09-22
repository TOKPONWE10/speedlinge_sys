<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\StockArticleResource;
use App\Models\StockArticle;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class StockController extends Controller
{
    private const ATTRIBUTS = [
        'nom' => 'nom',
        'unite' => 'unité',
        'quantite_actuelle' => 'quantité',
        'seuil_alerte' => "seuil d'alerte",
        'conso_quantite' => 'consommation automatique',
        'conso_base' => 'base de consommation',
    ];

    public function index()
    {
        return StockArticleResource::collection(StockArticle::orderBy('nom')->get());
    }

    public function store(Request $request)
    {
        $donnees = $request->validate([
            'nom' => ['required', 'string', 'max:120'],
            'unite' => ['required', 'string', 'max:30'],
            'quantite_actuelle' => ['required', 'numeric', 'min:0'],
            'seuil_alerte' => ['required', 'numeric', 'min:0'],
            'conso_quantite' => ['nullable', 'numeric', 'min:0', 'max:100000'],
            'conso_base' => ['nullable', 'required_with:conso_quantite', Rule::in(['depot', 'piece', 'livraison'])],
        ], [], self::ATTRIBUTS);

        $article = DB::transaction(function () use ($donnees, $request) {
            $article = StockArticle::create(self::sansConsoVide($donnees));

            // La quantité de départ est tracée comme une première entrée.
            if ($article->quantite_actuelle > 0) {
                $article->mouvements()->create([
                    'type' => 'entree',
                    'quantite' => $article->quantite_actuelle,
                    'employe_id' => $request->attributes->get('employe')->id,
                    'date' => now(),
                ]);
            }

            return $article;
        });

        return (new StockArticleResource($article))->response()->setStatusCode(201);
    }

    public function update(Request $request, StockArticle $article)
    {
        $donnees = $request->validate([
            'nom' => ['required', 'string', 'max:120'],
            'unite' => ['required', 'string', 'max:30'],
            'seuil_alerte' => ['required', 'numeric', 'min:0'],
            'conso_quantite' => ['nullable', 'numeric', 'min:0', 'max:100000'],
            'conso_base' => ['nullable', 'required_with:conso_quantite', Rule::in(['depot', 'piece', 'livraison'])],
        ], [], self::ATTRIBUTS);

        $article->update(self::sansConsoVide($donnees));

        return new StockArticleResource($article);
    }

    /** Sans quantité de consommation, pas de consommation automatique. */
    private static function sansConsoVide(array $donnees): array
    {
        if (empty($donnees['conso_quantite'])) {
            $donnees['conso_quantite'] = null;
            $donnees['conso_base'] = null;
        }

        return $donnees;
    }

    public function destroy(StockArticle $article)
    {
        $article->delete();

        return response()->noContent();
    }

    /** Ajoute ou retire une quantité, en enregistrant le mouvement. */
    public function mouvement(Request $request, StockArticle $article)
    {
        $donnees = $request->validate([
            'type' => ['required', Rule::in(['entree', 'sortie'])],
            'quantite' => ['required', 'numeric', 'gt:0'],
        ], [], ['quantite' => 'quantité']);

        $article = DB::transaction(function () use ($article, $donnees, $request) {
            $article = StockArticle::lockForUpdate()->findOrFail($article->id);
            $delta = $donnees['type'] === 'entree' ? $donnees['quantite'] : -$donnees['quantite'];

            if ($article->quantite_actuelle + $delta < 0) {
                throw ValidationException::withMessages([
                    'quantite' => "Stock insuffisant : il reste {$article->quantite_actuelle} {$article->unite}.",
                ]);
            }

            $article->update(['quantite_actuelle' => round($article->quantite_actuelle + $delta, 2)]);
            $article->mouvements()->create([
                'type' => $donnees['type'],
                'quantite' => $donnees['quantite'],
                'employe_id' => $request->attributes->get('employe')->id,
                'date' => now(),
            ]);

            return $article;
        });

        return new StockArticleResource($article);
    }

    /** Historique des mouvements d'un article. */
    public function mouvements(StockArticle $article)
    {
        return [
            'data' => $article->mouvements()->with(['employe', 'commande:id,numero'])->limit(100)->get()->map(fn ($m) => [
                'id' => $m->id,
                'type' => $m->type,
                'quantite' => $m->quantite,
                'date' => $m->date->toIso8601String(),
                'employe' => $m->employe?->nom,
                'initiales' => $m->employe?->initiales,
                'commande' => $m->commande?->numero,
            ]),
        ];
    }
}
