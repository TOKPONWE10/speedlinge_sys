<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\CommandeResource;
use App\Models\Client;
use App\Models\Commande;
use App\Models\Paiement;
use App\Services\Tarification;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class CommandeController extends Controller
{
    private const RELATIONS = ['client', 'employe', 'articles', 'paiements.employe'];

    /**
     * L'accueil travaille sur le linge présent à la boutique : commandes en cours
     * et retraits du jour. Les journées passées sont réservées au propriétaire.
     */
    private static function estProprietaire(Request $request): bool
    {
        return (bool) $request->attributes->get('employe')?->estProprietaire();
    }

    private static function estDuJour(Commande $commande): bool
    {
        return $commande->statut !== 'retire' || $commande->updated_at >= now()->startOfDay();
    }

    public function index(Request $request)
    {
        $commandes = Commande::with(self::RELATIONS)
            ->when($request->query('statut'), fn ($q, $statut) => $q->where('statut', $statut))
            ->when($request->query('client_id'), fn ($q, $id) => $q->where('client_id', $id))
            ->unless(self::estProprietaire($request), fn ($q) => $q->where(
                fn ($q) => $q->where('statut', '!=', 'retire')->orWhere('updated_at', '>=', now()->startOfDay()),
            ))
            ->latest()
            ->limit(200)
            ->get();

        return CommandeResource::collection($commandes);
    }

    public function show(Request $request, Commande $commande)
    {
        if (! self::estProprietaire($request) && ! self::estDuJour($commande)) {
            return response()->json([
                'message' => 'Cette commande a été retirée un autre jour : seul le propriétaire peut la consulter.',
            ], 403);
        }

        return new CommandeResource($commande->load(self::RELATIONS));
    }

    /** Enregistre un nouveau dépôt de linge. */
    public function store(Request $request, Tarification $tarification)
    {
        $donnees = $request->validate([
            'client.nom' => ['required', 'string', 'max:120'],
            'client.telephone' => ['required', 'string', 'max:30', function ($attribut, $valeur, $echec) {
                $longueur = strlen(Client::normaliserTelephone((string) $valeur));
                if ($longueur < 8 || $longueur > 12) {
                    $echec('Le numéro de téléphone doit contenir entre 8 et 12 chiffres.');
                }
            }],
            'client.civilite' => ['nullable', Rule::in(['madame', 'monsieur'])],
            'formule' => ['required', Rule::in(Tarification::FORMULES)],
            'articles' => ['present', 'array'],
            'articles.*' => ['integer', 'min:0', 'max:999'],
            'options.repassage' => ['nullable', 'integer', 'min:0', 'max:999'],
            'options.pressing' => ['nullable', 'integer', 'min:0', 'max:999'],
            'prix.*' => ['nullable', 'integer', 'min:0', 'max:1000000'],
            'livraison' => ['boolean'],
            'note' => ['nullable', 'string', 'max:1000'],
            'paiement.mode' => ['nullable', 'required_unless:paiement.statut,en_attente', Rule::in(Paiement::MODES)],
            'paiement.statut' => ['required', Rule::in(Paiement::STATUTS)],
            'paiement.montant' => ['nullable', 'integer', 'min:0'],
        ], [], [
            'client.nom' => 'nom du client',
            'client.telephone' => 'téléphone',
            'formule' => 'formule',
            'options.repassage' => 'pièces à repasser',
            'options.pressing' => 'pièces pressing',
            'paiement.mode' => 'mode de paiement',
            'paiement.statut' => 'statut du paiement',
            'paiement.montant' => "montant de l'acompte",
        ]);

        // Le total est toujours recalculé côté serveur à partir des tarifs en base.
        $lignes = $tarification->lignes(
            $donnees['formule'],
            $donnees['articles'],
            $donnees['options'] ?? [],
            $donnees['prix'] ?? [],
        );

        // Fidélité : réduction sur le Nᵉ dépôt du client (10ᵉ, 20ᵉ…).
        $telephone = Client::normaliserTelephone($donnees['client']['telephone']);
        $rang = Client::where('telephone', $telephone)->withCount('commandes')->first()?->commandes_count + 1;
        $remise = $tarification->remiseFidelite($rang, $lignes->sum('sous_total'));
        $total = $lignes->sum('sous_total') - $remise;
        $statutPaiement = $donnees['paiement']['statut'];
        $montantPaye = match ($statutPaiement) {
            'paye' => $total,
            'acompte' => (int) ($donnees['paiement']['montant'] ?? 0),
            'en_attente' => 0,
        };

        if ($statutPaiement === 'acompte' && ($montantPaye <= 0 || $montantPaye >= $total)) {
            throw ValidationException::withMessages([
                'paiement.montant' => "L'acompte doit être supérieur à 0 et inférieur au total ({$total} FCFA).",
            ]);
        }

        $employe = $request->attributes->get('employe');

        $commande = DB::transaction(function () use ($donnees, $telephone, $lignes, $total, $remise, $statutPaiement, $montantPaye, $employe) {
            $client = Client::firstOrNew(['telephone' => $telephone]);
            $client->nom = trim($donnees['client']['nom']);
            $client->civilite = $donnees['client']['civilite'] ?? $client->civilite;
            $client->save();

            $commande = Commande::create([
                'numero' => Commande::prochainNumero(),
                'client_id' => $client->id,
                'employe_id' => $employe->id,
                'statut' => 'depose',
                'formule' => $donnees['formule'],
                'livraison' => $donnees['livraison'] ?? false,
                'note' => $donnees['note'] ?? null,
                'total_montant' => $total,
                'remise' => $remise,
            ]);

            $commande->articles()->createMany($lignes->all());

            $commande->paiements()->create([
                'employe_id' => $employe->id,
                'mode' => $statutPaiement === 'en_attente' ? null : $donnees['paiement']['mode'],
                'statut' => $statutPaiement,
                'montant_paye' => $montantPaye,
                'date_paiement' => now(),
            ]);

            return $commande;
        });

        return (new CommandeResource($commande->load(self::RELATIONS)))
            ->response()
            ->setStatusCode(201);
    }

    /** Passe la commande au statut suivant (Déposé → En lavage → Prêt → Retiré). */
    public function avancer(Request $request, Commande $commande)
    {
        $suivant = $commande->statutSuivant();

        if (! $suivant) {
            return response()->json(['message' => 'Cette commande est déjà retirée.'], 422);
        }

        // Le linge n'est remis au client qu'une fois la commande entièrement payée.
        if ($suivant === 'retire' && ($reste = $commande->load('paiements')->resteAPayer()) > 0) {
            return response()->json([
                'message' => "Encaissez d'abord le paiement ({$reste} FCFA restants) avant de remettre le linge.",
            ], 422);
        }

        // On n'avance que si la commande est encore à l'étape qu'on vient de lire : deux appuis
        // rapprochés sur « Avancer », depuis l'accueil et la tablette ou par double-clic,
        // ne doivent pas faire sauter une étape au linge.
        $avancee = Commande::whereKey($commande->getKey())
            ->where('statut', $commande->statut)
            ->update(['statut' => $suivant, 'updated_at' => now()]) > 0;

        if (! $avancee) {
            return response()->json([
                'message' => 'Cette commande vient d’être avancée sur un autre appareil. L’écran va se remettre à jour.',
            ], 409);
        }

        return new CommandeResource($commande->fresh()->load(self::RELATIONS));
    }

    /** Ajoute un paiement (ex : solde versé au retrait). */
    public function ajouterPaiement(Request $request, Commande $commande)
    {
        $donnees = $request->validate([
            'mode' => ['required', Rule::in(Paiement::MODES)],
            'montant' => ['required', 'integer', 'min:1'],
        ], [], ['mode' => 'mode de paiement']);

        DB::beginTransaction();

        try {
            // Cette écriture prend le verrou de la base avant toute lecture : un second
            // encaissement lancé en même temps attend ici au lieu de calculer son reste
            // à payer sur des chiffres déjà périmés.
            $commande->touch();

            $reste = $commande->load('paiements')->resteAPayer();

            if ($reste === 0) {
                DB::rollBack();

                return response()->json(['message' => 'Cette commande est déjà entièrement payée.'], 422);
            }

            if ($donnees['montant'] > $reste) {
                DB::rollBack();
                $message = "Le montant ne peut pas dépasser le reste à payer ({$reste} FCFA).";

                return response()->json(['message' => $message, 'errors' => ['montant' => [$message]]], 422);
            }

            $commande->paiements()->create([
                'employe_id' => $request->attributes->get('employe')->id,
                'mode' => $donnees['mode'],
                'statut' => $donnees['montant'] >= $reste ? 'paye' : 'acompte',
                'montant_paye' => $donnees['montant'],
                'date_paiement' => now(),
            ]);

            DB::commit();
        } catch (\Throwable $e) {
            DB::rollBack();

            throw $e;
        }

        return new CommandeResource($commande->fresh()->load(self::RELATIONS));
    }
}
