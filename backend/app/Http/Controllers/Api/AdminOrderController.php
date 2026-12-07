<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\FirebaseGateway;
use App\Services\OrderAccess;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AdminOrderController extends Controller
{
    public function __construct(private FirebaseGateway $firebase) {}

    public function index(Request $request): JsonResponse
    {
        $data = $request->validate([
            'kategori' => 'nullable|in:aktif,selesai,dibatalkan,semua',
            'q' => 'nullable|string|max:100',
            'dari' => 'nullable|date_format:Y-m-d',
            'sampai' => 'nullable|date_format:Y-m-d'.($request->filled('dari') ? '|after_or_equal:dari' : ''),
        ]);
        $orders = DB::table('pesanan')->select('pesanan.*')->selectRaw("CASE WHEN status_pesanan NOT IN ('ditolak', 'dibatalkan') AND EXISTS (SELECT 1 FROM pengiriman WHERE pengiriman.id_pesanan = pesanan.id_pesanan AND status_pengiriman = 'diterima') AND (SELECT COALESCE(SUM(jumlah), 0) FROM pembayaran WHERE pembayaran.id_pesanan = pesanan.id_pesanan AND status_bayar = 'dibayar') >= pesanan.total THEN 1 ELSE 0 END AS is_completed");
        $query = DB::query()->fromSub($orders, 'orders');
        if (! empty($data['q'])) {
            $term = '%'.trim($data['q']).'%';
            $query->where(function ($query) use ($term): void {
                $query->where('kode_pesanan', 'like', $term)->orWhereExists(function ($query) use ($term): void {
                    $query->selectRaw('1')->from('pelanggan')->whereColumn('pelanggan.id_pelanggan', 'orders.id_pelanggan')->where('pelanggan.nama', 'like', $term);
                });
            });
        }
        if (! empty($data['dari'])) {
            $query->whereDate('tanggal', '>=', $data['dari']);
        }
        if (! empty($data['sampai'])) {
            $query->whereDate('tanggal', '<=', $data['sampai']);
        }
        $counts = (clone $query)->selectRaw("COUNT(*) AS semua, COALESCE(SUM(CASE WHEN status_pesanan IN ('ditolak', 'dibatalkan') THEN 1 ELSE 0 END), 0) AS dibatalkan, COALESCE(SUM(is_completed), 0) AS selesai")->first();
        $counts = ['semua' => (int) $counts->semua, 'dibatalkan' => (int) $counts->dibatalkan, 'selesai' => (int) $counts->selesai];
        $counts['aktif'] = $counts['semua'] - $counts['dibatalkan'] - $counts['selesai'];
        switch ($data['kategori'] ?? 'semua') {
            case 'aktif':
                $query->whereNotIn('status_pesanan', ['ditolak', 'dibatalkan'])->where('is_completed', 0);
                break;
            case 'selesai':
                $query->where('is_completed', 1);
                break;
            case 'dibatalkan':
                $query->whereIn('status_pesanan', ['ditolak', 'dibatalkan']);
                break;
        }
        $page = $query->orderByDesc('id_pesanan')->paginate(20, ['kode_pesanan', 'tanggal', 'total', 'status_pesanan', 'status_penawaran', 'mata_uang', 'is_completed'])->toArray();
        $page['counts'] = $counts;

        return response()->json(['data' => $page]);
    }

    public function report(): JsonResponse
    {
        return response()->json(['data' => DB::table('pesanan')->orderByDesc('id_pesanan')
            ->get(['kode_pesanan', 'tanggal', 'total', 'status_pesanan', 'status_penawaran', 'mata_uang'])]);
    }

    public function customers(Request $request): JsonResponse
    {
        $data = $request->validate([
            'q' => 'nullable|string|max:100',
            'status' => 'nullable|in:semua,diblokir,tunggakan,aktif',
        ]);
        $query = DB::table('pelanggan')->select('id_pelanggan', 'id_user', 'nama', 'no_hp', 'alamat', 'negara', 'tipe_pembeli', 'is_blocked')
            ->selectSub(DB::table('pesanan')->selectRaw('COUNT(*)')->whereColumn('pesanan.id_pelanggan', 'pelanggan.id_pelanggan'), 'jumlah_pesanan')
            ->selectSub(DB::table('pesanan')->selectRaw('MAX(tanggal)')->whereColumn('pesanan.id_pelanggan', 'pelanggan.id_pelanggan'), 'pesanan_terakhir')
            ->selectSub(DB::table('pesanan')->selectRaw("COUNT(CASE WHEN status_pesanan NOT IN ('lunas', 'ditolak', 'dibatalkan', 'menunggu_persetujuan') THEN 1 END)")->whereColumn('pesanan.id_pelanggan', 'pelanggan.id_pelanggan'), 'pesanan_belum_lunas');

        if (! empty($data['q'])) {
            $query->where(function ($query) use ($data): void {
                $query->where('nama', 'like', '%'.$data['q'].'%')->orWhere('no_hp', 'like', '%'.$data['q'].'%');
            });
        }

        if (! empty($data['status'])) {
            if ($data['status'] === 'diblokir') {
                $query->where('is_blocked', true);
            } elseif ($data['status'] === 'tunggakan') {
                $query->whereExists(function ($q) {
                    $q->selectRaw('1')->from('pesanan')
                        ->whereColumn('pesanan.id_pelanggan', 'pelanggan.id_pelanggan')
                        ->whereNotIn('status_pesanan', ['lunas', 'ditolak', 'dibatalkan', 'menunggu_persetujuan']);
                });
            } elseif ($data['status'] === 'aktif') {
                $query->where('is_blocked', false);
            }
        }

        return response()->json(['data' => $query->orderBy('nama')->paginate(20)]);
    }

    public function toggleBlockCustomer(int $customer): JsonResponse
    {
        $c = DB::table('pelanggan')->where('id_pelanggan', $customer)->first();
        abort_if($c === null, 404, 'Pelanggan tidak ditemukan.');
        $newState = ! (bool) $c->is_blocked;
        DB::table('pelanggan')->where('id_pelanggan', $customer)->update(['is_blocked' => $newState, 'updated_at' => now()]);
        return response()->json([
            'message' => $newState ? 'Pelanggan berhasil diblokir.' : 'Blokir pelanggan berhasil dibuka.',
            'is_blocked' => $newState,
        ]);
    }

    public function destroyCustomer(int $customer): JsonResponse
    {
        $c = DB::table('pelanggan')->where('id_pelanggan', $customer)->first();
        abort_if($c === null, 404, 'Pelanggan tidak ditemukan.');
        $activeOrders = DB::table('pesanan')->where('id_pelanggan', $customer)->whereNotIn('status_pesanan', ['lunas', 'ditolak', 'dibatalkan'])->count();
        abort_if($activeOrders > 0, 409, 'Tidak dapat menghapus pelanggan yang masih memiliki pesanan aktif.');
        DB::transaction(function () use ($customer, $c) {
            DB::table('pesanan')->where('id_pelanggan', $customer)->delete();
            DB::table('pelanggan')->where('id_pelanggan', $customer)->delete();
            if ($c->id_user) {
                DB::table('users')->where('id_user', $c->id_user)->delete();
            }
        });
        return response()->json(['message' => 'Data pelanggan berhasil dihapus.']);
    }

    public function customerHistory(int $customer): JsonResponse
    {
        $cust = DB::table('pelanggan')->where('id_pelanggan', $customer)->first();
        abort_unless($cust !== null, 404, 'Pelanggan tidak ditemukan.');

        $orders = DB::table('pesanan')->where('id_pelanggan', $customer)->orderByDesc('id_pesanan')
            ->get(['id_pesanan', 'kode_pesanan', 'tanggal', 'total', 'status_pesanan', 'status_penawaran', 'is_po', 'estimasi_kirim']);

        return response()->json([
            'pelanggan' => $cust,
            'data' => $orders,
        ]);
    }

    public function show(string $code, OrderAccess $access): JsonResponse
    {
        $order = DB::table('pesanan')->where('kode_pesanan', $code)->first();
        abort_if($order === null, 404);

        return response()->json(['data' => $access->detail($order)]);
    }

    public function offer(Request $request, string $code): JsonResponse
    {
        $data = $request->validate([
            'biaya_pengiriman' => 'required|integer|min:0|max:1000000000',
            'catatan_penawaran' => 'nullable|string|max:2000',
            'items' => 'required|array|min:1|max:50',
            'items.*.id_detail' => 'required|integer|distinct',
            'items.*.harga_satuan' => 'required|integer|min:1|max:1000000000',
        ]);
        DB::transaction(function () use ($code, $data): void {
            $order = DB::table('pesanan')->where('kode_pesanan', $code)->lockForUpdate()->first();
            abort_if($order === null, 404);
            abort_unless(in_array($order->status_pesanan, ['menunggu_persetujuan', 'disetujui'], true) && $order->status_penawaran !== 'diterima', 409, 'Pesanan tidak dapat diberi penawaran lagi.');
            $items = DB::table('detail_pesanan')->where('id_pesanan', $order->id_pesanan)->get()->keyBy('id_detail');
            abort_unless($items->count() === count($data['items']), 422, 'Semua produk pesanan harus disertakan.');
            $total = $data['biaya_pengiriman'];
            foreach ($data['items'] as $item) {
                $detail = $items->get($item['id_detail']);
                abort_if($detail === null, 422, 'Produk penawaran tidak termasuk dalam pesanan ini.');
                $subtotal = (int) round((float) $detail->jumlah * $item['harga_satuan']);
                abort_if($subtotal > 9000000000, 422, 'Nilai produk penawaran terlalu besar.');
                $total += $subtotal;
                DB::table('detail_pesanan')->where('id_detail', $detail->id_detail)->update(['harga_satuan' => $item['harga_satuan'], 'subtotal' => $subtotal, 'updated_at' => now()]);
            }
            abort_if($total > 9000000000, 422, 'Nilai penawaran terlalu besar.');
            DB::table('pesanan')->where('id_pesanan', $order->id_pesanan)->update([
                'total' => $total, 'biaya_pengiriman' => $data['biaya_pengiriman'], 'catatan_penawaran' => $data['catatan_penawaran'] ?? null,
                'status_penawaran' => 'menunggu', 'status_pesanan' => 'disetujui', 'penawaran_dikirim_at' => now(), 'updated_at' => now(),
                'versi_penawaran' => $order->versi_penawaran + 1,
            ]);
            $this->firebase->enqueue($code);
        });

        return response()->json(['message' => 'Penawaran dikirim ke pembeli.']);
    }

    public function reject(Request $request, string $code): JsonResponse
    {
        $data = $request->validate(['alasan' => 'required|string|max:2000']);
        DB::transaction(function () use ($code, $data): void {
            $order = DB::table('pesanan')->where('kode_pesanan', $code)->lockForUpdate()->first();
            abort_if($order === null, 404);
            abort_unless(in_array($order->status_pesanan, ['menunggu_persetujuan', 'disetujui'], true), 409, 'Pesanan ini tidak dapat ditolak.');
            DB::table('pesanan')->where('id_pesanan', $order->id_pesanan)->update(['status_pesanan' => 'ditolak', 'status_penawaran' => 'ditolak', 'catatan_penawaran' => $data['alasan'], 'updated_at' => now()]);
            $this->firebase->enqueue($code);
        });

        return response()->json(['message' => 'Pesanan ditolak.']);
    }

    public function shipment(Request $request, string $code): JsonResponse
    {
        $data = $request->validate(['kurir' => 'nullable|string|max:100', 'no_resi' => 'nullable|string|max:100']);
        DB::transaction(function () use ($code, $data): void {
            $order = DB::table('pesanan')->where('kode_pesanan', $code)->lockForUpdate()->first();
            abort_if($order === null, 404);
            $hasPaid = DB::table('pembayaran')->where('id_pesanan', $order->id_pesanan)->where('status_bayar', 'dibayar')->exists();
            abort_unless($order->status_penawaran === 'diterima' && $hasPaid, 409, 'Pembayaran harus dilakukan sebelum pengiriman.');
            $shipment = DB::table('pengiriman')->where('id_pesanan', $order->id_pesanan)->first();
            abort_if($shipment?->status_pengiriman === 'diterima', 409, 'Pesanan sudah diterima.');
            $payload = [
                'kurir' => trim((string) ($data['kurir'] ?? '')) ?: '-',
                'no_resi' => trim((string) ($data['no_resi'] ?? '')) ?: '-',
                'status_pengiriman' => 'dikirim',
                'tanggal_kirim' => now()->toDateString(),
                'updated_at' => now(),
            ];
            DB::table('pengiriman')->updateOrInsert(['id_pesanan' => $order->id_pesanan], $payload);
            DB::table('pesanan')->where('id_pesanan', $order->id_pesanan)->update(['status_pesanan' => 'dikirim', 'updated_at' => now()]);
            $this->firebase->enqueue($code);
        });

        return response()->json(['message' => 'Status pesanan diubah menjadi dikirim.']);
    }
}
