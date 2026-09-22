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

        // Consommation automatique : quantité retirée à chaque dépôt, par pièce, ou par livraison.
        Schema::table('stock_articles', function (Blueprint $table) {
            $table->decimal('conso_quantite', 10, 2)->nullable()->after('seuil_alerte');
            $table->enum('conso_base', ['depot', 'piece', 'livraison'])->nullable()->after('conso_quantite');
        });

        Schema::table('stock_mouvements', function (Blueprint $table) {
            $table->foreignId('commande_id')->nullable()->after('employe_id')->constrained('commandes')->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('stock_mouvements', function (Blueprint $table) {
            $table->dropConstrainedForeignId('commande_id');
        });
        Schema::table('stock_articles', fn (Blueprint $table) => $table->dropColumn(['conso_quantite', 'conso_base']));
        Schema::table('commandes', fn (Blueprint $table) => $table->dropColumn('remise'));
        Schema::dropIfExists('parametres');
    }
};
