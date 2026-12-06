<?php

namespace App\Console\Commands;

use App\Support\Tenancy\CurrentCompany;
use Database\Seeders\ShowcaseData;
use Database\Seeders\ShowcaseSeeder;
use Illuminate\Console\Command;
use Illuminate\Support\Str;
use Throwable;

/** Spec 050: carga datos de demostración deterministas para una instalación desplegada. */
class SeedShowcase extends Command
{
    protected $signature = 'sonder:demo-seed
        {--fresh : Borra y recrea los datos de demostración}
        {--force : Permite ejecutar en producción sin DEMO_SEED_ENABLED}
        {--hide-password : No imprime la contraseña (solo con DEMO_SEED_PASSWORD definida; para el arranque del servidor)}';

    private const PASSWORD_LENGTH = 16;

    protected $description = 'Seed deterministic demo data for the deployed showcase.';

    public function handle(): int
    {
        if (app()->environment('production') && ! config('sonder.demo_seed_enabled')) {
            if (! $this->option('force')) {
                $this->error('En producción define DEMO_SEED_ENABLED=true o ejecuta con --force.');

                return self::FAILURE;
            }
            if (! $this->confirm('Estás en producción. Esto crea cuentas demo con una contraseña conocida. ¿Continuar?')) {
                $this->warn('Cancelado. No se creó nada.');

                return self::FAILURE;
            }
        }

        if ($this->option('hide-password') && ! config('sonder.demo_seed_password')) {
            $this->error('--hide-password exige DEMO_SEED_PASSWORD: sin ella la contraseña generada se perdería.');

            return self::FAILURE;
        }

        $fresh = (bool) $this->option('fresh');

        if (! $fresh && ShowcaseSeeder::demoExists()) {
            $this->error('Los datos de demostración ya existen. Usa --fresh para recrearlos.');

            return self::FAILURE;
        }

        config(['mail.default' => 'array', 'queue.default' => 'sync']);

        $password = (string) (config('sonder.demo_seed_password') ?: $this->generatePassword());
        $seeder = new ShowcaseSeeder($password, $fresh);
        $seeder->setContainer($this->laravel);
        $seeder->setCommand($this);

        try {
            $seeder->run();
        } catch (Throwable $e) {
            app(CurrentCompany::class)->clear();
            $this->error($e->getMessage());

            return self::FAILURE;
        }

        app(CurrentCompany::class)->clear();

        $this->newLine();
        $this->info('Datos de demostración listos.');
        $this->table(
            ['Perfil', 'Correo', 'Contexto', 'Rol'],
            array_map(
                fn (array $row) => [$row['profile'], $row['email'], $row['context'], $row['role']],
                ShowcaseData::ACCOUNTS,
            ),
        );
        if ($this->option('hide-password')) {
            $this->line('Contraseña de las cuentas demo: la definida en DEMO_SEED_PASSWORD.');
        } else {
            $this->line('Contraseña para todas las cuentas (se muestra solo ahora): '.$password);
        }

        return self::SUCCESS;
    }

    /** Letras y números, sin símbolos que estorben al copiarla. */
    private function generatePassword(): string
    {
        do {
            $password = Str::password(self::PASSWORD_LENGTH, symbols: false);
        } while (! preg_match('/\d/', $password) || ! preg_match('/[A-Za-z]/', $password));

        return $password;
    }
}
