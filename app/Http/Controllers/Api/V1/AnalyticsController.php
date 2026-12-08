<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Requests\Analytics\AnalyticsRequest;
use App\Http\Resources\V1\AnalyticsResource;
use App\Services\AnalyticsQueryService;

final class AnalyticsController
{
    public function __construct(private AnalyticsQueryService $analytics) {}

    public function __invoke(AnalyticsRequest $request, ?string $habit = null): AnalyticsResource
    {
        $view = substr($request->route()->getName(), strlen('analytics.'));

        return new AnalyticsResource($this->analytics->report($request->user(), $view, $request->validated(), $habit));
    }
}
