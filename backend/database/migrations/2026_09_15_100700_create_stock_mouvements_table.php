<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('stock_mouvements', function (Blueprint $table) {
            $table->id();
            $table->foreignId('stock_article_id')->constrained('stock_articles')->cascadeOnDelete();
            $table->enum('type', ['entree', 'sortie']);
            $table->decimal('quantite', 10, 2);
            $table->foreignId('employe_id')->nullable()->constrained('employes');
            $table->dateTime('date');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('stock_mouvements');
    }
};
