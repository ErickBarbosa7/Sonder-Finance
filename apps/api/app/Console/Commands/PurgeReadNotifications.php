<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Notifications\DatabaseNotification;

/** Spec 048 · CA-6: borra notificaciones leídas con más de N días; nunca las sin leer. */
class PurgeReadNotifications extends Command
{
    protected $signature = 'notifications:purge';

    protected $description = 'Delete read notifications older than the configured retention.';

    public function handle(): int
    {
        $days = (int) config('sonder.notifications.retention_days');
        $deleted = DatabaseNotification::query()->whereNotNull('read_at')->where('read_at', '<', now()->subDays($days))->delete();
        $this->info("Deleted {$deleted} read notifications older than {$days} days.");

        return self::SUCCESS;
    }
}
