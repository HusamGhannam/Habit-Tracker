<?php

namespace App\Http\Resources\V1;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

final class TimezoneResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'timezone' => $this->resource->timezone,
            'effective_from' => $this->resource->effective_from->toISOString(),
            'effective_until' => $this->resource->effective_until?->toISOString(),
        ];
    }
}
