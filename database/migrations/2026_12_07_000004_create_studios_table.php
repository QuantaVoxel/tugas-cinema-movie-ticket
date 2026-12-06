<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('studios', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('cinema_id')->constrained()->cascadeOnDelete();
            $table->string('name', 80);
            $table->unsignedTinyInteger('regular_rows')->default(7);
            $table->unsignedTinyInteger('r1_seats_per_side')->default(8);
            $table->unsignedTinyInteger('regular_seats_per_side')->default(9);
            $table->unsignedTinyInteger('vip_seats_per_side')->default(4);
            $table->unsignedSmallInteger('total_seats')->default(132);
            $table->boolean('is_active')->default(true);
            $table->timestamps();

            $table->unique(['cinema_id', 'name']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('studios');
    }
};
