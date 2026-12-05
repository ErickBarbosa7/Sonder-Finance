<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

/** Spec 042: menu sections the authenticated user has already opened. */
class VisitedSectionController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $data = $request->validate([
            'panel' => ['required', Rule::in(array_keys(config('sections')))],
        ]);

        $paths = DB::table('user_visited_sections')
            ->where('user_id', $request->user()->id)
            ->where('panel', $data['panel'])
            ->orderBy('id')
            ->pluck('path');

        return response()->json(['data' => $paths]);
    }

    public function store(Request $request): Response
    {
        $data = $request->validate([
            'panel' => ['required', Rule::in(array_keys(config('sections')))],
            'path' => ['required', 'string', Rule::in(config('sections.'.$request->input('panel'), []))],
        ]);

        DB::table('user_visited_sections')->insertOrIgnore([
            'user_id' => $request->user()->id,
            'panel' => $data['panel'],
            'path' => $data['path'],
            'created_at' => now(),
        ]);

        return response()->noContent();
    }
}
