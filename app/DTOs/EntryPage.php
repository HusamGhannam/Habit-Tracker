<?php

namespace App\DTOs;

use App\Models\HabitEntry;
use Illuminate\Support\Collection;

final readonly class EntryPage
{
    /** @param Collection<int, HabitEntry> $entries */
    public function __construct(public Collection $entries, public ?string $nextCursor, public int $limit) {}
}
