<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('thread_transactions', function (Blueprint $table): void {
            $table->id();
            $table->unsignedBigInteger('id_user');
            $table->uuid('batch_id');
            $table->string('id_tran')->unique();
            $table->unsignedInteger('id_brg');
            $table->unsignedInteger('jml_brg');
            $table->timestamp('tgl_tran');
            $table->unsignedBigInteger('hrg_brg');
            $table->unsignedBigInteger('total_hrg');
            $table->string('mode', 30);
            $table->string('source_app', 60)->default('pertemuan12');
            $table->timestamps();

            $table->index(['id_user', 'created_at']);
            $table->index(['id_user', 'batch_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('thread_transactions');
    }
};
