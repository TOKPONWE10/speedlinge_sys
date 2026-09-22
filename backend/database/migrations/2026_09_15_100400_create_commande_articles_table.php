<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('commande_articles', function (Blueprint $table) {
            $table->id();
            $table->foreignId('commande_id')->constrained('commandes')->cascadeOnDelete();
            $table->string('categorie', 30);
            $table->unsignedInteger('quantite');
            $table->unsignedInteger('prix_unitaire');
            $table->unsignedInteger('sous_total');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('commande_articles');
    }
};
