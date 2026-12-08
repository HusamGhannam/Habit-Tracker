<?php

namespace App\Http\Resources\V1;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

final class HabitResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $habit = $this->resource->habit;
        $timeline = $this->resource->targets;

        return [
            'id' => $habit->id,
            'name' => $habit->name,
            'description' => $habit->description,
            'motivation' => $habit->motivation,
            'unit' => $timeline->current->unit,
            'allows_decimal' => $timeline->current->allows_decimal,
            'icon' => $habit->icon,
            'color' => $habit->color,
            'unit_locked' => $habit->unit_locked_at !== null,
            'status' => $habit->status,
            'display_order' => $habit->display_order,
            'version' => $habit->version,
            'current_target' => new TargetResource($timeline->current),
            'pending_target' => $timeline->pending === null ? null : new TargetResource($timeline->pending),
        ];
    }
}
