<?php

namespace App\DTOs;

use Brick\Math\BigDecimal;

final readonly class HabitPerformance
{
    public function __construct(public HabitDefinition $definition, public HabitSummary $summary, public BigDecimal $lifetimeAmount) {}
}
