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
        Schema::create('movies', function (Blueprint $table): void {
            $table->id();
            $table->string('source', 20)->default('manual');
            $table->string('kinocheck_id', 32)->nullable()->unique();
            $table->unsignedBigInteger('tmdb_id')->nullable()->index();
            $table->string('imdb_id', 20)->nullable()->index();
            $table->string('title');
            $table->string('slug')->unique();
            $table->unsignedSmallInteger('release_year')->nullable();
            $table->date('release_date')->nullable();
            $table->unsignedSmallInteger('duration_minutes')->nullable();
            $table->text('synopsis')->nullable();
            $table->string('poster_path')->nullable();
            $table->string('trailer_youtube_id', 32)->nullable();
            $table->string('trailer_url')->nullable();
            $table->string('trailer_thumbnail_url')->nullable();
            $table->json('genres')->nullable();
            $table->string('status', 20)->default('draft')->index();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('movies');
    }
};
