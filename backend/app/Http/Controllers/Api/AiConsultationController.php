<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ProdukLobster;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;

class AiConsultationController extends Controller
{
    public function ask(Request $request): JsonResponse
    {
        $data = $request->validate([
            'prompt' => 'required|string|max:2000',
            'scan_result' => 'nullable|string|max:300',
            'id_produk' => 'nullable|integer|exists:produk_lobster,id_produk',
        ]);

        $products = ProdukLobster::with('kategori')
            ->orderBy('id_produk')
            ->limit(15)
            ->get(['id_produk', 'id_kategori', 'nama_produk', 'satuan', 'ukuran', 'harga', 'stok', 'moq_restoran', 'moq_luar_negeri'])
            ->map(fn ($p) => "- {$p->nama_produk} ({$p->ukuran}, Rp ".number_format((int) $p->harga, 0, ',', '.')."/{$p->satuan}, stok: {$p->stok})")
            ->implode("\n");

        $systemContext = "Kamu adalah Asisten AI resmi Tamafarm (usaha budidaya & distribusi lobster segar dan paket kemitraan di Indonesia).\n"
            ."Jawab dalam Bahasa Indonesia yang ramah, ringkas, terstruktur, dan praktis.\n"
            ."Produk Tamafarm saat ini:\n{$products}\n"
            ."Aturan bisnis: pembelian satuan kg memiliki MOQ restoran & ekspor, pembelian PO atau kirim bulan depan bisa DP 50%, pengiriman reguler bayar lunas.";

        $userPrompt = $data['prompt'];
        if (! empty($data['scan_result'])) {
            $userPrompt = "[Hasil Deteksi Kamera TFLite: {$data['scan_result']}]\n\nPertanyaan pelanggan: {$userPrompt}";
        }
        if (! empty($data['id_produk'])) {
            $selected = ProdukLobster::find($data['id_produk']);
            if ($selected) {
                $userPrompt .= "\n[Produk yang sedang dilihat: {$selected->nama_produk} - {$selected->ukuran}]";
            }
        }

        $apiKey = trim((string) config('services.gemini.key'));
        $model = (string) config('services.gemini.model', 'gemini-2.5-flash');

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
                    $reply = data_get($response->json(), 'candidates.0.content.parts.0.text');
                    if (is_string($reply) && trim($reply) !== '') {
                        return response()->json([
                            'success' => true,
                            'data' => [
                                'reply' => trim($reply),
                                'source' => 'gemini',
                                'model' => $model,
                            ],
                        ]);
                    }
                }
            } catch (ConnectionException) {
                // Fall back to structured local Tamafarm guidance below
            }
        }

        return response()->json([
            'success' => true,
            'data' => [
                'reply' => $this->localFallback($data['prompt'], $data['scan_result'] ?? null),
                'source' => 'fallback',
                'model' => 'tamafarm-assistant',
            ],
        ]);
    }

    private function localFallback(string $prompt, ?string $scanResult): string
    {
        $lower = strtolower($prompt);
        $prefix = $scanResult ? "Berdasarkan hasil scan ({$scanResult}), " : '';

        if (str_contains($lower, 'kirim') || str_contains($lower, 'segar') || str_contains($lower, 'hidup')) {
            return $prefix."untuk menjaga lobster hidup tetap segar selama pengiriman:\n"
                ."1. Gunakan kemasan styrofoam berventilasi dengan media serbuk kayu lembap dan ice gel terpisah.\n"
                ."2. Jaga suhu ideal di kisaran 16–20°C dan hindari paparan matahari langsung.\n"
                ."3. Gunakan kurir langsung / pengiriman cepat agar waktu tempuh tetap singkat.";
        }

        if (str_contains($lower, 'mitra') || str_contains($lower, 'kemitraan') || str_contains($lower, 'budidaya')) {
            return $prefix."paket kemitraan Tamafarm sudah mencakup bibit lobster pilihan, panduan parameter air (pH 7,0–8,0 dan suhu 24–28°C), serta pendampingan langsung melalui menu Chat Admin.";
        }

        return $prefix."terima kasih sudah menghubungi Asisten Tamafarm. Untuk menjaga kualitas lobster tetap prima, pastikan suhu air stabil, aerasi cukup, dan cek detail MOQ maupun estimasi ongkos kirim pada halaman Checkout atau hubungi Admin melalui tab Chat Admin.";
    }
}
