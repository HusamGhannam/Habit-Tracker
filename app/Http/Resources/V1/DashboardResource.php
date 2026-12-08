<?php

namespace App\Http\Resources\V1;

use Brick\Math\RoundingMode;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

final class DashboardResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'summary' => [
                'active_habits' => $this->resource->activeCount,
                'completed_habits' => $this->resource->completedCount,
                'overall_progress' => $this->resource->overallProgress?->toScale(4, RoundingMode::HalfUp)->toFloat(),
            ],
            'habits' => HabitSummaryResource::collection($this->resource->habits),
        ];
    }
}
