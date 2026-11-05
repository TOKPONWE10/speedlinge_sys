<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\EmployeResource;
use App\Models\Employe;
use App\Models\Parametre;
use App\Models\Tarif;
use App\Services\Sauvegarde;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

/** Écran Paramètres du propriétaire : tarifs, message WhatsApp, fidélité, employés. */
class ParametresController extends Controller
{
    public function index()
    {
        return [
            'reglages' => Parametre::tous(),
            'tarifs' => Tarif::orderBy('ordre')->get(['id', 'categorie', 'libelle', 'groupe', 'prix_unitaire', 'calcul', 'pieces_max', 'actif']),
            'employes' => EmployeResource::collection(Employe::orderByDesc('actif')->orderBy('nom')->get()),
            'sauvegarde' => app(Sauvegarde::class)->infos(),
        ];
    }

    public function reglages(Request $request)
    {
        $donnees = $request->validate([
            'heure_retrait' => ['required', 'string', 'max:20'],
            'momo_code' => ['required', 'string', 'max:40'],
            'momo_beneficiaire' => ['nullable', 'string', 'max:80'],
            'signature' => ['required', 'string', 'max:80'],
            // Le dossier est vérifié sur-le-champ : une erreur de chemin ne doit pas
            // se découvrir deux jours plus tard par le bandeau du tableau de bord.
            'dossier_sauvegarde' => ['required', 'string', 'max:255', function ($attribut, $valeur, $echec) {
                if ($raison = app(Sauvegarde::class)->raisonInutilisable((string) $valeur)) {
                    $echec($raison);
                }
            }],
            'fidelite_active' => ['required', 'boolean'],
            'fidelite_nombre' => ['required', 'integer', 'min:2', 'max:100'],
            'fidelite_remise' => ['required', 'integer', 'min:1', 'max:100'],
        ], [], [
            'heure_retrait' => 'heure de retrait',
            'momo_code' => 'code MoMo Pay',
            'momo_beneficiaire' => 'nom du bénéficiaire',
            'fidelite_nombre' => 'nombre de dépôts',
            'fidelite_remise' => 'réduction',
            'dossier_sauvegarde' => 'dossier de sauvegarde',
        ]);

        Parametre::definir($donnees);

        return ['reglages' => Parametre::tous(), 'sauvegarde' => app(Sauvegarde::class)->infos()];
    }

    public function modifierTarif(Request $request, Tarif $tarif)
    {
        $donnees = $request->validate([
            'libelle' => ['required', 'string', 'max:60'],
            'prix_unitaire' => ['required', 'integer', 'min:0', 'max:1000000'],
            'pieces_max' => ['nullable', 'integer', 'min:1', 'max:999'],
            'actif' => ['required', 'boolean'],
        ], [], ['prix_unitaire' => 'prix', 'pieces_max' => 'nombre de pièces du forfait']);

        if ($tarif->calcul !== 'forfait') {
            unset($donnees['pieces_max']);
        }

        $tarif->update($donnees);

        return ['data' => $tarif];
    }

    /** Nouvelle catégorie de pièce lavée (ex : couverture, rideau). */
    public function ajouterTarif(Request $request)
    {
        $donnees = $request->validate([
            'libelle' => ['required', 'string', 'max:60'],
            'prix_unitaire' => ['required', 'integer', 'min:0', 'max:1000000'],
        ], [], ['prix_unitaire' => 'prix']);

        $categorie = Str::slug($donnees['libelle'], '_');
        if ($categorie === '' || Tarif::where('categorie', $categorie)->exists()) {
            throw ValidationException::withMessages(['libelle' => 'Cette catégorie existe déjà.']);
        }

        $tarif = Tarif::create($donnees + [
            'categorie' => $categorie,
            'groupe' => 'lavage',
            'calcul' => 'piece',
            'ordre' => (int) Tarif::where('groupe', 'lavage')->max('ordre') + 1,
        ]);

        return response()->json(['data' => $tarif], 201);
    }

    public function ajouterEmploye(Request $request)
    {
        $donnees = $request->validate([
            'nom' => ['required', 'string', 'max:80', Rule::unique('employes', 'nom')->withoutTrashed()],
            'role' => ['required', Rule::in(['owner', 'employe'])],
            'pin' => ['required', 'digits:4'],
        ], ['pin.digits' => 'Le code doit contenir exactement 4 chiffres.'], ['role' => 'rôle', 'pin' => 'code']);

        $employe = Employe::create($donnees + ['initiales' => Employe::initialesDepuis($donnees['nom'])]);

        return (new EmployeResource($employe))->response()->setStatusCode(201);
    }

    public function modifierEmploye(Request $request, Employe $employe)
    {
        $donnees = $request->validate([
            'nom' => ['required', 'string', 'max:80', Rule::unique('employes', 'nom')->withoutTrashed()->ignore($employe->id)],
            'role' => ['required', Rule::in(['owner', 'employe'])],
            'pin' => ['nullable', 'digits:4'],
            'actif' => ['required', 'boolean'],
        ], ['pin.digits' => 'Le code doit contenir exactement 4 chiffres.'], ['role' => 'rôle', 'pin' => 'code']);

        $moi = $request->attributes->get('employe');
        $perdProprietaire = $employe->estProprietaire() && $employe->actif && ($donnees['role'] !== 'owner' || ! $donnees['actif']);

        if ($employe->is($moi) && ! $donnees['actif']) {
            throw ValidationException::withMessages(['actif' => 'Vous ne pouvez pas désactiver votre propre profil.']);
        }
        if ($perdProprietaire && Employe::where('role', 'owner')->where('actif', true)->count() <= 1) {
            throw ValidationException::withMessages(['role' => 'Il faut garder au moins un propriétaire actif.']);
        }

        $pinModifie = ! empty($donnees['pin']);
        if (! $pinModifie) {
            unset($donnees['pin']);
        }

        $employe->update($donnees + ['initiales' => Employe::initialesDepuis($donnees['nom'])]);

        // Nouveau code ou profil désactivé : l'employé doit se reconnecter sur ses appareils.
        if ($pinModifie || ! $employe->actif) {
            $employe->jetons()->when($employe->is($moi), fn ($q) => $q->where('jeton', '!=', hash('sha256', (string) $request->bearerToken())))->delete();
        }

        return new EmployeResource($employe);
    }

    /** Sauvegarde immédiate, déclenchée par le propriétaire. */
    public function sauvegarder(Sauvegarde $sauvegarde)
    {
        try {
            $fichier = $sauvegarde->executer();
        } catch (\Throwable $e) {
            return response()->json(['message' => $e->getMessage()], 422);
        }

        return ['fichier' => basename($fichier), 'sauvegarde' => $sauvegarde->infos()];
    }

    /** Supprime le compte : il disparaît de l'application, son nom reste dans l'historique. */
    public function supprimerEmploye(Request $request, Employe $employe)
    {
        if ($employe->is($request->attributes->get('employe'))) {
            return response()->json(['message' => 'Vous ne pouvez pas supprimer votre propre compte.'], 422);
        }

        if ($employe->estProprietaire() && $employe->actif && Employe::where('role', 'owner')->where('actif', true)->count() <= 1) {
            return response()->json(['message' => 'Impossible de supprimer le dernier propriétaire.'], 422);
        }

        $employe->jetons()->delete();
        $employe->delete();

        return response()->noContent();
    }
}
