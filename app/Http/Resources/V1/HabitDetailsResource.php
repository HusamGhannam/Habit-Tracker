<?php

namespace App\Http\Resources\V1;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

final class HabitDetailsResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'habit' => new HabitResource($this->resource->definition),
            'summary' => new HabitSummaryResource($this->resource->summary),
            'streaks' => new StreakResource($this->resource->summary->streaks),
            'lifetime_amount' => (string) $this->resource->lifetimeAmount,
        ];
    }
}
