<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Code PIN à 4 chiffres par employé, et jetons de session remis après saisie du code.
     */
    public function up(): void
    {
        Schema::table('employes', function (Blueprint $table) {
            $table->string('pin')->nullable()->after('role');
        });

        Schema::create('jetons_employes', function (Blueprint $table) {
            $table->id();
            $table->foreignId('employe_id')->constrained('employes')->cascadeOnDelete();
            $table->string('jeton', 64)->unique();
            $table->dateTime('derniere_activite');
            $table->timestamp('created_at')->nullable();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('jetons_employes');
        Schema::table('employes', fn (Blueprint $table) => $table->dropColumn('pin'));
    }
};
