<?php

namespace App\Http\Resources\V1;

use Brick\Math\RoundingMode;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

final class ProgressResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'amount' => (string) $this->resource->amount,
            'target' => (string) $this->resource->target,
            'remaining' => (string) $this->resource->remaining,
            'percentage' => $this->resource->percentage->toScale(4, RoundingMode::HalfUp)->toFloat(),
            'status' => $this->resource->status->value,
        ];
    }
}
