<?php

namespace App\Support\Status;

use App\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\MorphMany;

/**
 * Transiciones de estado validadas y registradas en status_histories.
 *
 * @mixin Model
 */
trait HasStatus
{
    /** @return MorphMany<StatusHistory, $this> */
    public function statusHistory(): MorphMany
    {
        return $this->morphMany(StatusHistory::class, 'subject')->orderBy('created_at')->orderBy('id');
    }

    public function transitionTo(StatusEnum $to, ?User $by, ?string $comment = null): void
    {
        /** @var StatusEnum $from */
        $from = $this->getAttribute('status');
        if (! $from->canTransitionTo($to)) {
            throw InvalidTransition::between($from, $to);
        }

        $this->setAttribute('status', $to);
        $this->save();
        $this->recordStatus($from, $to, $by, $comment);
    }

    public function recordStatus(?StatusEnum $from, StatusEnum $to, ?User $by, ?string $comment = null): void
    {
        $this->statusHistory()->create([
            'from_status' => $from?->value,
            'to_status' => $to->value,
            'user_id' => $by?->id,
            'comment' => $comment,
        ]);
    }
}
