<?php

namespace App\Domain\Auth\Actions;

use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Str;

/** Specs 047 y 051: da acceso sin correo con una contraseña temporal que la persona debe cambiar al entrar. */
class AssignTemporaryPassword
{
    private const TEMP_PASSWORD_LENGTH = 12;

    /**
     * Activa o restablece la cuenta. Devuelve la contraseña solo si se generó aquí (se muestra una vez).
     */
    public function handle(User $by, User $member, ?string $password): ?string
    {
        abort_if($by->is($member), 403, 'No puedes asignarte una contraseña a ti mismo.');
        $generated = $password === null;
        $plain = $password ?? $this->generate();

        DB::transaction(function () use ($by, $member, $plain) {
            $member->forceFill([
                'password' => $plain,
                'email_verified_at' => $member->email_verified_at ?? now(), // quien asigna responde por la identidad
                'must_change_password' => true,
                'password_assigned_by' => $by->id,
                'password_assigned_at' => now(),
            ])->save();
            $member->tokens()->delete();
            Password::broker()->deleteToken($member); // el enlace anterior deja de servir
        });

        return $generated ? $plain : null;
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
