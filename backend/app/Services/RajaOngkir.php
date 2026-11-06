<?php

namespace App\Services;

use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;

class RajaOngkir
{
    public const COURIERS = ['jne', 'jnt', 'sicepat', 'pos', 'tiki'];

    public function call(string $method, string $path, array $data): array
    {
        $key = config('services.rajaongkir.key');
        abort_unless($key, 503, 'API pengiriman belum dikonfigurasi.');
        try {
            $client = Http::baseUrl('https://rajaongkir.komerce.id/api/v1')->withHeaders(['key' => $key])->withUserAgent('Tamafarm/1.0')->acceptJson()->connectTimeout(5)->timeout(20)->asForm();
            $response = $method === 'get' ? $client->get($path, $data) : $client->post($path, $data);
        } catch (ConnectionException) {
            abort(503, 'Layanan pengiriman belum dapat dihubungi. Silakan coba lagi.');
        }
        abort_if(in_array($response->status(), [401, 403]), 503, 'Akses API RajaOngkir ditolak. Admin perlu memeriksa API key dan akses akun.');
        abort_if($response->status() === 429, 503, 'Kuota pengecekan pengiriman sedang terbatas. Coba kembali nanti.');
        abort_unless($response->successful() && (int) $response->json('meta.code', 200) === 200 && is_array($response->json('data')), 422, 'Data pengiriman tidak tersedia. Periksa tujuan, kurir, atau resi.');

        return $response->json('data');
    }

    public function destinations(string $search): array
    {
        return Cache::remember('rajaongkir:destination:'.hash('sha256', $search), 86400, fn () => $this->call('get', '/destination/domestic-destination', ['search' => $search, 'limit' => 30, 'offset' => 0]));
    }

    public function origin(): int
    {
        if (config('services.rajaongkir.origin_id')) {
            return (int) config('services.rajaongkir.origin_id');
        }
        foreach ($this->destinations('60165') as $place) {
            if (strtolower($place['subdistrict_name'] ?? '') === 'perak utara' && str_contains(strtolower($place['city_name'] ?? ''), 'surabaya')) {
                return (int) $place['id'];
            }
        }
        abort(503, 'Asal pengiriman Perak Utara belum ditemukan. Hubungi admin.');
    }
}
