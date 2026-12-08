<?php

namespace App\Models;

use Database\Factories\HabitEntryFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class HabitEntry extends Model
{
    /** @use HasFactory<HabitEntryFactory> */
    use HasFactory;

    protected $dateFormat = 'Y-m-d H:i:s.uP';

    protected function casts(): array
    {
        return [
            'amount' => 'decimal:3',
            'performed_at' => 'immutable_datetime',
            'version' => 'integer',
        ];
    }

    public function habit(): BelongsTo
    {
        return $this->belongsTo(Habit::class);
    }
}
