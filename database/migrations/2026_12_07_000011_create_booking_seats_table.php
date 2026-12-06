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
        Schema::create('booking_seats', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('booking_id')->constrained()->cascadeOnDelete();
            $table->foreignId('showtime_id')->constrained()->restrictOnDelete();
            $table->foreignId('seat_id')->constrained()->restrictOnDelete();
            $table->string('seat_code', 16);
            $table->string('seat_type', 16);
            $table->unsignedBigInteger('unit_price');
            $table->string('lock_status', 20)->default('reserved');
            $table->unsignedTinyInteger('is_active')->nullable()->default(1);
            $table->timestamps();

            $table->unique(['showtime_id', 'seat_id', 'is_active'], 'booking_seats_active_lock_unique');
            $table->index(['showtime_id', 'is_active']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('booking_seats');
    }
};
