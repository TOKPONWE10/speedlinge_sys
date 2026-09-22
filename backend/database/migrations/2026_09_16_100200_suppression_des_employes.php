<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Un employé supprimé disparaît de l'application, mais sa fiche est conservée
     * pour que l'historique (dépôts, paiements, stock) indique toujours qui a fait quoi.
     */
    public function up(): void
    {
        Schema::table('employes', function (Blueprint $table) {
            $table->softDeletes();
        });
    }

    public function down(): void
    {
        Schema::table('employes', fn (Blueprint $table) => $table->dropSoftDeletes());
    }
};
