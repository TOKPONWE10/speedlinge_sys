<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // La liste des consommables de la buanderie : détergent, adoucissant, sachets…
        // Aucune quantité n'est suivie : l'accueil signale simplement qu'un produit se termine.
        Schema::create('stock_articles', function (Blueprint $table) {
            $table->id();
            $table->string('nom');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('stock_articles');
    }
};
