<?php

namespace App\Http\Resources\V1;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

final class TargetResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->resource->id,
            'amount' => $this->resource->target_amount,
            'period' => $this->resource->period,
            'effective_from' => $this->resource->effective_from->toISOString(),
            'effective_until' => $this->resource->effective_until?->toISOString(),
        ];
    }
}
