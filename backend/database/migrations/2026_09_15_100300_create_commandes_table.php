<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('commandes', function (Blueprint $table) {
            $table->id();
            $table->string('numero', 20)->unique();
            $table->foreignId('client_id')->constrained('clients');
            $table->foreignId('employe_id')->constrained('employes');
            $table->enum('statut', ['depose', 'lavage', 'pret', 'retire'])->default('depose');
            $table->enum('formule', ['lavage', 'lavage_sechage', 'lavage_sechage_repassage'])->default('lavage');
            $table->boolean('livraison')->default(false);
            $table->text('note')->nullable();
            $table->unsignedInteger('total_montant')->default(0);
            $table->timestamps();

            $table->index(['statut', 'updated_at']);
            $table->index('created_at');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('commandes');
    }
};
