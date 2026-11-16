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
        Schema::table('pelanggan', function (Blueprint $table) {
            if (!Schema::hasColumn('pelanggan', 'is_blocked')) {
                $table->boolean('is_blocked')->default(false)->after('tipe_pembeli');
            }
        });

        Schema::table('pesanan', function (Blueprint $table) {
            if (!Schema::hasColumn('pesanan', 'is_po')) {
                $table->boolean('is_po')->default(false)->after('status_pesanan');
            }
            if (!Schema::hasColumn('pesanan', 'estimasi_kirim')) {
                $table->date('estimasi_kirim')->nullable()->after('is_po');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('pelanggan', function (Blueprint $table) {
            if (Schema::hasColumn('pelanggan', 'is_blocked')) {
                $table->dropColumn('is_blocked');
            }
        });

        Schema::table('pesanan', function (Blueprint $table) {
            if (Schema::hasColumn('pesanan', 'is_po')) {
                $table->dropColumn('is_po');
            }
            if (Schema::hasColumn('pesanan', 'estimasi_kirim')) {
                $table->dropColumn('estimasi_kirim');
            }
        });
    }
};
