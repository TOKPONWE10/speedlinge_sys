<?php

use App\Http\Controllers\Api\ClientController;
use App\Http\Controllers\Api\CommandeController;
use App\Http\Controllers\Api\ConnexionController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\EmployeController;
use App\Http\Controllers\Api\ParametresController;
use App\Http\Controllers\Api\StatistiquesController;
use App\Http\Controllers\Api\StockController;
use App\Http\Controllers\Api\TarifController;
use Illuminate\Support\Facades\Route;

// Écran de connexion : liste des profils, puis vérification du code PIN.
Route::get('/employes', [EmployeController::class, 'index']);
Route::post('/connexion', [ConnexionController::class, 'connexion']);

// Toutes les autres routes exigent une session ouverte avec le code PIN.
Route::middleware('employe')->group(function () {
    Route::post('/deconnexion', [ConnexionController::class, 'deconnexion']);

    Route::get('/tarifs', [TarifController::class, 'index']);
    Route::get('/dashboard', [DashboardController::class, 'index']);

    Route::get('/commandes', [CommandeController::class, 'index']);
    Route::post('/commandes', [CommandeController::class, 'store']);
    Route::get('/commandes/{commande}', [CommandeController::class, 'show']);
    Route::post('/commandes/{commande}/avancer', [CommandeController::class, 'avancer']);
    Route::post('/commandes/{commande}/paiements', [CommandeController::class, 'ajouterPaiement']);

    Route::get('/clients', [ClientController::class, 'index']);
    Route::get('/clients/{client}', [ClientController::class, 'show']);

    // L'accueil signale qu'un produit se termine ; la liste appartient au propriétaire.
    Route::get('/stock', [StockController::class, 'index']);
    Route::get('/stock/{article}/signalements', [StockController::class, 'signalements']);
    Route::post('/stock/{article}/signaler', [StockController::class, 'signaler']);

    // Gestion : réservé au propriétaire.
    Route::middleware('proprietaire')->group(function () {
        Route::post('/stock', [StockController::class, 'store']);
        Route::put('/stock/{article}', [StockController::class, 'update']);
        Route::delete('/stock/{article}', [StockController::class, 'destroy']);
        // Racheter le produit et clôturer le signalement, c'est l'affaire du propriétaire.
        Route::post('/stock/{article}/regler', [StockController::class, 'regler']);

        Route::get('/statistiques', [StatistiquesController::class, 'index']);

        Route::get('/parametres', [ParametresController::class, 'index']);
        Route::post('/parametres/sauvegarder', [ParametresController::class, 'sauvegarder']);
        Route::put('/parametres/reglages', [ParametresController::class, 'reglages']);
        Route::post('/parametres/tarifs', [ParametresController::class, 'ajouterTarif']);
        Route::put('/parametres/tarifs/{tarif}', [ParametresController::class, 'modifierTarif']);
        Route::post('/parametres/employes', [ParametresController::class, 'ajouterEmploye']);
        Route::put('/parametres/employes/{employe}', [ParametresController::class, 'modifierEmploye']);
        Route::delete('/parametres/employes/{employe}', [ParametresController::class, 'supprimerEmploye']);
    });
});
