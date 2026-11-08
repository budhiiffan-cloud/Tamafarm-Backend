<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('konsultasi', function (Blueprint $table): void {
            $table->foreignId('id_produk')->nullable()->constrained('produk_lobster', 'id_produk')->nullOnDelete();
            $table->string('nama_produk')->nullable();
            $table->foreignId('balas_id')->nullable()->constrained('konsultasi', 'id_konsultasi')->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('konsultasi', function (Blueprint $table): void {
            $table->dropConstrainedForeignId('balas_id');
            $table->dropConstrainedForeignId('id_produk');
            $table->dropColumn('nama_produk');
        });
    }
};
