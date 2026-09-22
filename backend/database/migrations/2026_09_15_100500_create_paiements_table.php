<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('paiements', function (Blueprint $table) {
            $table->id();
            $table->foreignId('commande_id')->constrained('commandes')->cascadeOnDelete();
            $table->foreignId('employe_id')->nullable()->constrained('employes');
            $table->enum('mode', ['cash', 'mtn_momo', 'moov_money'])->nullable();
            $table->enum('statut', ['paye', 'acompte', 'en_attente']);
            $table->unsignedInteger('montant_paye')->default(0);
            $table->dateTime('date_paiement');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('paiements');
    }
};
