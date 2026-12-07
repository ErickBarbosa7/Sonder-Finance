<?php

namespace App\Domain\Suppliers\Actions;

use App\Domain\Auth\Enums\UserType;
use App\Domain\Suppliers\Models\Supplier;
use App\Domain\Suppliers\Notifications\SupplierMemberInvited;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

/** Spec 023: invitar, reenviar, activar y desactivar personas del equipo del proveedor. */
class ManageSupplierMember
{
    /** CA-1. @param  array{name: string, email: string, phone?: string|null, deliver_password?: bool}  $data */
    public function invite(Supplier $supplier, User $by, array $data): User
    {
        $email = mb_strtolower(trim($data['email']));
        if ($supplier->users()->where('users.email', $email)->exists()) {
            throw ValidationException::withMessages(['email' => 'Esta persona ya está en tu equipo.']);
        }
        if (User::where('email', $email)->exists()) {
            throw ValidationException::withMessages(['email' => 'Este correo ya tiene una cuenta en Sonder. Pide a la persona que use otro correo.']);
        }

        $user = DB::transaction(function () use ($supplier, $data, $email) {
            $user = User::create([
                'name' => trim($data['name']), 'email' => $email, 'phone' => $data['phone'] ?? null,
                'type' => UserType::Supplier, 'password' => Str::random(40),
            ]);
            $supplier->users()->attach($user->id, ['is_active' => true]);

            return $user;
        });

        if (empty($data['deliver_password'])) { // spec 051 · CA-11
            $this->sendInvite($supplier, $by, $user);
        }

        return $user;
    }

    /** Mientras la persona no haya creado su contraseña. */
    public function resend(Supplier $supplier, User $by, User $member): void
    {
        abort_if($member->email_verified_at !== null, 409, 'Esta persona ya creó su contraseña.');
        $this->sendInvite($supplier, $by, $member);
    }

    /** CA-3: activar o desactivar; la cuenta siempre conserva al menos una persona activa. */
    public function setActive(Supplier $supplier, User $member, bool $active): void
    {
        if (! $active) {
            $others = $supplier->activeUsers()->where('users.id', '!=', $member->id)->count();
            if ($others === 0) {
                throw ValidationException::withMessages(['is_active' => 'La cuenta debe tener al menos una persona activa.']);
            }
        }
        $supplier->users()->updateExistingPivot($member->id, ['is_active' => $active]);
        if (! $active) {
            $member->tokens()->delete(); // se cierra su sesión de inmediato
        }
    }

    private function sendInvite(Supplier $supplier, User $by, User $user): void
    {
        $user->notify(new SupplierMemberInvited($supplier, $by->name, Password::broker()->createToken($user)));
    }
}
