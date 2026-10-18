<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\LazilyRefreshDatabase;
use PHPUnit\Framework\Attributes\TestWith;
use Tests\TestCase;

class StaffAccessTest extends TestCase
{
    use LazilyRefreshDatabase;

    #[TestWith(['admin'])]
    #[TestWith(['pemilik'])]
    public function test_staff_can_read_transaction_list_for_reports(string $role): void
    {
        $user = User::factory()->create(['role' => $role]);

        $response = $this->actingAs($user, 'sanctum')->getJson('/api/pengelolaan/pesanan');

        $response->assertOk()->assertJsonStructure(['data' => ['data', 'current_page', 'total']]);
    }

    public function test_transaction_list_returns_401_without_login(): void
    {
        $this->getJson('/api/pengelolaan/pesanan')->assertUnauthorized();
    }

    public function test_transaction_list_returns_403_for_customer(): void
    {
        $user = User::factory()->create(['role' => 'pelanggan']);

        $this->actingAs($user, 'sanctum')->getJson('/api/pengelolaan/pesanan')->assertForbidden();
    }

    #[TestWith(['POST', '/api/produk'])]
    #[TestWith(['POST', '/api/kategori'])]
    #[TestWith(['GET', '/api/pengelolaan/pesanan/AUDIT-ORDER'])]
    #[TestWith(['POST', '/api/pengelolaan/pesanan/AUDIT-ORDER/penawaran'])]
    #[TestWith(['POST', '/api/pengelolaan/pesanan/AUDIT-ORDER/tolak'])]
    #[TestWith(['POST', '/api/pengelolaan/pesanan/AUDIT-ORDER/pengiriman'])]
    #[TestWith(['POST', '/api/pengelolaan/pesanan/AUDIT-ORDER/pembayaran/1/verifikasi'])]
    #[TestWith(['GET', '/api/pengelolaan/konsultasi'])]
    public function test_admin_operations_return_403_for_owner(string $method, string $path): void
    {
        $user = User::factory()->create(['role' => 'pemilik']);

        $this->actingAs($user, 'sanctum')->json($method, $path)->assertForbidden();

        $this->assertDatabaseCount('produk_lobster', 0);
        $this->assertDatabaseCount('kategori', 0);
        $this->assertDatabaseCount('pesanan', 0);
        $this->assertDatabaseCount('pembayaran', 0);
        $this->assertDatabaseCount('pengiriman', 0);
    }
}
