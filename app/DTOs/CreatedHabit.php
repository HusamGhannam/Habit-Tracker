<?php

namespace App\DTOs;

final readonly class CreatedHabit
{
    public function __construct(public HabitDefinition $definition, public bool $replayed) {}
}
