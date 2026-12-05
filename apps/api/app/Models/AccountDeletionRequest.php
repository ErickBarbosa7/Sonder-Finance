<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;

/**
 * Spec 040 · CA-8: solicitud de eliminación de cuenta enviada desde la landing.
 *
 * @property int $id
 * @property string $name
 * @property string $email
 * @property string|null $company
 * @property string|null $reason
 * @property string $status
 * @property string|null $ip
 */
#[Fillable(['name', 'email', 'company', 'reason', 'status', 'ip'])]
class AccountDeletionRequest extends Model {}
