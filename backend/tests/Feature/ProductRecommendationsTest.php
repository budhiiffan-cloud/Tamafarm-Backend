<?php

namespace Tests\Feature;

use App\Models\User;
use Database\Seeders\KatalogProdukSeeder;
use Database\Seeders\OrderDemoSeeder;
use Database\Seeders\PelangganSeeder;
use Illuminate\Foundation\Testing\LazilyRefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class ProductRecommendationsTest extends TestCase
{
    use LazilyRefreshDatabase;

    public function test_paid_history_and_buyer_isolation(): void
    {
        $this->seed([PelangganSeeder::class, KatalogProdukSeeder::class, OrderDemoSeeder::class]);
        $this->getJson('/api/produk-terlaris')->assertOk()->assertJsonCount(0, 'data');
        $buyer = User::where('username', 'pembeli_andi')->firstOrFail();
        $customer = DB::table('pelanggan')->where('id_user', $buyer->id_user)->value('id_pelanggan');
        $order = DB::table('pesanan')->where('id_pelanggan', $customer)->whereNotIn('status_pesanan', ['ditolak', 'dibatalkan'])->first();
        DB::table('pembayaran')->insert(['id_pesanan' => $order->id_pesanan, 'jenis' => 'dp', 'jumlah' => 50000, 'status_bayar' => 'dibayar']);
        $product = DB::table('detail_pesanan')->where('id_pesanan', $order->id_pesanan)->value('id_produk');
        $this->getJson('/api/produk-terlaris')->assertOk()->assertJsonCount(1, 'data')->assertJsonPath('data.0.id_produk', $product);
        $this->getJson('/api/pembeli/produk-sering-dibeli')->assertUnauthorized();
        $this->actingAs($buyer, 'sanctum')->getJson('/api/pembeli/produk-sering-dibeli')->assertOk()->assertJsonCount(1, 'data');
        $other = User::where('username', 'pembeli_sari')->firstOrFail();
        $this->actingAs($other, 'sanctum')->getJson('/api/pembeli/produk-sering-dibeli?id_pelanggan='.$customer)->assertOk()->assertJsonCount(0, 'data');
    }
}
