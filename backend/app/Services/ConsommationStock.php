<?php

namespace App\Services;

use App\Models\Commande;
use App\Models\Employe;
use App\Models\StockArticle;

/**
 * Retire du stock les produits consommés quand une commande part au lavage :
 * une dose par dépôt, par pièce lavée, ou par livraison, selon le réglage de chaque article.
 */
class ConsommationStock
{
    public function appliquer(Commande $commande, Employe $employe): void
    {
        $commande->loadMissing('articles');
        $pieces = $commande->articles->whereNotIn('categorie', ['sechage', 'repassage', 'pressing'])->sum('quantite');

        $articles = StockArticle::whereNotNull('conso_base')->where('conso_quantite', '>', 0)->lockForUpdate()->get();

        foreach ($articles as $article) {
            $besoin = match ($article->conso_base) {
                'depot' => $article->conso_quantite,
                'piece' => $article->conso_quantite * $pieces,
                'livraison' => $commande->livraison ? $article->conso_quantite : 0,
            };

            // On ne bloque jamais le lavage : si le stock est insuffisant, il tombe à zéro.
            $retrait = round(min($besoin, $article->quantite_actuelle), 2);
            if ($retrait <= 0) {
                continue;
            }

            $article->update(['quantite_actuelle' => round($article->quantite_actuelle - $retrait, 2)]);
            $article->mouvements()->create([
                'type' => 'sortie',
                'quantite' => $retrait,
                'employe_id' => $employe->id,
                'commande_id' => $commande->id,
                'date' => now(),
            ]);
        }
    }
}
