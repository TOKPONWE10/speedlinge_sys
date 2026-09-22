<?php

/*
 * Réglages propres à SpeedLinge, modifiables dans le fichier .env
 * (puis redémarrer demarrer.bat).
 */
return [
    // Heure limite annoncée au client pour récupérer son linge.
    'heure_retrait' => env('SPEEDLINGE_HEURE_RETRAIT', '19h30'),

    // Code marchand MoMo Pay (le montant et # sont ajoutés automatiquement).
    'momo_code' => env('SPEEDLINGE_MOMO_CODE', '*000*00*000000'),

    // Nom qui doit apparaître comme bénéficiaire sur la capture du paiement MoMo.
    'momo_beneficiaire' => env('SPEEDLINGE_MOMO_BENEFICIAIRE', 'Nom du bénéficiaire'),

    // Signature en bas des messages WhatsApp.
    'signature' => env('SPEEDLINGE_SIGNATURE', 'Nom de la boutique'),

    // Dossier où sont copiées les sauvegardes (par défaut : Documents de l'utilisateur Windows).
    'dossier_sauvegarde' => env('SPEEDLINGE_DOSSIER_SAUVEGARDE') ?: (
        ($profil = env('USERPROFILE') ?: env('HOME'))
            ? rtrim(str_replace('\\', '/', $profil), '/').'/Documents/Sauvegardes SpeedLinge'
            : storage_path('sauvegardes')
    ),

    // Nombre de copies conservées (les plus anciennes sont effacées).
    'sauvegardes_gardees' => (int) env('SPEEDLINGE_SAUVEGARDES_GARDEES', 30),
];
