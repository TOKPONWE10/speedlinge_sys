<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('stock_articles', function (Blueprint $table) {
            $table->id();
            $table->string('nom');
            $table->decimal('quantite_actuelle', 10, 2)->default(0);
            $table->string('unite', 30);
            $table->decimal('seuil_alerte', 10, 2)->default(0);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('stock_articles');
    }
};
