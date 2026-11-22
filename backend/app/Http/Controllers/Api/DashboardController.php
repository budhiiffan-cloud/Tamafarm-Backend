<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class DashboardController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $periode = $request->query('periode', '1bulan'); // 1bulan, 30hari, bulan_ini, tahun_ini, semua

        $now = Carbon::now();
        $startDate = null;
        $endDate = null;

        // Tentukan batas tanggal berdasarkan filter periode
        switch ($periode) {
            case 'hari_ini':
                $startDate = Carbon::today()->startOfDay();
                $endDate = Carbon::today()->endOfDay();
                break;
            case '1bulan':
            case '30hari':
                $periode = '1bulan';
                $startDate = Carbon::now()->subDays(29)->startOfDay();
                $endDate = Carbon::now()->endOfDay();
                break;
            case 'bulan_ini':
                $startDate = Carbon::now()->startOfMonth();
                $endDate = Carbon::now()->endOfMonth();
                break;
            case 'tahun_ini':
                $startDate = Carbon::now()->startOfYear();
                $endDate = Carbon::now()->endOfYear();
                break;
            case 'semua':
                $startDate = null;
                $endDate = null;
                break;
            default:
                $periode = '1bulan';
                $startDate = Carbon::now()->subDays(29)->startOfDay();
                $endDate = Carbon::now()->endOfDay();
                break;
        }

        // 1. Pesanan Baru (total pesanan yang masih aktif / baru masuk)
        $pesananBaru = DB::table('pesanan')
            ->whereIn('status_pesanan', ['menunggu_persetujuan', 'disetujui', 'menunggu_dp', 'dp_dibayar', 'diproses'])
            ->count();

        // 2. Menunggu Persetujuan
        $menungguPersetujuan = DB::table('pesanan')
            ->where('status_pesanan', 'menunggu_persetujuan')
            ->count();

        // 3. Penawaran Aktif (status penawaran menunggu dari pembeli)
        $penawaranAktif = DB::table('pesanan')
            ->where('status_penawaran', 'menunggu')
            ->count();

        // 4. Penjualan Bulan Ini (total transaksi yang sah/berlangsung bulan ini)
        $penjualanBulanIni = (float) DB::table('pesanan')
            ->whereYear('tanggal', $now->year)
            ->whereMonth('tanggal', $now->month)
            ->whereNotIn('status_pesanan', ['dibatalkan', 'ditolak'])
            ->sum('total');

        $formatJt = function (float $amount): string {
            if ($amount <= 0) {
                return 'Rp 0';
            }
            if ($amount >= 1000000000) {
                return 'Rp '.number_format($amount / 1000000000, 1, ',', '.').' M';
            }
            if ($amount >= 1000000) {
                return 'Rp '.number_format($amount / 1000000, 1, ',', '.').' jt';
            }

            return 'Rp '.number_format($amount, 0, ',', '.');
        };

        // 5. Data Grafik Penjualan Sesuai Periode
        $penjualanChart = [];
        $maxDaily = 0;

        if ($periode === 'hari_ini') {
            // Bagi hari ini menjadi 6 interval 4 jam
            for ($h = 0; $h < 24; $h += 4) {
                $slotStart = Carbon::today()->addHours($h);
                $slotEnd = Carbon::today()->addHours($h + 4)->subSecond();
                $labelShort = sprintf('%02d:00', $h);
                $labelLong = sprintf('%02d:00 - %02d:00', $h, $h + 4);

                $slotTotal = (float) DB::table('pesanan')
                    ->whereBetween('tanggal', [$slotStart->toDateTimeString(), $slotEnd->toDateTimeString()])
                    ->whereNotIn('status_pesanan', ['dibatalkan', 'ditolak'])
                    ->sum('total');

                if ($slotTotal > $maxDaily) {
                    $maxDaily = $slotTotal;
                }

                $penjualanChart[] = [
                    'hari' => $labelShort,
                    'label' => $labelLong,
                    'date' => $slotStart->toDateString(),
                    'total' => $slotTotal,
                    'tinggi_persen' => 0,
                ];
            }
        } elseif ($periode === 'tahun_ini') {
            // 12 Bulan dalam tahun ini
            $bulanIndo = [1 => 'Jan', 2 => 'Feb', 3 => 'Mar', 4 => 'Apr', 5 => 'Mei', 6 => 'Jun', 7 => 'Jul', 8 => 'Agu', 9 => 'Sep', 10 => 'Okt', 11 => 'Nov', 12 => 'Des'];
            $bulanIndoLong = [1 => 'Januari', 2 => 'Februari', 3 => 'Maret', 4 => 'April', 5 => 'Mei', 6 => 'Juni', 7 => 'Juli', 8 => 'Agustus', 9 => 'September', 10 => 'Oktober', 11 => 'November', 12 => 'Desember'];

            for ($m = 1; $m <= 12; $m++) {
                $monthTotal = (float) DB::table('pesanan')
                    ->whereYear('tanggal', $now->year)
                    ->whereMonth('tanggal', $m)
                    ->whereNotIn('status_pesanan', ['dibatalkan', 'ditolak'])
                    ->sum('total');

                if ($monthTotal > $maxDaily) {
                    $maxDaily = $monthTotal;
                }

                $penjualanChart[] = [
                    'hari' => $bulanIndo[$m],
                    'label' => $bulanIndoLong[$m] . ' ' . $now->year,
                    'date' => sprintf('%04d-%02d', $now->year, $m),
                    'total' => $monthTotal,
                    'tinggi_persen' => 0,
                ];
            }
        } elseif ($periode === 'semua') {
            // Tampilkan tren 6 bulan terakhir sampai sekarang
            $bulanIndo = [1 => 'Jan', 2 => 'Feb', 3 => 'Mar', 4 => 'Apr', 5 => 'Mei', 6 => 'Jun', 7 => 'Jul', 8 => 'Agu', 9 => 'Sep', 10 => 'Okt', 11 => 'Nov', 12 => 'Des'];
            $bulanIndoLong = [1 => 'Januari', 2 => 'Februari', 3 => 'Maret', 4 => 'April', 5 => 'Mei', 6 => 'Juni', 7 => 'Juli', 8 => 'Agustus', 9 => 'September', 10 => 'Oktober', 11 => 'November', 12 => 'Desember'];

            for ($i = 5; $i >= 0; $i--) {
                $mDate = Carbon::now()->subMonths($i);
                $mTotal = (float) DB::table('pesanan')
                    ->whereYear('tanggal', $mDate->year)
                    ->whereMonth('tanggal', $mDate->month)
                    ->whereNotIn('status_pesanan', ['dibatalkan', 'ditolak'])
                    ->sum('total');

                if ($mTotal > $maxDaily) {
                    $maxDaily = $mTotal;
                }

                $penjualanChart[] = [
                    'hari' => $bulanIndo[$mDate->month] . "'" . $mDate->format('y'),
                    'label' => $bulanIndoLong[$mDate->month] . ' ' . $mDate->year,
                    'date' => $mDate->format('Y-m'),
                    'total' => $mTotal,
                    'tinggi_persen' => 0,
                ];
            }
        } elseif ($periode === '1bulan' || $periode === '30hari') {
            // Rentang 1 Bulan Terakhir dibagi 4 Minggu agar tampilan rapi, proporsional, dan tidak menumpuk
            $bulanIndoShort = [1 => 'Jan', 2 => 'Feb', 3 => 'Mar', 4 => 'Apr', 5 => 'Mei', 6 => 'Jun', 7 => 'Jul', 8 => 'Agu', 9 => 'Sep', 10 => 'Okt', 11 => 'Nov', 12 => 'Des'];

            $weeks = [
                [
                    'label_minggu' => 'Minggu 1',
                    'start' => Carbon::now()->subDays(29)->startOfDay(),
                    'end' => Carbon::now()->subDays(22)->endOfDay(),
                ],
                [
                    'label_minggu' => 'Minggu 2',
                    'start' => Carbon::now()->subDays(21)->startOfDay(),
                    'end' => Carbon::now()->subDays(15)->endOfDay(),
                ],
                [
                    'label_minggu' => 'Minggu 3',
                    'start' => Carbon::now()->subDays(14)->startOfDay(),
                    'end' => Carbon::now()->subDays(8)->endOfDay(),
                ],
                [
                    'label_minggu' => 'Minggu 4',
                    'start' => Carbon::now()->subDays(7)->startOfDay(),
                    'end' => Carbon::now()->endOfDay(),
                ],
            ];

            foreach ($weeks as $w) {
                $totalWeek = (float) DB::table('pesanan')
                    ->whereBetween('tanggal', [$w['start']->toDateTimeString(), $w['end']->toDateTimeString()])
                    ->whereNotIn('status_pesanan', ['dibatalkan', 'ditolak'])
                    ->sum('total');

                if ($totalWeek > $maxDaily) {
                    $maxDaily = $totalWeek;
                }

                $rangeLabel = $w['start']->format('d') . ' ' . $bulanIndoShort[$w['start']->month] . ' - ' . $w['end']->format('d') . ' ' . $bulanIndoShort[$w['end']->month];

                $penjualanChart[] = [
                    'hari' => $w['label_minggu'],
                    'sub_label' => $rangeLabel,
                    'label' => $w['label_minggu'] . ' (' . $rangeLabel . ')',
                    'date' => $w['start']->toDateString() . ' s/d ' . $w['end']->toDateString(),
                    'total' => $totalWeek,
                    'tinggi_persen' => 0,
                ];
            }
        } else {
            // Harian untuk bulan_ini
            $numDays = match ($periode) {
                'bulan_ini' => Carbon::now()->day,
                default => 30,
            };

            for ($i = $numDays - 1; $i >= 0; $i--) {
                $date = Carbon::now()->subDays($i);
                $dateStr = $date->toDateString();

                $dayTotal = (float) DB::table('pesanan')
                    ->whereDate('tanggal', $dateStr)
                    ->whereNotIn('status_pesanan', ['dibatalkan', 'ditolak'])
                    ->sum('total');

                if ($dayTotal > $maxDaily) {
                    $maxDaily = $dayTotal;
                }

                $dayOfWeek = $date->dayOfWeek; // 0 = Min, 1 = Sen, ...
                $dayShort = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'][$dayOfWeek];
                $dayLong = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'][$dayOfWeek];

                $penjualanChart[] = [
                    'hari' => $numDays > 14 ? $date->format('d/m') : $dayShort,
                    'sub_label' => $date->format('d/m'),
                    'label' => $dayLong.' ('.$date->format('d/m').')',
                    'date' => $dateStr,
                    'total' => $dayTotal,
                    'tinggi_persen' => 0,
                ];
            }
        }

        // Hitung proporsi persentase tinggi bar grafik
        foreach ($penjualanChart as &$bar) {
            if ($maxDaily > 0 && $bar['total'] > 0) {
                $bar['tinggi_persen'] = max(10, (int) round(($bar['total'] / $maxDaily) * 100));
            } else {
                $bar['tinggi_persen'] = 0;
            }
        }
        unset($bar);

        // 6. Produk Paling Laris Sesuai Periode
        $topProductsQuery = DB::table('detail_pesanan')
            ->join('pesanan', 'pesanan.id_pesanan', '=', 'detail_pesanan.id_pesanan')
            ->whereNotIn('pesanan.status_pesanan', ['ditolak', 'dibatalkan'])
            ->select(
                'detail_pesanan.nama_produk',
                'detail_pesanan.satuan',
                DB::raw('SUM(detail_pesanan.jumlah) as total_terjual'),
                DB::raw('SUM(detail_pesanan.subtotal) as total_pendapatan')
            )
            ->groupBy('detail_pesanan.nama_produk', 'detail_pesanan.satuan');

        if ($startDate !== null) {
            $topProductsQuery->where('pesanan.tanggal', '>=', $startDate->toDateTimeString());
        }
        if ($endDate !== null) {
            $topProductsQuery->where('pesanan.tanggal', '<=', $endDate->toDateTimeString());
        }

        $produkTerlarisRaw = $topProductsQuery
            ->orderByDesc('total_terjual')
            ->limit(10)
            ->get();

        $totalPendapatanProduk = (float) $produkTerlarisRaw->sum('total_pendapatan');

        $produkTerlaris = $produkTerlarisRaw->map(function ($item) use ($totalPendapatanProduk) {
            $pendapatan = (float) $item->total_pendapatan;
            return [
                'nama_produk' => $item->nama_produk,
                'satuan' => $item->satuan,
                'total_terjual' => (float) $item->total_terjual,
                'total_pendapatan' => $pendapatan,
                'persentase' => $totalPendapatanProduk > 0 ? round(($pendapatan / $totalPendapatanProduk) * 100, 1) : 0,
            ];
        });

        // 7. Pesanan Terbaru
        $rawPesanan = DB::table('pesanan')
            ->orderByDesc('id_pesanan')
            ->limit(5)
            ->get();

        $pesananTerbaru = [];
        foreach ($rawPesanan as $p) {
            $statusText = 'Menunggu';
            $statusColor = 'text-[#f59e0b]';

            if ($p->status_pesanan === 'menunggu_persetujuan') {
                $statusText = 'Menunggu';
                $statusColor = 'text-[#f59e0b]';
            } elseif ($p->status_pesanan === 'disetujui' && $p->status_penawaran === 'menunggu') {
                $statusText = 'Penawaran';
                $statusColor = 'text-[#10b981]';
            } elseif ($p->status_pesanan === 'disetujui') {
                $statusText = 'Disetujui';
                $statusColor = 'text-[#d97706]';
            } elseif (in_array($p->status_pesanan, ['dp_dibayar', 'lunas'], true)) {
                $statusText = 'Dibayar';
                $statusColor = 'text-[#16a34a]';
            } elseif ($p->status_pesanan === 'dikirim') {
                $statusText = 'Dikirim';
                $statusColor = 'text-[#0d9488]';
            } elseif ($p->status_pesanan === 'menunggu_pelunasan') {
                $statusText = 'Menunggu Pelunasan';
                $statusColor = 'text-[#d97706]';
            } elseif ($p->status_pesanan === 'diterima') {
                $statusText = 'Selesai';
                $statusColor = 'text-[#10b981]';
            } elseif (in_array($p->status_pesanan, ['ditolak', 'dibatalkan'], true)) {
                $statusText = 'Dibatalkan';
                $statusColor = 'text-[#ef4444]';
            }

            $pesananTerbaru[] = [
                'kode_pesanan' => $p->kode_pesanan,
                'status_pesanan' => $p->status_pesanan,
                'status_penawaran' => $p->status_penawaran,
                'status_text' => $statusText,
                'status_color' => $statusColor,
                'total' => (float) $p->total,
                'tanggal' => $p->tanggal,
            ];
        }

        $totalOmsetPeriode = array_sum(array_column($penjualanChart, 'total'));

        return response()->json([
            'status' => 'success',
            'data' => [
                'ringkasan' => [
                    'pesanan_baru' => $pesananBaru,
                    'menunggu_persetujuan' => $menungguPersetujuan,
                    'penawaran_aktif' => $penawaranAktif,
                    'penjualan_bulan_ini' => $formatJt($penjualanBulanIni),
                    'penjualan_bulan_ini_raw' => $penjualanBulanIni,
                    'omset_periode' => $totalOmsetPeriode,
                    'omset_periode_format' => $formatJt($totalOmsetPeriode),
                ],
                'penjualan_chart' => $penjualanChart,
                'penjualan_7_hari' => $penjualanChart,
                'produk_terlaris' => $produkTerlaris,
                'pesanan_terbaru' => $pesananTerbaru,
                'periode' => $periode,
            ],
        ]);
    }
}
