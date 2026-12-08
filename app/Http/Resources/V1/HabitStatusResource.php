<?php

namespace App\Http\Resources\V1;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

final class HabitStatusResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'status' => $this->resource->status,
            'effective_at' => $this->resource->effective_at->toISOString(),
        ];
    }
}
