<?php

namespace App\Services;

use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use stdClass;

class OrderAccess
{
    public function simulation(int $orderId): bool
    {
        $firstPayment = DB::table('pembayaran')->where('id_pesanan', $orderId)->orderBy('id_pembayaran')->first(['metode']);

        return $firstPayment !== null ? $firstPayment->metode === 'simulasi' : (bool) config('services.payment_simulation');
    }

    public function canPayDp(stdClass $order): bool
    {
        $orderDate = Carbon::parse($order->tanggal);
        $isNextMonth = false;
        if (! empty($order->estimasi_kirim)) {
            $shipDate = Carbon::parse($order->estimasi_kirim);
            $isNextMonth = ($shipDate->year > $orderDate->year) || ($shipDate->year === $orderDate->year && $shipDate->month > $orderDate->month);
        }

        return (bool) (! empty($order->is_po) || $isNextMonth);
    }

    public function checkPendingPayments(stdClass $order): void
    {
        if (config('services.midtrans.server_key')) {
            $pending = DB::table('pembayaran')
                ->where('id_pesanan', $order->id_pesanan)
                ->where('status_bayar', 'menunggu')
                ->whereNotNull('id_transaksi')
                ->get();
            foreach ($pending as $p) {
                try {
                    $res = \Illuminate\Support\Facades\Http::withBasicAuth((string) config('services.midtrans.server_key'), '')
                        ->withOptions(['force_ip_resolve' => 'v4'])->acceptJson()->connectTimeout(3)->timeout(5)
                        ->get('https://api.sandbox.midtrans.com/v2/'.rawurlencode($p->id_transaksi).'/status');
                    if ($res->successful() && is_array($res->json())) {
                        $status = $res->json();
                        $state = $status['transaction_status'] ?? '';
                        $paid = in_array($state, ['settlement', 'capture'], true)
                            && (string) ($status['status_code'] ?? '') === '200'
                            && ($status['fraud_status'] ?? ($state === 'capture' ? '' : 'accept')) === 'accept';
                        if ($paid) {
                            DB::table('pembayaran')->where('id_pembayaran', $p->id_pembayaran)->update([
                                'status_bayar' => 'dibayar',
                                'metode' => $status['payment_type'] ?? 'midtrans',
                                'waktu_bayar' => now(),
                                'updated_at' => now(),
                            ]);
                            $paidTotal = DB::table('pembayaran')->where('id_pesanan', $order->id_pesanan)->where('status_bayar', 'dibayar')->sum('jumlah');
                            $nextStatus = (float) $paidTotal >= (float) $order->total ? 'lunas' : 'dp_dibayar';
                            DB::table('pesanan')->where('id_pesanan', $order->id_pesanan)->update(['status_pesanan' => $nextStatus, 'updated_at' => now()]);
                            $order->status_pesanan = $nextStatus;
                        }
                    }
                } catch (\Throwable $e) {
                    // ignore network timeout on quick check
                }
            }
        }
    }

    public function checkAutoConfirm(stdClass $order): stdClass
    {
        $this->checkPendingPayments($order);
        // Auto-confirm jika pesanan berstatus dikirim dan sudah lewat 3 hari
        if ($order->status_pesanan === 'dikirim') {
            $shipment = DB::table('pengiriman')->where('id_pesanan', $order->id_pesanan)->first();
            if ($shipment !== null && $shipment->status_pengiriman === 'dikirim') {
                $shipDate = Carbon::parse($shipment->tanggal_kirim ?? $shipment->updated_at ?? now());
                if ($shipDate->diffInDays(now()) >= 3) {
                    $paid = (float) DB::table('pembayaran')->where('id_pesanan', $order->id_pesanan)->where('status_bayar', 'dibayar')->sum('jumlah');
                    $newStatus = $paid >= (float) $order->total ? 'lunas' : 'menunggu_pelunasan';

                    DB::table('pengiriman')->where('id_pesanan', $order->id_pesanan)->update([
                        'status_pengiriman' => 'diterima',
                        'tanggal_terima' => now()->toDateString(),
                        'updated_at' => now(),
                    ]);
                    DB::table('pesanan')->where('id_pesanan', $order->id_pesanan)->update([
                        'status_pesanan' => $newStatus,
                        'updated_at' => now(),
                    ]);
                    $order->status_pesanan = $newStatus;
                }
            }
        }

        return $order;
    }

    public function authorize(Request $request, string $code, bool $lock = false): stdClass
    {
        $query = DB::table('pesanan')->where('kode_pesanan', $code);
        $order = ($lock ? $query->lockForUpdate() : $query)->first();
        abort_if($order === null, 404, 'Pesanan tidak ditemukan.');
        $order = $this->checkAutoConfirm($order);

        $user = $request->user('sanctum');

        if ($user !== null) {
            $customer = DB::table('pelanggan')->where('id_pelanggan', $order->id_pelanggan)->first();
            if ($user->role === 'admin' || $user->role === 'pemilik' || ($customer !== null && (int) $customer->id_user === (int) $user->id_user)) {
                return $order;
            }
        }

        $token = (string) $request->header('X-Order-Token', '');
        abort_unless($token !== '' && $order->token_akses_hash !== null && hash_equals($order->token_akses_hash, hash('sha256', $token)), 404, 'Pesanan tidak ditemukan atau akses tidak valid.');

        return $order;
    }

    public function detail(stdClass $order): array
    {
        $data = (array) $order;
        unset($data['token_akses_hash']);
        $data['data_pengiriman'] = $order->data_pengiriman ? json_decode($order->data_pengiriman, true) : null;
        $data['items'] = DB::table('detail_pesanan')->where('id_pesanan', $order->id_pesanan)->orderBy('id_detail')->get();
        $data['pembayaran'] = DB::table('pembayaran')->where('id_pesanan', $order->id_pesanan)
            ->orderByDesc('id_pembayaran')->get(['id_pembayaran', 'jenis', 'metode', 'jumlah', 'mata_uang', 'status_bayar', 'waktu_bayar', 'catatan_verifikasi', 'diverifikasi_at'])
            ->map(function ($payment) {
                $payment->ada_bukti = in_array($payment->metode, ['transfer_manual', 'simulasi'], true);
                $payment->simulasi = $payment->metode === 'simulasi';

                return $payment;
            });
        $data['pengiriman'] = DB::table('pengiriman')->where('id_pesanan', $order->id_pesanan)->first();
        $data['total_dibayar'] = DB::table('pembayaran')->where('id_pesanan', $order->id_pesanan)->where('status_bayar', 'dibayar')->sum('jumlah');
        $data['pembayaran_aktif'] = (bool) config('services.midtrans.server_key');
        $data['dp_persen'] = max(1, min(99, (int) config('services.midtrans.dp_percent', 50)));
        $data['nominal_dp'] = (int) ceil((float) $order->total * $data['dp_persen'] / 100);

        // Syarat DP: Pre-Order (PO) ATAU pengiriman bulan berikutnya
        $data['boleh_dp'] = $this->canPayDp($order);

        $data['transfer'] = config('services.transfer');
        $data['simulasi_pembayaran'] = $this->simulation((int) $order->id_pesanan);
        $data['pembayaran_aktif'] = $data['pembayaran_aktif'] && ! $data['simulasi_pembayaran'];
        $data['transfer_aktif'] = app(PaymentProofStorage::class)->configured()
            && ($data['simulasi_pembayaran'] || collect($data['transfer'])->every(fn ($value): bool => is_string($value) && trim($value) !== ''));

        return $data;
    }
}
