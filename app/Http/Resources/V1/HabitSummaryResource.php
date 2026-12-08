<?php

namespace App\Http\Resources\V1;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

final class HabitSummaryResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $habit = $this->resource->habit;
        $progress = $this->resource->progress;
        $streaks = $this->resource->streaks;

        return [
            'id' => $habit->id,
            'name' => $habit->name,
            'icon' => $habit->icon,
            'color' => $habit->color,
            'unit' => $this->resource->effectiveTarget->unit,
            'unit_locked' => $habit->unit_locked_at !== null,
            'version' => $habit->version,
            'target' => $habit->status === 'active' ? new TargetResource($this->resource->effectiveTarget) : null,
            'period' => $progress === null ? null : new TrackingPeriodResource($progress->period),
            'progress' => $progress === null ? null : new ProgressResource($progress),
            'streaks' => $streaks?->participation->current === null ? null : new CurrentStreakResource($streaks),
        ];
    }
}
