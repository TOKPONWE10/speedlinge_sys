<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Tarifs stockés en base pour pouvoir être modifiés plus tard depuis un écran Paramètres.
     *
     * - groupe "lavage" : pièces comptées au dépôt (linge, serviette, drap, pull), prix à la pièce.
     * - groupe "option" : séchage (forfait), repassage et pressing (à la pièce).
     * - calcul "forfait" : prix fixe jusqu'à `pieces_max` pièces ; au-delà, l'accueil saisit le prix.
     */
    public function up(): void
    {
        Schema::create('tarifs', function (Blueprint $table) {
            $table->id();
            $table->string('categorie', 30)->unique();
            $table->string('libelle');
            $table->enum('groupe', ['lavage', 'option'])->default('lavage');
            $table->unsignedInteger('prix_unitaire');
            $table->enum('calcul', ['piece', 'forfait'])->default('piece');
            $table->unsignedSmallInteger('pieces_max')->nullable();
            $table->unsignedSmallInteger('ordre')->default(0);
            $table->boolean('actif')->default(true);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('tarifs');
    }
};
