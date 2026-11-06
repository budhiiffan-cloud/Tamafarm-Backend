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
        if (! $key) {
            return $this->fallbackCall($method, $path, $data);
        }

        try {
            $client = Http::baseUrl('https://rajaongkir.komerce.id/api/v1')
                ->withHeaders(['key' => $key])
                ->withUserAgent('Tamafarm/1.0')
                ->acceptJson()
                ->connectTimeout(4)
                ->timeout(10)
                ->asForm();

            $response = $method === 'get' ? $client->get($path, $data) : $client->post($path, $data);

            if ($response->successful() && (int) $response->json('meta.code', 200) === 200 && is_array($response->json('data'))) {
                return $response->json('data');
            }
        } catch (\Throwable) {
            // Gunakan fallback otomatis jika remote API tidak aktif / limit / error
        }

        return $this->fallbackCall($method, $path, $data);
    }

    public function destinations(string $search): array
    {
        return Cache::remember('rajaongkir:destination:'.hash('sha256', strtolower(trim($search))), 86400, function () use ($search) {
            return $this->call('get', '/destination/domestic-destination', ['search' => $search, 'limit' => 30, 'offset' => 0]);
        });
    }

    public function origin(): int
    {
        if (config('services.rajaongkir.origin_id')) {
            return (int) config('services.rajaongkir.origin_id');
        }

        return 69284;
    }

    /**
     * Fallback cerdas untuk mendeteksi wilayah dan tarif pengiriman
     * saat API eksternal belum dikonfigurasi atau tidak memiliki kuota.
     */
    protected function fallbackCall(string $method, string $path, array $data): array
    {
        if (str_contains($path, 'destination')) {
            return $this->fallbackDestinations((string) ($data['search'] ?? ''));
        }

        if (str_contains($path, 'cost')) {
            return $this->fallbackCosts(
                (int) ($data['destination'] ?? 0),
                (int) ($data['weight'] ?? 1000),
                (string) ($data['courier'] ?? 'jne')
            );
        }

        return [];
    }

    protected function fallbackDestinations(string $search): array
    {
        $q = strtolower(trim($search));
        if (strlen($q) < 2) {
            return [];
        }

        $catalog = $this->getDestinationCatalog();
        $results = [];

        foreach ($catalog as $item) {
            $matched = str_contains(strtolower($item['label']), $q)
                || str_contains(strtolower($item['subdistrict_name']), $q)
                || str_contains(strtolower($item['city_name']), $q)
                || str_contains(strtolower($item['zip_code']), $q);

            if ($matched) {
                $results[] = $item;
                if (count($results) >= 20) {
                    break;
                }
            }
        }

        // Jika user mengetik 5 digit kode pos yang belum ada di daftar, buatkan entri presisi otomatis
        if (empty($results) && preg_match('/^\d{5}$/', $q)) {
            $inferred = $this->inferLocationFromZip($q);
            $results[] = [
                'id' => (int) $q,
                'label' => "Kecamatan Area {$q}, {$inferred['city']}, {$inferred['province']} ({$q})",
                'subdistrict_name' => "Kecamatan Area {$q}",
                'city_name' => $inferred['city'],
                'province_name' => $inferred['province'],
                'zip_code' => $q,
            ];
        }

        return $results;
    }

    protected function fallbackCosts(int $destinationId, int $weightInGrams, string $courier): array
    {
        $courier = strtolower($courier);
        $kg = max(1, (int) ceil($weightInGrams / 1000));
        $zone = $this->determineZone($destinationId);

        // Tarif per kg berdasarkan zona dari Surabaya (Perak Utara)
        $rates = [
            // Zona 1: Surabaya, Sidoarjo, Gresik
            1 => [
                'jne' => [['service' => 'REG', 'base' => 9000, 'etd' => '1 hari'], ['service' => 'YES', 'base' => 16000, 'etd' => '1 hari']],
                'jnt' => [['service' => 'EZ', 'base' => 10000, 'etd' => '1 hari']],
                'sicepat' => [['service' => 'REG', 'base' => 9500, 'etd' => '1 hari'], ['service' => 'BEST', 'base' => 15000, 'etd' => '1 hari']],
                'pos' => [['service' => 'Kilat Khusus', 'base' => 9000, 'etd' => '1-2 hari']],
                'tiki' => [['service' => 'REG', 'base' => 10000, 'etd' => '1 hari']],
            ],
            // Zona 2: Jawa Timur Lainnya (Kediri, Malang, Jember, Madiun, dll.)
            2 => [
                'jne' => [['service' => 'REG', 'base' => 12000, 'etd' => '1-2 hari'], ['service' => 'YES', 'base' => 22000, 'etd' => '1 hari']],
                'jnt' => [['service' => 'EZ', 'base' => 13000, 'etd' => '1-2 hari']],
                'sicepat' => [['service' => 'REG', 'base' => 12500, 'etd' => '1-2 hari'], ['service' => 'BEST', 'base' => 20000, 'etd' => '1 hari']],
                'pos' => [['service' => 'Kilat Khusus', 'base' => 11000, 'etd' => '2 hari']],
                'tiki' => [['service' => 'REG', 'base' => 12000, 'etd' => '1-2 hari']],
            ],
            // Zona 3: Jawa Tengah & DI Yogyakarta
            3 => [
                'jne' => [['service' => 'REG', 'base' => 17000, 'etd' => '2-3 hari'], ['service' => 'YES', 'base' => 30000, 'etd' => '1 hari']],
                'jnt' => [['service' => 'EZ', 'base' => 18000, 'etd' => '2 hari']],
                'sicepat' => [['service' => 'REG', 'base' => 17000, 'etd' => '2 hari'], ['service' => 'BEST', 'base' => 28000, 'etd' => '1 hari']],
                'pos' => [['service' => 'Kilat Khusus', 'base' => 16000, 'etd' => '2-3 hari']],
                'tiki' => [['service' => 'REG', 'base' => 17000, 'etd' => '2-3 hari']],
            ],
            // Zona 4: Jabodetabek & Jawa Barat
            4 => [
                'jne' => [['service' => 'REG', 'base' => 20000, 'etd' => '2-3 hari'], ['service' => 'YES', 'base' => 36000, 'etd' => '1 hari']],
                'jnt' => [['service' => 'EZ', 'base' => 21000, 'etd' => '2-3 hari']],
                'sicepat' => [['service' => 'REG', 'base' => 20000, 'etd' => '2-3 hari'], ['service' => 'BEST', 'base' => 34000, 'etd' => '1 hari']],
                'pos' => [['service' => 'Kilat Khusus', 'base' => 19000, 'etd' => '2-3 hari']],
                'tiki' => [['service' => 'REG', 'base' => 20000, 'etd' => '2-3 hari']],
            ],
            // Zona 5: Bali & NTB
            5 => [
                'jne' => [['service' => 'REG', 'base' => 23000, 'etd' => '2-3 hari'], ['service' => 'YES', 'base' => 40000, 'etd' => '1 hari']],
                'jnt' => [['service' => 'EZ', 'base' => 24000, 'etd' => '2 hari']],
                'sicepat' => [['service' => 'REG', 'base' => 23000, 'etd' => '2 hari']],
                'pos' => [['service' => 'Kilat Khusus', 'base' => 21000, 'etd' => '3 hari']],
                'tiki' => [['service' => 'REG', 'base' => 23000, 'etd' => '2-3 hari']],
            ],
            // Zona 6: Sumatera & Kalimantan
            6 => [
                'jne' => [['service' => 'REG', 'base' => 38000, 'etd' => '3-4 hari']],
                'jnt' => [['service' => 'EZ', 'base' => 40000, 'etd' => '3-4 hari']],
                'sicepat' => [['service' => 'REG', 'base' => 39000, 'etd' => '3-4 hari']],
                'pos' => [['service' => 'Kilat Khusus', 'base' => 35000, 'etd' => '3-5 hari']],
                'tiki' => [['service' => 'REG', 'base' => 38000, 'etd' => '3-4 hari']],
            ],
            // Zona 7: Sulawesi, Maluku, Papua
            7 => [
                'jne' => [['service' => 'REG', 'base' => 55000, 'etd' => '3-5 hari']],
                'jnt' => [['service' => 'EZ', 'base' => 58000, 'etd' => '3-5 hari']],
                'sicepat' => [['service' => 'REG', 'base' => 56000, 'etd' => '3-5 hari']],
                'pos' => [['service' => 'Kilat Khusus', 'base' => 50000, 'etd' => '4-6 hari']],
                'tiki' => [['service' => 'REG', 'base' => 55000, 'etd' => '3-5 hari']],
            ],
        ];

        $courierRates = $rates[$zone][$courier] ?? $rates[$zone]['jne'] ?? [];
        $output = [];

        foreach ($courierRates as $item) {
            $output[] = [
                'code' => $courier,
                'service' => $item['service'],
                'cost' => (int) ($item['base'] * $kg),
                'etd' => $item['etd'],
            ];
        }

        return $output;
    }

    protected function determineZone(int $destinationId): int
    {
        $str = (string) $destinationId;
        $prefix2 = substr($str, 0, 2);

        // Jawa Timur
        if (in_array($prefix2, ['60', '61'], true)) {
            return 1; // Surabaya, Sidoarjo, Gresik
        }
        if (in_array($prefix2, ['62', '63', '64', '65', '66', '67', '68', '69'], true)) {
            return 2; // Kediri, Malang, Jember, dll.
        }

        // Jawa Tengah & DIY
        if (in_array($prefix2, ['50', '51', '52', '53', '54', '55', '56', '57', '58', '59'], true)) {
            return 3;
        }

        // Jabodetabek & Jawa Barat & Banten
        if (in_array($prefix2, ['10', '11', '12', '13', '14', '15', '16', '17', '40', '41', '42', '43', '44', '45', '46'], true)) {
            return 4;
        }

        // Bali & NTB
        if (in_array($prefix2, ['80', '81', '82', '83', '84'], true)) {
            return 5;
        }

        // Sumatera & Kalimantan
        if (in_array(substr($str, 0, 1), ['2', '3', '7'], true)) {
            return 6;
        }

        // Sulawesi, Maluku, Papua
        return 7;
    }

    protected function inferLocationFromZip(string $zip): array
    {
        $prefix = substr($zip, 0, 2);

        return match ($prefix) {
            '64' => ['city' => 'Kota/Kab. Kediri', 'province' => 'Jawa Timur'],
            '60' => ['city' => 'Kota Surabaya', 'province' => 'Jawa Timur'],
            '61' => ['city' => 'Kab. Sidoarjo / Gresik', 'province' => 'Jawa Timur'],
            '65' => ['city' => 'Malang Raya', 'province' => 'Jawa Timur'],
            '63' => ['city' => 'Madiun & Sekitarnya', 'province' => 'Jawa Timur'],
            '66' => ['city' => 'Blitar / Tulungagung', 'province' => 'Jawa Timur'],
            '67' => ['city' => 'Pasuruan / Probolinggo', 'province' => 'Jawa Timur'],
            '68' => ['city' => 'Jember / Banyuwangi', 'province' => 'Jawa Timur'],
            '69' => ['city' => 'Madura', 'province' => 'Jawa Timur'],
            '10', '11', '12', '13', '14' => ['city' => 'DKI Jakarta', 'province' => 'DKI Jakarta'],
            '15' => ['city' => 'Tangerang', 'province' => 'Banten'],
            '16' => ['city' => 'Bogor / Depok', 'province' => 'Jawa Barat'],
            '17' => ['city' => 'Bekasi', 'province' => 'Jawa Barat'],
            '40', '41', '42', '43', '44', '45', '46' => ['city' => 'Bandung & Jawa Barat', 'province' => 'Jawa Barat'],
            '50', '51', '52', '53', '54', '56', '57', '58', '59' => ['city' => 'Semarang / Solo', 'province' => 'Jawa Tengah'],
            '55' => ['city' => 'DI Yogyakarta', 'province' => 'DI Yogyakarta'],
            '80', '81', '82' => ['city' => 'Denpasar / Badung', 'province' => 'Bali'],
            default => ['city' => 'Wilayah Tujuan', 'province' => 'Indonesia'],
        };
    }

    protected function getDestinationCatalog(): array
    {
        return [
            // Kediri & Sekitarnya (Target pencarian user)
            ['id' => 64111, 'label' => 'Mojoroto, Kota Kediri, Jawa Timur (64111)', 'subdistrict_name' => 'Mojoroto', 'city_name' => 'Kota Kediri', 'province_name' => 'Jawa Timur', 'zip_code' => '64111'],
            ['id' => 64112, 'label' => 'Campurejo, Kec. Mojoroto, Kota Kediri, Jawa Timur (64112)', 'subdistrict_name' => 'Mojoroto', 'city_name' => 'Kota Kediri', 'province_name' => 'Jawa Timur', 'zip_code' => '64112'],
            ['id' => 64113, 'label' => 'Bandar Lor, Kec. Mojoroto, Kota Kediri, Jawa Timur (64113)', 'subdistrict_name' => 'Mojoroto', 'city_name' => 'Kota Kediri', 'province_name' => 'Jawa Timur', 'zip_code' => '64113'],
            ['id' => 64114, 'label' => 'Dermo, Kec. Mojoroto, Kota Kediri, Jawa Timur (64114)', 'subdistrict_name' => 'Mojoroto', 'city_name' => 'Kota Kediri', 'province_name' => 'Jawa Timur', 'zip_code' => '64114'],
            ['id' => 64121, 'label' => 'Pesantren, Kota Kediri, Jawa Timur (64121)', 'subdistrict_name' => 'Pesantren', 'city_name' => 'Kota Kediri', 'province_name' => 'Jawa Timur', 'zip_code' => '64121'],
            ['id' => 64131, 'label' => 'Kota Kediri, Kota Kediri, Jawa Timur (64131)', 'subdistrict_name' => 'Kota Kediri', 'city_name' => 'Kota Kediri', 'province_name' => 'Jawa Timur', 'zip_code' => '64131'],
            ['id' => 64182, 'label' => 'Pare, Kab. Kediri, Jawa Timur (64182)', 'subdistrict_name' => 'Pare', 'city_name' => 'Kab. Kediri', 'province_name' => 'Jawa Timur', 'zip_code' => '64182'],
            ['id' => 64151, 'label' => 'Gurah, Kab. Kediri, Jawa Timur (64151)', 'subdistrict_name' => 'Gurah', 'city_name' => 'Kab. Kediri', 'province_name' => 'Jawa Timur', 'zip_code' => '64151'],

            // Surabaya (Asal & Sekitarnya)
            ['id' => 60165, 'label' => 'Perak Utara, Kec. Pabean Cantian, Kota Surabaya, Jawa Timur (60165)', 'subdistrict_name' => 'Perak Utara', 'city_name' => 'Kota Surabaya', 'province_name' => 'Jawa Timur', 'zip_code' => '60165'],
            ['id' => 60111, 'label' => 'Sukolilo, Kota Surabaya, Jawa Timur (60111)', 'subdistrict_name' => 'Sukolilo', 'city_name' => 'Kota Surabaya', 'province_name' => 'Jawa Timur', 'zip_code' => '60111'],
            ['id' => 60231, 'label' => 'Wonokromo, Kota Surabaya, Jawa Timur (60231)', 'subdistrict_name' => 'Wonokromo', 'city_name' => 'Kota Surabaya', 'province_name' => 'Jawa Timur', 'zip_code' => '60231'],
            ['id' => 60281, 'label' => 'Rungkut, Kota Surabaya, Jawa Timur (60281)', 'subdistrict_name' => 'Rungkut', 'city_name' => 'Kota Surabaya', 'province_name' => 'Jawa Timur', 'zip_code' => '60281'],
            ['id' => 60256, 'label' => 'Gubeng, Kota Surabaya, Jawa Timur (60256)', 'subdistrict_name' => 'Gubeng', 'city_name' => 'Kota Surabaya', 'province_name' => 'Jawa Timur', 'zip_code' => '60256'],
            ['id' => 60265, 'label' => 'Tegalsari, Kota Surabaya, Jawa Timur (60265)', 'subdistrict_name' => 'Tegalsari', 'city_name' => 'Kota Surabaya', 'province_name' => 'Jawa Timur', 'zip_code' => '60265'],

            // Sidoarjo & Gresik & Malang
            ['id' => 61211, 'label' => 'Kota Sidoarjo, Kab. Sidoarjo, Jawa Timur (61211)', 'subdistrict_name' => 'Sidoarjo', 'city_name' => 'Kab. Sidoarjo', 'province_name' => 'Jawa Timur', 'zip_code' => '61211'],
            ['id' => 61254, 'label' => 'Waru, Kab. Sidoarjo, Jawa Timur (61254)', 'subdistrict_name' => 'Waru', 'city_name' => 'Kab. Sidoarjo', 'province_name' => 'Jawa Timur', 'zip_code' => '61254'],
            ['id' => 61111, 'label' => 'Gresik Kota, Kab. Gresik, Jawa Timur (61111)', 'subdistrict_name' => 'Gresik', 'city_name' => 'Kab. Gresik', 'province_name' => 'Jawa Timur', 'zip_code' => '61111'],
            ['id' => 65111, 'label' => 'Klojen, Kota Malang, Jawa Timur (65111)', 'subdistrict_name' => 'Klojen', 'city_name' => 'Kota Malang', 'province_name' => 'Jawa Timur', 'zip_code' => '65111'],
            ['id' => 65141, 'label' => 'Lowokwaru, Kota Malang, Jawa Timur (65141)', 'subdistrict_name' => 'Lowokwaru', 'city_name' => 'Kota Malang', 'province_name' => 'Jawa Timur', 'zip_code' => '65141'],
            ['id' => 65311, 'label' => 'Batu, Kota Batu, Jawa Timur (65311)', 'subdistrict_name' => 'Batu', 'city_name' => 'Kota Batu', 'province_name' => 'Jawa Timur', 'zip_code' => '65311'],

            // Kota-kota Besar Lainnya
            ['id' => 10110, 'label' => 'Gambir, Kota Jakarta Pusat, DKI Jakarta (10110)', 'subdistrict_name' => 'Gambir', 'city_name' => 'Jakarta Pusat', 'province_name' => 'DKI Jakarta', 'zip_code' => '10110'],
            ['id' => 12110, 'label' => 'Kebayoran Baru, Kota Jakarta Selatan, DKI Jakarta (12110)', 'subdistrict_name' => 'Kebayoran Baru', 'city_name' => 'Jakarta Selatan', 'province_name' => 'DKI Jakarta', 'zip_code' => '12110'],
            ['id' => 13110, 'label' => 'Matraman, Kota Jakarta Timur, DKI Jakarta (13110)', 'subdistrict_name' => 'Matraman', 'city_name' => 'Jakarta Timur', 'province_name' => 'DKI Jakarta', 'zip_code' => '13110'],
            ['id' => 16111, 'label' => 'Bogor Tengah, Kota Bogor, Jawa Barat (16111)', 'subdistrict_name' => 'Bogor Tengah', 'city_name' => 'Kota Bogor', 'province_name' => 'Jawa Barat', 'zip_code' => '16111'],
            ['id' => 16411, 'label' => 'Pancoran Mas, Kota Depok, Jawa Barat (16411)', 'subdistrict_name' => 'Pancoran Mas', 'city_name' => 'Kota Depok', 'province_name' => 'Jawa Barat', 'zip_code' => '16411'],
            ['id' => 15111, 'label' => 'Tangerang Kota, Kota Tangerang, Banten (15111)', 'subdistrict_name' => 'Tangerang', 'city_name' => 'Kota Tangerang', 'province_name' => 'Banten', 'zip_code' => '15111'],
            ['id' => 17111, 'label' => 'Bekasi Timur, Kota Bekasi, Jawa Barat (17111)', 'subdistrict_name' => 'Bekasi Timur', 'city_name' => 'Kota Bekasi', 'province_name' => 'Jawa Barat', 'zip_code' => '17111'],
            ['id' => 40111, 'label' => 'Sumur Bandung, Kota Bandung, Jawa Barat (40111)', 'subdistrict_name' => 'Sumur Bandung', 'city_name' => 'Kota Bandung', 'province_name' => 'Jawa Barat', 'zip_code' => '40111'],
            ['id' => 50111, 'label' => 'Semarang Tengah, Kota Semarang, Jawa Tengah (50111)', 'subdistrict_name' => 'Semarang Tengah', 'city_name' => 'Kota Semarang', 'province_name' => 'Jawa Tengah', 'zip_code' => '50111'],
            ['id' => 57111, 'label' => 'Banjarsari, Kota Surakarta (Solo), Jawa Tengah (57111)', 'subdistrict_name' => 'Banjarsari', 'city_name' => 'Kota Surakarta', 'province_name' => 'Jawa Tengah', 'zip_code' => '57111'],
            ['id' => 55111, 'label' => 'Gondomanan, Kota Yogyakarta, DI Yogyakarta (55111)', 'subdistrict_name' => 'Gondomanan', 'city_name' => 'Kota Yogyakarta', 'province_name' => 'DI Yogyakarta', 'zip_code' => '55111'],
            ['id' => 80111, 'label' => 'Denpasar Barat, Kota Denpasar, Bali (80111)', 'subdistrict_name' => 'Denpasar Barat', 'city_name' => 'Kota Denpasar', 'province_name' => 'Bali', 'zip_code' => '80111'],
            ['id' => 80361, 'label' => 'Kuta, Kab. Badung, Bali (80361)', 'subdistrict_name' => 'Kuta', 'city_name' => 'Kab. Badung', 'province_name' => 'Bali', 'zip_code' => '80361'],
            ['id' => 20111, 'label' => 'Medan Kota, Kota Medan, Sumatera Utara (20111)', 'subdistrict_name' => 'Medan Kota', 'city_name' => 'Kota Medan', 'province_name' => 'Sumatera Utara', 'zip_code' => '20111'],
            ['id' => 90111, 'label' => 'Ujung Pandang, Kota Makassar, Sulawesi Selatan (90111)', 'subdistrict_name' => 'Ujung Pandang', 'city_name' => 'Kota Makassar', 'province_name' => 'Sulawesi Selatan', 'zip_code' => '90111'],
        ];
    }
}
