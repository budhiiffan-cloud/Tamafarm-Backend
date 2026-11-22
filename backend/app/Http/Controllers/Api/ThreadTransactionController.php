<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

class ThreadTransactionController extends Controller
{
    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'batch_id' => 'required|uuid',
            'id_tran' => 'required|string|max:100',
            'id_brg' => 'required|integer|min:1',
            'jml_brg' => 'required|integer|min:1',
            'tgl_tran' => 'required|date',
            'hrg_brg' => 'required|integer|min:0',
            'total_hrg' => 'required|integer|min:0',
            'mode' => 'required|string|in:coroutine,main_thread',
            'source_app' => 'sometimes|string|max:60',
        ]);

        $data['tgl_tran'] = Carbon::parse($data['tgl_tran'])->format('Y-m-d H:i:s');
        $data['id_user'] = $request->user()->id_user;
        $data['source_app'] = $data['source_app'] ?? 'pertemuan12';
        $data['updated_at'] = now();
        $data['created_at'] = now();

        DB::table('thread_transactions')->upsert(
            [$data],
            ['id_tran'],
            ['id_user', 'batch_id', 'id_brg', 'jml_brg', 'tgl_tran', 'hrg_brg', 'total_hrg', 'mode', 'source_app', 'updated_at']
        );

        return response()->json(['data' => $data], 201);
    }

    public function index(Request $request): JsonResponse
    {
        $limit = min((int) $request->integer('limit', 100), 500);
        $query = DB::table('thread_transactions')->where('id_user', $request->user()->id_user);

        return response()->json([
            'data' => $query->orderByDesc('created_at')->limit($limit)->get(),
            'meta' => ['count' => $query->count()],
        ]);
    }
}
