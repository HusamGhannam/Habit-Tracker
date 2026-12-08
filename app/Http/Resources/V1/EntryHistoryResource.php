<?php

namespace App\Http\Resources\V1;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

final class EntryHistoryResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            ...(new EntryResource($this->resource))->toArray($request),
            'habit_name' => $this->resource->habit_name,
            'unit' => $this->resource->unit,
        ];
    }
}
