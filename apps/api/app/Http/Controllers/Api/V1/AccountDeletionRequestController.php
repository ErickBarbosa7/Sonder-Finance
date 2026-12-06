<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Account\StoreAccountDeletionRequest;
use App\Models\AccountDeletionRequest;
use App\Notifications\AccountDeletionRequested;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Notification;

class AccountDeletionRequestController extends Controller
{
    /** Spec 040 · CA-8: registra la baja y avisa a soporte. */
    public function store(StoreAccountDeletionRequest $request): JsonResponse
    {
        $deletionRequest = AccountDeletionRequest::create([
            ...$request->validated(),
            'ip' => $request->ip(),
        ]);

        $support = config('app.support_email');
        if (is_string($support) && $support !== '') {
            Notification::route('mail', $support)->notify(new AccountDeletionRequested($deletionRequest));
        }

        return response()->json([
            'message' => 'Recibimos tu solicitud. Te contactaremos para confirmar la eliminación de tu cuenta.',
        ], 201);
    }
}
