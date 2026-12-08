<?php

namespace App\DTOs;

use App\Models\HabitEntry;

final class EntryRevision
{
    public static function tag(HabitEntry $entry): string
    {
        return "entry-{$entry->id}-v{$entry->version}";
    }

    public static function matches(HabitEntry $entry, string $ifMatch): bool
    {
        return hash_equals('"'.self::tag($entry).'"', trim($ifMatch));
    }
}
