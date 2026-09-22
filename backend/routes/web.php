<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

/*
 * L'interface React (compilée avec `npm run build` dans le dossier frontend)
 * est placée dans public/app. Toute URL qui n'est pas une route API renvoie
 * vers cette application.
 */
Route::fallback(function (Request $request) {
    // Fichier introuvable (ex : /logo.png pas encore ajouté) : pas de page HTML à la place.
    if (pathinfo($request->path(), PATHINFO_EXTENSION) !== '') {
        abort(404);
    }

    $index = public_path('app/index.html');

    if (! file_exists($index)) {
        return response(
            "<h1>SpeedLinge</h1><p>L'interface n'est pas encore compilée. "
            .'Lancez <code>npm run build</code> dans le dossier <code>frontend</code>.</p>',
            503
        );
    }

    return response()->file($index, ['Cache-Control' => 'no-cache']);
});
