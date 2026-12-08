<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Requests\Habits\DashboardRequest;
use App\Http\Resources\V1\DashboardResource;
use App\Services\DashboardService;

final class DashboardController
{
    public function __construct(private DashboardService $dashboard) {}

    public function __invoke(DashboardRequest $request): DashboardResource
    {
        $dashboard = $this->dashboard->dashboard($request->user(), $request->validated());

        return (new DashboardResource($dashboard))->additional(['meta' => ['calculated_at' => $dashboard->evaluatedAt->toISOString()]]);
    }
}
