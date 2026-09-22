<?php

namespace App\Http\Resources;

use App\Models\Tarif;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class CommandeResource extends JsonResource
{
    /** Libellés des tarifs (y compris les catégories ajoutées dans Paramètres), chargés une fois par requête. */
    private static function libelles(): array
    {
        $attributs = request()->attributes;
        if (! $attributs->has('libelles_tarifs')) {
            $attributs->set('libelles_tarifs', Tarif::pluck('libelle', 'categorie')->all());
        }

        return $attributs->get('libelles_tarifs');
    }

    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'numero' => $this->numero,
            'statut' => $this->statut,
            'statut_suivant' => $this->statutSuivant(),
            'formule' => $this->formule,
            'livraison' => $this->livraison,
            'note' => $this->note,
            'total_montant' => $this->total_montant,
            'remise' => $this->remise,
            'montant_paye' => $this->montantPaye(),
            'reste_a_payer' => $this->resteAPayer(),
            'statut_paiement' => $this->statutPaiement(),
            'client' => $this->whenLoaded('client', fn () => [
                'id' => $this->client->id,
                'nom' => $this->client->nom,
                'telephone' => $this->client->telephone,
                'civilite' => $this->client->civilite,
            ]),
            'employe' => new EmployeResource($this->whenLoaded('employe')),
            'articles' => $this->articles->map(fn ($a) => [
                'categorie' => $a->categorie,
                'libelle' => self::libelles()[$a->categorie] ?? null,
                'quantite' => $a->quantite,
                'prix_unitaire' => $a->prix_unitaire,
                'sous_total' => $a->sous_total,
            ]),
            'paiements' => $this->paiements->map(fn ($p) => [
                'id' => $p->id,
                'mode' => $p->mode,
                'statut' => $p->statut,
                'montant_paye' => $p->montant_paye,
                'date_paiement' => $p->date_paiement?->toIso8601String(),
                'employe' => $p->employe?->initiales,
            ]),
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}
