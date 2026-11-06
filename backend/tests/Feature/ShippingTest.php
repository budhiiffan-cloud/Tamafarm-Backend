<?php

namespace Tests\Feature;

use App\Models\User;
use App\Services\RajaOngkir;
use Database\Seeders\KatalogProdukSeeder;
use Database\Seeders\OrderDemoSeeder;
use Database\Seeders\PelangganSeeder;
use Illuminate\Foundation\Testing\LazilyRefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class ShippingTest extends TestCase
{
    use LazilyRefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        config(['services.rajaongkir.key' => 'test-secret', 'services.rajaongkir.origin_id' => 123, 'cache.default' => 'array']);
        Http::preventStrayRequests();
    }

    public function test_costs_use_fixed_origin_and_cache_rates_without_exposing_key(): void
    {
        Http::fake(['*' => Http::response(['meta' => ['code' => 200], 'data' => [['code' => 'jne', 'service' => 'REG', 'cost' => 20000, 'etd' => '2-3 hari']]])]);
        $body = ['destination' => 456, 'weight' => 1500, 'courier' => 'jne', 'origin' => 999];
        $response = $this->postJson('/api/pengiriman/ongkir', $body)->assertOk()->assertJsonPath('data.0.cost', 20000);
        $this->assertStringNotContainsString('test-secret', $response->getContent());
        $this->assertNotNull(Cache::get('rajaongkir:quote:'.$response->json('data.0.id')));
        $this->postJson('/api/pengiriman/ongkir', $body)->assertOk();
        Http::assertSentCount(1);
        Http::assertSent(fn ($r) => $r['origin'] === 123 && $r['weight'] === 1500 && $r->hasHeader('key', 'test-secret'));
    }

    public function test_invalid_inputs_and_provider_failures_are_safe(): void
    {
        $this->postJson('/api/pengiriman/ongkir', ['destination' => 1, 'weight' => 0, 'courier' => 'unknown'])->assertUnprocessable();
        Http::assertNothingSent();
        Http::fake(['*' => Http::response(['message' => 'secret provider detail'], 403)]);
        $this->getJson('/api/pengiriman/tujuan?search=surabaya')->assertStatus(503)->assertDontSee('secret provider detail');
        Http::fake(['*' => Http::failedConnection()]);
        $this->getJson('/api/pengiriman/tujuan?search=bandung')->assertStatus(503);
    }

    public function test_origin_lookup_matches_specific_village_and_caches_destinations(): void
    {
        config(['services.rajaongkir.origin_id' => null]);
        Http::fake(['*' => Http::response(['data' => [['id' => 12, 'subdistrict_name' => 'Perak Timur', 'city_name' => 'SURABAYA'], ['id' => 13, 'subdistrict_name' => 'PERAK UTARA', 'city_name' => 'SURABAYA']]])]);
        $this->assertSame(13, app(RajaOngkir::class)->origin());
        $this->assertSame(13, app(RajaOngkir::class)->origin());
        Http::assertSentCount(1);
    }

    public function test_checkout_saves_server_quote_and_rejects_expired_quote(): void
    {
        $this->seed(KatalogProdukSeeder::class);
        $product = DB::table('produk_lobster')->where('stok', '>', 0)->first();
        $body = ['nama' => 'Pembeli Uji', 'no_hp' => '081234567890', 'alamat' => 'Alamat lengkap pengiriman', 'negara' => 'Indonesia', 'items' => [['id_produk' => $product->id_produk, 'jumlah' => 1]], 'shipping_quote_id' => str_repeat('a', 48)];
        $this->postJson('/api/pesanan', $body)->assertUnprocessable()->assertJsonValidationErrors('shipping_quote_id');
        $quote = ['cost' => 20000, 'courier' => 'jne', 'service' => 'REG', 'weight' => 1000, 'destination' => 456];
        Cache::put('rajaongkir:quote:'.$body['shipping_quote_id'], $quote, 1800);
        $response = $this->postJson('/api/pesanan', $body + ['shipping_cost' => 1])->assertCreated();
        $order = DB::table('pesanan')->where('kode_pesanan', $response->json('data.kode_pesanan'))->first();
        $this->assertSame(20000, json_decode($order->data_pengiriman, true)['estimasi_ongkir']['cost']);
    }

    public function test_tracking_is_private_and_uses_stored_resi(): void
    {
        $this->seed([PelangganSeeder::class, KatalogProdukSeeder::class, OrderDemoSeeder::class]);
        $order = DB::table('pesanan')->join('pengiriman', 'pesanan.id_pesanan', '=', 'pengiriman.id_pesanan')->first();
        DB::table('pengiriman')->where('id_pesanan', $order->id_pesanan)->update(['kurir' => 'JNE', 'no_resi' => 'TEST123']);
        $ownerId = DB::table('pelanggan')->where('id_pelanggan', $order->id_pelanggan)->value('id_user');
        $owner = User::findOrFail($ownerId);
        $other = User::where('role', 'pelanggan')->where('id_user', '!=', $ownerId)->firstOrFail();
        $url = '/api/pesanan/'.$order->kode_pesanan.'/lacak';
        $this->getJson($url)->assertNotFound();
        $this->actingAs($other, 'sanctum')->getJson($url)->assertNotFound();
        Http::assertNothingSent();
        Http::fake(['*' => Http::response(['data' => ['summary' => ['status' => 'ON PROCESS'], 'manifest' => [['manifest_description' => 'Dalam perjalanan']]]])]);
        $this->actingAs($owner, 'sanctum')->getJson($url)->assertOk()->assertJsonPath('data.status', 'ON PROCESS');
        Http::assertSent(fn ($r) => $r['awb'] === 'TEST123' && $r['courier'] === 'jne');
    }
}
