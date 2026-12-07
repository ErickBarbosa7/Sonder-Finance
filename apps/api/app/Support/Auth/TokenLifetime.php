<?php

namespace App\Support\Auth;

use Illuminate\Support\Carbon;
use Laravel\Sanctum\PersonalAccessToken;

/** Spec 051 · CA-5, CA-7: un token vence por inactividad o al llegar a su duración máxima. */
final class TokenLifetime
{
    public static function isExpired(PersonalAccessToken $token, ?Carbon $now = null): bool
    {
        $now ??= now();
        $idle = (int) config('sonder.session.idle_minutes');
        $maxDays = (int) config('sonder.session.max_days');

        if ($maxDays > 0 && $token->created_at->copy()->addDays($maxDays)->lte($now)) {
            return true;
        }

        $lastActivity = $token->last_used_at ?? $token->created_at;

        return $idle > 0 && $lastActivity->copy()->addMinutes($idle)->lte($now);
    }
}
