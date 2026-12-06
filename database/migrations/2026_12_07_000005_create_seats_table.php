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
        Schema::create('seats', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('studio_id')->constrained()->cascadeOnDelete();
            $table->string('row_label', 10);
            $table->string('row_code', 10);
            $table->unsignedTinyInteger('row_order');
            $table->unsignedTinyInteger('seat_number');
            $table->string('side', 10);
            $table->string('seat_type', 16)->default('regular');
            $table->string('seat_code', 16);
            $table->boolean('is_inset')->default(false);
            $table->unsignedSmallInteger('display_order')->default(0);
            $table->timestamps();

            $table->unique(['studio_id', 'seat_code']);
            $table->index(['studio_id', 'row_order', 'display_order']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('seats');
    }
};
