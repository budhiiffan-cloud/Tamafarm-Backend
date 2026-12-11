<?php

namespace Tests\Feature;

use App\Models\Kategori;
use App\Models\ProdukLobster;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class MobileIntegrationTest extends TestCase
{
    use RefreshDatabase;

    public function test_ai_consultation_answers_real_stock_guards_offtopic_and_switches_to_admin(): void
    {
        config(['services.gemini.key' => '']);

        $kat = Kategori::create(['nama_kategori' => 'Lobster Hidup', 'deskripsi' => 'Demo']);
        ProdukLobster::create([
            'id_kategori' => $kat->id_kategori,
            'nama_produk' => 'Lobster Air Tawar Medium',
            'satuan' => 'kg',
            'ukuran' => '50-80 gr',
            'harga' => 150000,
            'stok' => 12.5,
            'moq_restoran' => 2,
            'moq_luar_negeri' => 20,
        ]);

        $start = $this->postJson('/api/konsultasi/mulai');
        $start->assertCreated();
        $cid = $start->json('data.id_pelanggan');
        $token = $start->json('data.token_konsultasi');

        // 1. Tanya stok nyata
        $stockRes = $this->withHeaders(['X-Chat-Token' => $token])->postJson('/api/konsultasi/ai', [
            'prompt' => 'Stok lobster yang ready apa saja?',
            'id_pelanggan' => $cid,
        ]);
        $stockRes->assertOk()->assertJsonPath('data.mode', 'ai');
        $this->assertStringContainsString('Lobster Air Tawar Medium', $stockRes->json('data.reply'));
        $this->assertStringContainsString('12.5 kg', $stockRes->json('data.reply'));

        // 2. Di luar konteks Tamafarm
        $offTopicRes = $this->withHeaders(['X-Chat-Token' => $token])->postJson('/api/konsultasi/ai', [
            'prompt' => 'Siapa pemenang piala dunia tahun 2022?',
            'id_pelanggan' => $cid,
        ]);
        $offTopicRes->assertOk()->assertJsonPath('data.mode', 'ai');
        $this->assertStringContainsString('chat admin', $offTopicRes->json('data.reply'));

        // 3. Ketik chat admin -> alih ke mode admin & tersimpan di tabel konsultasi
        $adminRes = $this->withHeaders(['X-Chat-Token' => $token])->postJson('/api/konsultasi/ai', [
            'prompt' => 'chat admin',
            'id_pelanggan' => $cid,
        ]);
        $adminRes->assertOk()->assertJsonPath('data.mode', 'admin');

        $this->assertGreaterThanOrEqual(6, DB::table('konsultasi')->where('id_pelanggan', $cid)->count());
    }
}
