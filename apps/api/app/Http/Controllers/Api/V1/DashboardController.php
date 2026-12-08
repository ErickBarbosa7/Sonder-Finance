<?php

namespace App\Http\Controllers\Api\V1;

use App\Domain\Dashboard\Actions\BuildBusinessDashboard;
use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Inicio de Business (spec 077 · RN-4): el cálculo vive en la acción. */
class DashboardController extends Controller
{
    public function __invoke(Request $request, BuildBusinessDashboard $dashboard): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        return response()->json(['data' => $dashboard->handle($user, $request)]);
    }
}
