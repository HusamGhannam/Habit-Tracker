<?php

namespace App\Http\Resources\V1;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

final class PeriodHistoryResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $period = new TrackingPeriodResource($this->resource->period);
        $properties = $period->toArray($request);
        $frequency = $properties['type'];
        unset($properties['type']);
        $progress = (new ProgressResource($this->resource))->toArray($request);

        return [
            'period' => $frequency,
            ...$properties,
            'ineligibility_reasons' => $period->reasons(),
            'amount' => $progress['amount'],
            'target' => $progress['target'],
            'percentage' => $progress['percentage'],
        ];
    }
}
