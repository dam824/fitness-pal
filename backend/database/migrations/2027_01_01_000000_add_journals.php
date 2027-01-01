<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->uuid('public_id')->unique();
            $table->boolean('owner')->default(false);
        });
        Schema::create('journals', function (Blueprint $table) {
            $table->foreignId('user_id')->primary()->constrained()->cascadeOnDelete();
            $table->unsignedBigInteger('revision')->default(0);
            $table->longText('document')->nullable();
            $table->timestampsTz();
        });
        Schema::create('invitations', function (Blueprint $table) {
            $table->string('digest', 64)->primary();
            $table->timestampTz('expires_at')->nullable();
        });
        // Un verrou unique pour sérialiser la création du premier compte.
        DB::table('invitations')->insert(['digest' => 'setup']);
    }

    public function down(): void
    {
        Schema::dropIfExists('invitations');
        Schema::dropIfExists('journals');
        Schema::table('users', fn (Blueprint $t) => $t->dropColumn(['owner', 'public_id']));
    }
};
