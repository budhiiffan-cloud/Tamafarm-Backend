<?php

namespace Tests\Feature;

use App\Models\User;
use Database\Seeders\PelangganSeeder;
use Illuminate\Foundation\Testing\LazilyRefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class AdminOrderCategoriesTest extends TestCase
{
    use LazilyRefreshDatabase;

    private function addOrder(int $customer, int $number, string $status, bool $paid, bool $received): void
    {
        $id = DB::table('pesanan')->insertGetId(['id_pelanggan' => $customer, 'kode_pesanan' => 'CATEGORY-'.$number, 'tanggal' => '2026-11-05 12:00:00', 'status_pesanan' => $status, 'total' => 100000], 'id_pesanan');
        if ($paid) {
            foreach (['dp', 'pelunasan'] as $kind) {
                DB::table('pembayaran')->insert(['id_pesanan' => $id, 'jenis' => $kind, 'jumlah' => 50000, 'status_bayar' => 'dibayar']);
            }
        }
        DB::table('pengiriman')->insert(['id_pesanan' => $id, 'kurir' => 'jne', 'no_resi' => 'TEST'.$number, 'status_pengiriman' => $received ? 'diterima' : 'dikirim']);
    }

    public function test_categories_use_both_paid_balance_and_delivery_before_pagination(): void
    {
        $this->seed(PelangganSeeder::class);
        $customer = DB::table('pelanggan')->where('nama', 'like', '%Andi%')->first();
        $this->addOrder($customer->id_pelanggan, 1, 'lunas', true, true);
        $this->addOrder($customer->id_pelanggan, 2, 'lunas', true, false);
        $this->addOrder($customer->id_pelanggan, 3, 'menunggu_pelunasan', false, true);
        $this->addOrder($customer->id_pelanggan, 4, 'ditolak', false, false);
        $this->addOrder($customer->id_pelanggan, 5, 'dibatalkan', false, false);
        for ($i = 6; $i <= 26; $i++) {
            $this->addOrder($customer->id_pelanggan, $i, 'menunggu_persetujuan', false, false);
        }
        $staff = User::factory()->create(['role' => 'admin']);
        $this->actingAs($staff, 'sanctum');
        $this->getJson('/api/pengelolaan/pesanan?kategori=aktif&page=2')->assertOk()->assertJsonPath('data.total', 23)->assertJsonCount(3, 'data.data')->assertJsonPath('data.counts.selesai', 1)->assertJsonPath('data.counts.dibatalkan', 2)->assertJsonPath('data.counts.semua', 26);
        $this->getJson('/api/pengelolaan/pesanan?kategori=selesai')->assertOk()->assertJsonPath('data.total', 1)->assertJsonPath('data.data.0.kode_pesanan', 'CATEGORY-1');
        $this->getJson('/api/pengelolaan/pesanan?kategori=dibatalkan')->assertOk()->assertJsonPath('data.total', 2);
        $this->getJson('/api/pengelolaan/pesanan')->assertOk()->assertJsonPath('data.total', 26);
        $this->getJson('/api/pengelolaan/pesanan?q=Andi&dari=2026-11-05&sampai=2026-11-05')->assertOk()->assertJsonPath('data.total', 26);
        $this->getJson('/api/pengelolaan/pesanan?q=CATEGORY-1&kategori=selesai')->assertOk()->assertJsonPath('data.total', 1);
        $this->getJson('/api/pengelolaan/pesanan?sampai=2026-11-04')->assertOk()->assertJsonPath('data.total', 0)->assertJsonPath('data.counts.aktif', 0);
        $this->getJson('/api/pengelolaan/pesanan?dari=2026-11-06&sampai=2026-11-05')->assertUnprocessable();
        $this->getJson('/api/pengelolaan/pesanan?kategori=unknown')->assertUnprocessable();
    }

    public function test_customer_cannot_access_order_categories(): void
    {
        $this->getJson('/api/pengelolaan/pesanan?kategori=selesai')->assertUnauthorized();
        $buyer = User::factory()->create(['role' => 'pelanggan']);
        $this->actingAs($buyer, 'sanctum')->getJson('/api/pengelolaan/pesanan?kategori=selesai')->assertForbidden();
    }
}
