<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Parametre;
use App\Models\Tarif;

class TarifController extends Controller
{
    /** Tarifs actifs et réglages utiles à l'interface (message WhatsApp, MoMo Pay, fidélité). */
    public function index()
    {
        return [
            'data' => Tarif::where('actif', true)
                ->orderBy('ordre')
                ->get(['categorie', 'libelle', 'groupe', 'prix_unitaire', 'calcul', 'pieces_max']),
            'parametres' => Parametre::tous(),
        ];
    }
}
