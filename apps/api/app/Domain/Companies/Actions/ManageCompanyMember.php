<?php

namespace App\Domain\Companies\Actions;

use App\Domain\Companies\Models\Company;
use App\Domain\Companies\Notifications\InvitedToCompany;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

/** Spec 047 · Acceso de usuarios sin depender del correo. */
class ManageCompanyMember
{
    private const TEMP_PASSWORD_LENGTH = 12;

    private const RESEND_COOLDOWN_SECONDS = 60; // RN-6

    /**
     * CA-2, CA-4, CA-5, CA-10. Devuelve la contraseña solo si se generó aquí (se muestra una vez).
     */
    public function assignPassword(User $by, User $member, ?string $password): ?string
    {
        $this->requirePending($member);
        $generated = $password === null;
        $plain = $password ?? $this->generate();

        DB::transaction(function () use ($by, $member, $plain) {
            $member->forceFill([
                'password' => $plain,
                'email_verified_at' => now(), // RN-5
                'must_change_password' => true,
                'password_assigned_by' => $by->id,
                'password_assigned_at' => now(),
            ])->save();
            $member->tokens()->delete();
            Password::broker()->deleteToken($member); // CA-5: el enlace anterior deja de servir
        });

        return $generated ? $plain : null;
    }

    /** CA-7 */
    public function resend(Company $company, User $member): void
    {
        $this->requirePending($member);
        $sent = RateLimiter::attempt("company-member-resend:{$member->id}", 1, function () use ($company, $member) {
            $member->notify(new InvitedToCompany($company, Password::broker()->createToken($member)));
        }, self::RESEND_COOLDOWN_SECONDS);
        abort_unless($sent, 429, 'Espera un momento antes de reenviar la invitación.');
    }

    /** CA-8, RN-6 */
    public function changeEmail(User $member, string $email): void
    {
        $this->requirePending($member);
        if (User::where('email', $email)->whereKeyNot($member->id)->exists()) {
            throw ValidationException::withMessages(['email' => 'Este correo ya tiene una cuenta en Sonder.']);
        }
        $member->forceFill(['email' => $email])->save();
        Password::broker()->deleteToken($member);
    }

    private function requirePending(User $member): void
    {
        abort_if($member->email_verified_at !== null, 409, 'Esta persona ya tiene acceso.');
    }

    /** Letras y números, para cumplir la política de contraseñas (031). */
    private function generate(): string
    {
        do {
            $plain = Str::password(self::TEMP_PASSWORD_LENGTH, symbols: false);
        } while (! preg_match('/\d/', $plain) || ! preg_match('/[A-Za-z]/', $plain));

        return $plain;
    }
}
