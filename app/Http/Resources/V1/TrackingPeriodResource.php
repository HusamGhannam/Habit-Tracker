<?php

namespace App\Http\Resources\V1;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

final class TrackingPeriodResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'type' => $this->resource->target->frequency->value,
            'starts_at' => $this->resource->bounds->from->toISOString(),
            'ends_at' => $this->resource->bounds->until->toISOString(),
            'eligible' => $this->resource->isEligible(),
            'state' => $this->resource->state->value,
        ];
    }

    public function reasons(): array
    {
        return array_map(static fn ($reason) => $reason->value, $this->resource->ineligibilityReasons);
    }
}
