<?php

namespace App\Domain\Suppliers\Actions;

use App\Domain\Auth\Enums\UserType;
use App\Domain\Suppliers\Models\Supplier;
use App\Models\User;
use Illuminate\Support\Facades\DB;

class RegisterSupplier
{
    /**
     * @param  array{user: array{name: string, email: string, password: string}, supplier: array<string, mixed>}  $data
     */
    public function handle(array $data): User
    {
        return DB::transaction(function () use ($data) {
            $user = User::create([...$data['user'], 'type' => UserType::Supplier]);
            $supplier = Supplier::create([
                ...$data['supplier'],
                'rfc' => strtoupper((string) $data['supplier']['rfc']),
            ]);
            $supplier->users()->attach($user->id);

            return $user;
        });
    }
}
