<?php

namespace App\Http\Resources\V1;

use App\Domain\Periods\TrackingFrequency;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

final class CurrentStreakResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $participation = $this->resource->participation->current;
        $perfect = $this->resource->perfect->current;

        return [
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
        ];
    }
}
