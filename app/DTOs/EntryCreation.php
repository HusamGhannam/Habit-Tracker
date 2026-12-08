<?php

namespace App\DTOs;

use App\Models\HabitEntry;

final readonly class EntryCreation
{
    public function __construct(public HabitEntry $entry, public bool $replayed) {}
}
