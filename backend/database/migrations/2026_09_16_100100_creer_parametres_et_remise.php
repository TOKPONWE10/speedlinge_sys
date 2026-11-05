<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Réglages modifiables depuis l'écran Paramètres (message WhatsApp, fidélité…).
        Schema::create('parametres', function (Blueprint $table) {
            $table->string('cle', 60)->primary();
            $table->text('valeur')->nullable();
            $table->timestamps();
        });

        // Réduction de fidélité appliquée à la commande (total_montant = montant après réduction).
        Schema::table('commandes', function (Blueprint $table) {
            $table->unsignedInteger('remise')->default(0)->after('total_montant');
        });
    }

    public function down(): void
    {
        Schema::table('commandes', fn (Blueprint $table) => $table->dropColumn('remise'));
        Schema::dropIfExists('parametres');
    }
};
