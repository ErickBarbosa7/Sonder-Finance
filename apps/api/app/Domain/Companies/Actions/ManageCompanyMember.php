<?php

namespace App\Domain\Companies\Actions;

use App\Domain\Auth\Actions\AssignTemporaryPassword;
use App\Domain\Companies\Models\Company;
use App\Domain\Companies\Notifications\InvitedToCompany;
use App\Models\User;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Validation\ValidationException;

/** Spec 047 · Acceso de usuarios sin depender del correo. */
class ManageCompanyMember
{
    private const RESEND_COOLDOWN_SECONDS = 60; // RN-6

    /**
     * Spec 047 · CA-2, CA-4, CA-5, CA-10 y spec 051 · CA-13: asigna o restablece. Devuelve la contraseña solo si se generó.
     */
    public function assignPassword(User $by, User $member, ?string $password): ?string
    {
        return app(AssignTemporaryPassword::class)->handle($by, $member, $password);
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

}
