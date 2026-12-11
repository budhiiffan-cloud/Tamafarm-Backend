<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ProdukLobster;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;

class AiConsultationController extends Controller
{
    public const AI_PREFIX = '[Asisten AI] ';

    public function ask(Request $request): JsonResponse
    {
        $data = $request->validate([
            'prompt' => 'required|string|max:2000',
            'scan_result' => 'nullable|string|max:300',
            'id_produk' => 'nullable|integer|exists:produk_lobster,id_produk',
            'id_pelanggan' => 'nullable|integer|min:1',
        ]);

        $customerId = $this->resolveAuthorizedCustomerId($request, $data['id_pelanggan'] ?? null);
        $prompt = trim($data['prompt']);
        $lower = strtolower($prompt);

        // Deteksi permintaan pindah ke Admin atau kembali ke AI
        if ($this->wantsHumanAdmin($lower)) {
            $reply = 'Baik, percakapan Anda sekarang dialihkan ke Admin Tamafarm. Silakan tulis pertanyaan Anda dan tunggu balasan dari admin. (Ketik "chat ai" kapan saja untuk kembali ke Asisten AI).';
            $this->persistExchange($customerId, $prompt, $reply, $request->user('sanctum')?->id_user, $data['id_produk'] ?? null);

            return response()->json([
                'success' => true,
                'data' => [
                    'reply' => $reply,
                    'source' => 'system',
                    'model' => 'handoff-admin',
                    'mode' => 'admin',
                    'id_pelanggan' => $customerId,
                ],
            ]);
        }

        if ($this->wantsAiMode($lower)) {
            $reply = 'Asisten Tamafarm AI aktif kembali. Silakan tanyakan stok produk, harga, ukuran, pengiriman, atau paket kemitraan lobster.';
            $this->persistExchange($customerId, $prompt, $reply, $request->user('sanctum')?->id_user, $data['id_produk'] ?? null);

            return response()->json([
                'success' => true,
                'data' => [
                    'reply' => $reply,
                    'source' => 'system',
                    'model' => 'handoff-ai',
                    'mode' => 'ai',
                    'id_pelanggan' => $customerId,
                ],
            ]);
        }

        $allProducts = ProdukLobster::with('kategori')
            ->orderBy('id_produk')
            ->get(['id_produk', 'id_kategori', 'nama_produk', 'satuan', 'ukuran', 'harga', 'stok', 'moq_restoran', 'moq_luar_negeri']);

        $productsText = $allProducts->map(function ($p) {
            $stokNum = (float) $p->stok;
            $stokStr = $stokNum > 0
                ? rtrim(rtrim(number_format($stokNum, 2, '.', ''), '0'), '.')." {$p->satuan} (TERSEDIA)"
                : 'HABIS (stok 0)';
            $moq = $p->satuan === 'kg'
                ? " | MOQ Restoran: ".($p->moq_restoran ?? 1)." kg, Ekspor: ".($p->moq_luar_negeri ?? 1)." kg"
                : '';
            return "- {$p->nama_produk} [{$p->ukuran}]: Rp ".number_format((int) $p->harga, 0, ',', '.')."/{$p->satuan}, Stok: {$stokStr}{$moq}";
        })->implode("\n");

        $outOfScopeReply = "Maaf, saya adalah Asisten Virtual khusus Tamafarm, sehingga saya hanya dapat membantu seputar produk lobster, cek stok terkini, harga & MOQ, pengiriman, budidaya, dan paket kemitraan. Untuk pertanyaan khusus lainnya, silakan ketik \"chat admin\" agar terhubung langsung dengan tim kami.";

        $systemContext = "Kamu adalah Asisten Virtual resmi Tamafarm (budidaya & penjualan lobster hidup serta paket kemitraan di Indonesia).\n"
            ."ATURAN WAJIB:\n"
            ."1. Jawab dalam Bahasa Indonesia yang ramah, profesional, ringkas, dan terstruktur.\n"
            ."2. Jika pengguna menanyakan stok, ketersediaan, harga, ukuran, atau MOQ produk, WAJIB jawab berdasarkan data stok aktual database Tamafarm berikut ini (jangan mengarang angka stok; sebutkan produk yang tersedia maupun yang habis jika relevan):\n{$productsText}\n"
            ."3. Aturan bisnis: pembelian satuan kg memiliki MOQ restoran & luar negeri; pesanan Pre-Order (PO) atau kirim bulan depan bisa DP 50%, pesanan reguler wajib lunas; tersedia pembayaran Midtrans maupun transfer manual.\n"
            ."4. JIKA pertanyaan pengguna berada DI LUAR konteks Tamafarm/lobster/budidaya/pemesanan/kemitraan (misalnya politik, matematika umum, pemrograman, cuaca, gosip, atau topik umum lain), JANGAN menjawab topik tersebut dan balas dengan kalimat ini:\n\"{$outOfScopeReply}\"";

        $userPrompt = $prompt;
        if (! empty($data['scan_result'])) {
            $userPrompt = "[Hasil Scan Kamera TFLite: {$data['scan_result']}]\n\nPertanyaan pelanggan: {$userPrompt}";
        }
        if (! empty($data['id_produk'])) {
            $selected = $allProducts->firstWhere('id_produk', (int) $data['id_produk']);
            if ($selected) {
                $userPrompt .= "\n[Produk yang sedang dilihat: {$selected->nama_produk} - {$selected->ukuran}]";
            }
        }

        $apiKey = trim((string) config('services.gemini.key'));
        $model = (string) config('services.gemini.model', 'gemini-2.5-flash');
        $reply = null;
        $source = 'fallback';

        if ($apiKey !== '') {
            try {
                $url = 'https://generativelanguage.googleapis.com/v1beta/models/'.rawurlencode($model).':generateContent';
                $response = Http::withHeaders([
                    'x-goog-api-key' => $apiKey,
                    'Content-Type' => 'application/json',
                ])
                    ->connectTimeout(5)
                    ->timeout(20)
                    ->post($url, [
                        'system_instruction' => [
                            'parts' => [['text' => $systemContext]],
                        ],
                        'contents' => [[
                            'role' => 'user',
                            'parts' => [['text' => $userPrompt]],
                        ]],
                    ]);

                if ($response->successful()) {
                    $candidate = data_get($response->json(), 'candidates.0.content.parts.0.text');
                    if (is_string($candidate) && trim($candidate) !== '') {
                        $reply = trim($candidate);
                        $source = 'gemini';
                    }
                }
            } catch (ConnectionException) {
                // Fallback lokal di bawah
            }
        }

        if ($reply === null) {
            $reply = $this->localSmartFallback($prompt, $data['scan_result'] ?? null, $allProducts, $outOfScopeReply);
            $model = 'tamafarm-assistant';
        }

        $this->persistExchange($customerId, $prompt, $reply, $request->user('sanctum')?->id_user, $data['id_produk'] ?? null);

        return response()->json([
            'success' => true,
            'data' => [
                'reply' => $reply,
                'source' => $source,
                'model' => $model,
                'mode' => 'ai',
                'id_pelanggan' => $customerId,
            ],
        ]);
    }

    private function resolveAuthorizedCustomerId(Request $request, ?int $requestedId): ?int
    {
        $user = $request->user('sanctum');
        if ($requestedId !== null) {
            $customer = DB::table('pelanggan')->where('id_pelanggan', $requestedId)->first();
            if ($customer === null) {
                return null;
            }
            if ($user !== null && ($user->role === 'admin' || $user->role === 'pemilik' || (int) $customer->id_user === (int) $user->id_user)) {
                return $requestedId;
            }
            $token = (string) $request->header('X-Chat-Token', '');
            if ($token !== '' && $customer->token_konsultasi_hash !== null && hash_equals($customer->token_konsultasi_hash, hash('sha256', $token))) {
                return $requestedId;
            }

            return null;
        }

        if ($user !== null) {
            $customer = DB::table('pelanggan')->where('id_user', $user->id_user)->first();
            if ($customer !== null) {
                return (int) $customer->id_pelanggan;
            }
        }

        return null;
    }

    private function persistExchange(?int $customerId, string $userPrompt, string $aiReply, ?int $userId, ?int $productId): void
    {
        if ($customerId === null) {
            return;
        }
        $product = $productId ? DB::table('produk_lobster')->where('id_produk', $productId)->first() : null;
        $now = now();

        DB::table('konsultasi')->insert([
            'id_pelanggan' => $customerId,
            'id_user' => $userId,
            'pengirim' => 'pelanggan',
            'isi_pesan' => $userPrompt,
            'id_produk' => $product?->id_produk,
            'nama_produk' => $product?->nama_produk,
            'waktu_kirim' => $now,
            'created_at' => $now,
            'updated_at' => $now,
        ]);

        DB::table('konsultasi')->insert([
            'id_pelanggan' => $customerId,
            'id_user' => null,
            'pengirim' => 'admin',
            'isi_pesan' => self::AI_PREFIX.$aiReply,
            'id_produk' => $product?->id_produk,
            'nama_produk' => $product?->nama_produk,
            'waktu_kirim' => $now->copy()->addSecond(),
            'created_at' => $now->copy()->addSecond(),
            'updated_at' => $now->copy()->addSecond(),
        ]);
    }

    private function wantsHumanAdmin(string $lower): bool
    {
        $clean = trim(preg_replace('/\s+/', ' ', $lower));
        return $clean === 'chat admin'
            || str_contains($clean, 'chat admin')
            || str_contains($clean, 'hubungi admin')
            || str_contains($clean, 'bicara dengan admin')
            || str_contains($clean, 'bicara ke admin');
    }

    private function wantsAiMode(string $lower): bool
    {
        $clean = trim(preg_replace('/\s+/', ' ', $lower));
        return $clean === 'chat ai' || str_contains($clean, 'kembali ke ai');
    }

    private function localSmartFallback(string $prompt, ?string $scanResult, $allProducts, string $outOfScopeReply): string
    {
        $lower = strtolower($prompt);
        $prefix = $scanResult ? "Berdasarkan hasil scan ({$scanResult}), " : '';

        // 1. Cek pertanyaan stok / ketersediaan / harga / daftar produk
        $stockKeywords = ['stok', 'stock', 'ready', 'tersedia', 'ada berapa', 'harga', 'produk', 'ukuran', 'moq', 'jual', 'beli', 'lobster', 'paket'];
        $asksCatalog = false;
        foreach ($stockKeywords as $kw) {
            if (str_contains($lower, $kw)) {
                $asksCatalog = true;
                break;
            }
        }

        if ($asksCatalog && (str_contains($lower, 'stok') || str_contains($lower, 'stock') || str_contains($lower, 'ready') || str_contains($lower, 'tersedia') || str_contains($lower, 'ada') || str_contains($lower, 'harga') || str_contains($lower, 'ukuran') || str_contains($lower, 'moq'))) {
            $matched = $allProducts->filter(function ($p) use ($lower) {
                $nameWords = array_filter(explode(' ', strtolower($p->nama_produk)), fn ($w) => strlen($w) >= 4);
                foreach ($nameWords as $w) {
                    if ($w !== 'lobster' && $w !== 'paket' && str_contains($lower, $w)) {
                        return true;
                    }
                }
                return false;
            });

            $targetList = $matched->isNotEmpty() ? $matched : $allProducts;
            $availableLines = [];
            $emptyNames = [];

            foreach ($targetList as $p) {
                $stokNum = (float) $p->stok;
                if ($stokNum > 0) {
                    $qtyText = rtrim(rtrim(number_format($stokNum, 2, '.', ''), '0'), '.');
                    $availableLines[] = "• {$p->nama_produk} ({$p->ukuran}): stok {$qtyText} {$p->satuan} — Rp ".number_format((int) $p->harga, 0, ',', '.')."/{$p->satuan}";
                } else {
                    $emptyNames[] = $p->nama_produk;
                }
            }

            $out = $prefix."berikut informasi stok produk Tamafarm saat ini:\n";
            if (! empty($availableLines)) {
                $out .= implode("\n", $availableLines);
            } else {
                $out .= 'Saat ini stok produk yang Anda tanyakan sedang kosong.';
            }
            if (! empty($emptyNames)) {
                $out .= "\n\nStok habis (0): ".implode(', ', $emptyNames).'.';
            }
            $out .= "\n\nJika ingin memesan jumlah khusus atau negosiasi penawaran, ketik \"chat admin\".";

            return $out;
        }

        // 2. Pengiriman / kesegaran lobster
        if (str_contains($lower, 'kirim') || str_contains($lower, 'ongkir') || str_contains($lower, 'segar') || str_contains($lower, 'hidup') || str_contains($lower, 'lacak')) {
            return $prefix."untuk pengiriman lobster hidup Tamafarm:\n"
                ."1. Dikemas memakai styrofoam berventilasi dengan media lembap & ice gel terpisah (suhu ideal 16–20°C).\n"
                ."2. Ongkos kirim & estimasi waktu dapat langsung dicek di halaman Checkout melalui peta OpenStreetMaps.\n"
                ."3. Jika butuh pengiriman khusus/ekspor, ketik \"chat admin\".";
        }

        // 3. Budidaya / kemitraan / pesanan / bayar
        if (str_contains($lower, 'mitra') || str_contains($lower, 'kemitraan') || str_contains($lower, 'budidaya') || str_contains($lower, 'kolam') || str_contains($lower, 'pakan') || str_contains($lower, 'suhu')) {
            return $prefix."paket kemitraan Tamafarm mencakup bibit lobster air tawar pilihan, pakan awal, dan panduan parameter air (pH 7,0–8,0 dan suhu 24–28°C). Silakan cek detail paket di katalog atau ketik \"chat admin\" untuk pendampingan langsung.";
        }

        if (str_contains($lower, 'pesan') || str_contains($lower, 'order') || str_contains($lower, 'bayar') || str_contains($lower, 'dp') || str_contains($lower, 'lunas') || str_contains($lower, 'midtrans') || str_contains($lower, 'transfer')) {
            return $prefix."alur pemesanan di Tamafarm: masukkan produk ke keranjang -> Checkout & tandai lokasi di peta -> tunggu penawaran Admin -> bayar lewat Midtrans atau unggah bukti transfer manual. Untuk pesanan Pre-Order (PO) tersedia opsi DP 50%.";
        }

        if (str_contains($lower, 'halo') || str_contains($lower, 'hai') || str_contains($lower, 'pagi') || str_contains($lower, 'siang') || str_contains($lower, 'sore') || str_contains($lower, 'malam') || str_contains($lower, 'terima kasih') || str_contains($lower, 'makasih')) {
            return $prefix."Halo! Saya Asisten Virtual Tamafarm. Silakan tanyakan stok produk lobster terbaru, harga, MOQ, pengiriman, atau paket kemitraan. Jika ingin berbicara langsung dengan admin kami, ketik \"chat admin\".";
        }

        // 4. Jika pertanyaan masih menyebut lobster/tamafarm tapi umum
        if ($asksCatalog || str_contains($lower, 'tamafarm') || $scanResult !== null) {
            return $prefix."terima kasih sudah menghubungi Asisten Tamafarm. Anda dapat menanyakan stok produk yang ready, panduan budidaya lobster, atau ketik \"chat admin\" untuk terhubung langsung dengan tim admin kami.";
        }

        // 5. Di luar konteks Tamafarm
        return $outOfScopeReply;
    }
}
