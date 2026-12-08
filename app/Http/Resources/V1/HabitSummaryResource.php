<?php

namespace App\Http\Resources\V1;

use App\Domain\Periods\TrackingFrequency;
use Brick\Math\RoundingMode;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

final class HabitSummaryResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $habit = $this->resource->habit;
        $active = $habit->status === 'active';
        $progress = $this->resource->progress;
        $period = $progress?->period;
        $participation = $this->resource->streaks?->participation->current;
        $perfect = $this->resource->streaks?->perfect->current;

        return [
            'id' => $habit->id,
            'name' => $habit->name,
            'icon' => $habit->icon,
            'color' => $habit->color,
            'unit' => $this->resource->effectiveTarget->unit,
            'unit_locked' => $habit->unit_locked_at !== null,
            'version' => $habit->version,
            'target' => $active ? new TargetResource($this->resource->effectiveTarget) : null,
            'period' => $period === null ? null : [
                'type' => $period->target->frequency->value,
                'starts_at' => $period->bounds->from->toISOString(),
                'ends_at' => $period->bounds->until->toISOString(),
                'eligible' => $period->isEligible(),
                'state' => $period->state->value,
            ],
            'progress' => $progress === null ? null : [
                'amount' => (string) $progress->amount,
                'target' => (string) $progress->target,
                'remaining' => (string) $progress->remaining,
                'percentage' => $progress->percentage->toScale(4, RoundingMode::HalfUp)->toFloat(),
                'status' => $progress->status->value,
            ],
            'streaks' => $participation === null ? null : [
                'streak' => $participation->length,
                'perfect_streak' => $perfect->length,
                'unit' => match ($participation->frequency) {
                    TrackingFrequency::Daily => 'days',
                    TrackingFrequency::Weekly => 'weeks',
                    TrackingFrequency::Monthly => 'months',
                },
                'state' => $participation->state->value,
                'perfect_state' => $perfect->state->value,
                'provisional' => $participation->provisional || $perfect->provisional,
            ],
        ];
    }
}
