<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // « Ce produit se termine » : l'accueil signale, le propriétaire rachète et clôture.
        // Un signalement non réglé = un produit à racheter ; les anciens restent pour l'historique.
        Schema::create('stock_signalements', function (Blueprint $table) {
            $table->id();
            $table->foreignId('stock_article_id')->constrained('stock_articles')->cascadeOnDelete();
            $table->foreignId('employe_id')->nullable()->constrained('employes');
            $table->dateTime('signale_le');
            $table->dateTime('regle_le')->nullable();
            $table->foreignId('regle_par')->nullable()->constrained('employes');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('stock_signalements');
    }
};
