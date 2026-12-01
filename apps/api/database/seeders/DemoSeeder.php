<?php

namespace Database\Seeders;

use App\Domain\Companies\Models\Company;
use App\Domain\Companies\Models\Department;
use App\Models\User;
use Illuminate\Database\Seeder;

/** Datos de demostración. Contraseña de todas las cuentas: password */
class DemoSeeder extends Seeder
{
    public function run(): void
    {
        $bajio = Company::create([
            'name' => 'Constructora del Bajío',
            'legal_name' => 'Constructora del Bajío S.A. de C.V.',
            'rfc' => 'CBA150312AB1',
            'address' => 'Blvd. Adolfo López Mateos 1200, León, Gto.',
            'phone' => '4771234567',
        ]);
        $obra = $this->department($bajio, 'Construcción');
        $admin = $this->department($bajio, 'Administración');
        $this->department($bajio, 'Mantenimiento');

        $this->user($bajio, 'Erick Barbosa', 'owner@sonder.test', ['owner', 'admin'], $admin);
        $this->user($bajio, 'Laura Méndez', 'compras@sonder.test', ['buyer'], $admin);
        $this->user($bajio, 'Roberto Salas', 'aprobador@sonder.test', ['approver'], $obra);
        $this->user($bajio, 'Juan Pérez', 'empleado@sonder.test', ['requester'], $obra);

        $hotel = Company::create(['name' => 'Hotel Sierra Azul', 'rfc' => 'HSA180101XY2']);
        $this->user($hotel, 'Ana Torres', 'hotel@sonder.test', ['owner', 'admin'], $this->department($hotel, 'Gerencia'));
    }

    private function department(Company $company, string $name): Department
    {
        return Department::withoutGlobalScopes()->forceCreate(['company_id' => $company->id, 'name' => $name]);
    }

    /** @param  list<string>  $roles */
    private function user(Company $company, string $name, string $email, array $roles, Department $department): void
    {
        User::factory()->memberOf($company, $roles, $department->id)->create([
            'name' => $name,
            'email' => $email,
            'password' => 'password',
        ]);
    }
}
