<?php

namespace App\Http\Resources\V1;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

final class EntryResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->resource->id,
            'habit_id' => $this->resource->habit_id,
            'amount' => $this->resource->amount,
            'performed_at' => $this->resource->performed_at->toISOString(),
            'note' => $this->resource->note,
            'version' => $this->resource->version,
            'created_at' => $this->resource->created_at->toISOString(),
            'updated_at' => $this->resource->updated_at->toISOString(),
        ];
    }
}
