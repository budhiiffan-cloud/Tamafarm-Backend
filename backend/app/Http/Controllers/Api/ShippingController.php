<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\OrderAccess;
use App\Services\RajaOngkir;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class ShippingController extends Controller
{
    public function destinations(Request $request, RajaOngkir $shipping): JsonResponse
    {
        $data = $request->validate(['search' => 'required|string|min:3|max:100']);

        return response()->json(['data' => $shipping->destinations(trim($data['search']))]);
    }

    public function costs(Request $request, RajaOngkir $shipping): JsonResponse
    {
        $data = $request->validate(['destination' => 'required|integer|min:1', 'weight' => 'required|integer|min:1|max:1000000', 'courier' => ['required', Rule::in(RajaOngkir::COURIERS)]]);
        $origin = $shipping->origin();
        $rates = Cache::remember('rajaongkir:cost:'.hash('sha256', json_encode([$origin, $data])), 600, fn () => $shipping->call('post', '/calculate/domestic-cost', array_merge($data, ['origin' => $origin, 'price' => 'lowest'])));
        $quotes = [];
        foreach ($rates as $rate) {
            if (! isset($rate['cost'], $rate['service'], $rate['code']) || ! is_numeric($rate['cost']) || $rate['cost'] < 0) {
                continue;
            }
            $id = Str::random(48);
            $quote = ['id' => $id, 'origin' => config('services.rajaongkir.origin_label'), 'destination' => $data['destination'], 'weight' => $data['weight'], 'courier' => $rate['code'], 'service' => $rate['service'], 'cost' => (int) $rate['cost'], 'etd' => $rate['etd'] ?? ''];
            Cache::put('rajaongkir:quote:'.$id, $quote, 1800);
            $quotes[] = $quote;
        }

        return response()->json(['data' => $quotes]);
    }

    public function tracking(Request $request, string $code, OrderAccess $access, RajaOngkir $shipping): JsonResponse
    {
        $order = $access->authorize($request, $code);
        $shipment = DB::table('pengiriman')->where('id_pesanan', $order->id_pesanan)->first();
        abort_unless($shipment && $shipment->no_resi, 422, 'Resi belum tersedia.');
        $courier = strtolower(preg_replace('/[^a-z]/i', '', $shipment->kurir));
        $courier = match ($courier) {
            'jnt', 'jtexpress' => 'jnt', 'jne', 'jnecargo', 'jnetrucking' => 'jne', 'posindonesia' => 'pos', default => $courier
        };
        abort_unless(in_array($courier, RajaOngkir::COURIERS, true), 422, 'Kurir ini belum mendukung pelacakan di web. Hubungi admin.');
        $profile = json_decode($order->data_pengiriman ?? '{}', true);
        $phone = substr(preg_replace('/\D/', '', $profile['no_hp'] ?? ''), -5);
        $data = Cache::remember('rajaongkir:track:'.hash('sha256', $courier.$shipment->no_resi.$phone), 300, fn () => $shipping->call('post', '/track/waybill', ['awb' => $shipment->no_resi, 'courier' => $courier, 'last_phone_number' => $phone]));

        return response()->json(['data' => ['status' => $data['summary']['status'] ?? '', 'delivered' => $data['delivered'] ?? false, 'manifest' => $data['manifest'] ?? [], 'checked_at' => now()->toIso8601String()]]);
    }
}
