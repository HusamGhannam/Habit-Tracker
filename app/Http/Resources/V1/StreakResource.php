<?php

namespace App\Http\Resources\V1;

use App\Domain\Periods\TrackingFrequency;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

final class StreakResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $longest = [];
        foreach (TrackingFrequency::cases() as $frequency) {
            $participation = $this->resource->participation->longestByFrequency[$frequency->value] ?? null;
            $perfect = $this->resource->perfect->longestByFrequency[$frequency->value] ?? null;
            $longest[$frequency->value] = $participation === null && $perfect === null ? null : [
                'streak' => $participation?->length ?? 0,
                'perfect_streak' => $perfect?->length ?? 0,
                'streak_provisional' => $participation?->isProvisional() ?? false,
                'perfect_streak_provisional' => $perfect?->isProvisional() ?? false,
            ];
        }

        return [
            'current' => $this->resource->participation->current === null ? null : new CurrentStreakResource($this->resource),
            'longest' => $longest,
        ];
    }
}
