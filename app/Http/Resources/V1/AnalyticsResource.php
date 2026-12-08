<?php

namespace App\Http\Resources\V1;

use Brick\Math\BigRational;
use Brick\Math\RoundingMode;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

final class AnalyticsResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $report = $this->resource;
        $meta = [
            'calculated_at' => $report->evaluatedAt->toISOString(),
            'timezone' => $report->timezone,
            'from' => $report->dates->from->toDateString(),
            'to' => $report->dates->until->subDay()->toDateString(),
        ];
        if ($report->reportsHistoricalRates) {
            $meta['weighting'] = 'equal_per_habit';
            $meta['finished_periods_only'] = true;
        }

        return ['data' => $this->serializeRates($report->data), 'meta' => $meta];
    }

    private function serializeRates(mixed $value): mixed
    {
        return match (true) {
            is_array($value) => array_map($this->serializeRates(...), $value),
            $value instanceof BigRational => $value->toScale(4, RoundingMode::HalfUp)->toFloat(),
            default => $value,
        };
    }
}
