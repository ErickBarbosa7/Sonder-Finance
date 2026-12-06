<?php

namespace App\Console\Commands;

use App\Support\Tenancy\CurrentCompany;
use Database\Seeders\ShowcaseData;
use Database\Seeders\ShowcaseSeeder;
use Illuminate\Console\Command;
use Throwable;

/** Spec 050: carga datos de demostración deterministas para una instalación desplegada. */
class SeedShowcase extends Command
{
    protected $signature = 'sonder:demo-seed
        {--fresh : Borra y recrea los datos de demostración}
        {--force : Permite ejecutar en producción sin DEMO_SEED_ENABLED}';

    protected $description = 'Seed deterministic demo data for the deployed showcase.';

    public function handle(): int
    {
        if (app()->environment('production') && ! config('sonder.demo_seed_enabled') && ! $this->option('force')) {
            $this->error('En producción define DEMO_SEED_ENABLED=true o ejecuta con --force.');

            return self::FAILURE;
        }

        $fresh = (bool) $this->option('fresh');

        if (! $fresh && ShowcaseSeeder::demoExists()) {
            $this->error('Los datos de demostración ya existen. Usa --fresh para recrearlos.');

            return self::FAILURE;
        }

        config(['mail.default' => 'array', 'queue.default' => 'sync']);

        $seeder = new ShowcaseSeeder($fresh);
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
        $this->line('Contraseña para todas las cuentas: '.ShowcaseData::PASSWORD);

        return self::SUCCESS;
    }
}
