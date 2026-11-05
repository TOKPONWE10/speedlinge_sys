<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\StockArticleResource;
use App\Models\StockArticle;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class StockController extends Controller
{
    /** Les produits signalés remontent en tête de liste. */
    public function index()
    {
        $articles = StockArticle::with('signalement.employe')
            ->orderBy('nom')
            ->get()
            ->sortByDesc(fn ($article) => $article->estSignale() ? 1 : 0)
            ->values();

        return StockArticleResource::collection($articles);
    }

    public function store(Request $request)
    {
        $article = StockArticle::create($this->valider($request));

        return (new StockArticleResource($article))->response()->setStatusCode(201);
    }

    public function update(Request $request, StockArticle $article)
    {
        $article->update($this->valider($request, $article));

        return new StockArticleResource($article->load('signalement.employe'));
    }

    public function destroy(StockArticle $article)
    {
        $article->delete();

        return response()->noContent();
    }

    /** L'accueil signale qu'un produit se termine. Deux appuis ne créent qu'un signalement. */
    public function signaler(Request $request, StockArticle $article)
    {
        DB::transaction(function () use ($article, $request) {
            $dejaSignale = $article->signalements()->whereNull('regle_le')->lockForUpdate()->exists();

            if (! $dejaSignale) {
                $article->signalements()->create([
                    'employe_id' => $request->attributes->get('employe')->id,
                    'signale_le' => now(),
                ]);
            }
        });

        return new StockArticleResource($article->load('signalement.employe'));
    }

    /** Le propriétaire a racheté le produit : le signalement est clôturé. */
    public function regler(Request $request, StockArticle $article)
    {
        $regles = $article->signalements()->whereNull('regle_le')->update([
            'regle_le' => now(),
            'regle_par' => $request->attributes->get('employe')->id,
        ]);

        if ($regles === 0) {
            return response()->json(['message' => 'Ce produit n’était pas signalé.'], 422);
        }

        return new StockArticleResource($article->load('signalement.employe'));
    }

    /** Historique des signalements d'un produit. */
    public function signalements(StockArticle $article)
    {
        return [
            'data' => $article->signalements()->with(['employe', 'regleur'])->limit(100)->get()->map(fn ($s) => [
                'id' => $s->id,
                'signale_le' => $s->signale_le->toIso8601String(),
                'signale_par' => $s->employe?->nom,
                'initiales' => $s->employe?->initiales,
                'regle_le' => $s->regle_le?->toIso8601String(),
                'regle_par' => $s->regleur?->nom,
            ]),
        ];
    }

    private function valider(Request $request, ?StockArticle $article = null): array
    {
        return $request->validate([
            'nom' => [
                'required', 'string', 'max:120',
                Rule::unique('stock_articles', 'nom')->ignore($article),
            ],
        ], ['nom.unique' => 'Ce produit est déjà dans la liste.'], ['nom' => 'nom']);
    }
}
