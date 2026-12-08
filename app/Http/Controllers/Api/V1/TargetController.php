<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Requests\Habits\ScheduleTargetRequest;
use App\Http\Resources\V1\TargetResource;
use App\Services\HabitService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class TargetController
{
    public function __construct(private HabitService $habits) {}

    public function history(Request $request, string $habit): JsonResponse
    {
        $timeline = $this->habits->targetHistory($request->user(), $habit);

        return response()->json(['data' => [
            'current' => new TargetResource($timeline->current),
            'pending' => $timeline->pending === null ? null : new TargetResource($timeline->pending),
            'history' => TargetResource::collection($timeline->past),
        ]]);
    }

    public function schedule(ScheduleTargetRequest $request, string $habit): JsonResponse
    {
        $schedule = $this->habits->scheduleTarget(
            $request->user(), $habit, $request->validated('version'), $request->safe()->only(['amount', 'period']),
        );
        $timeline = $schedule->targets;

        return response()->json(['data' => [
            'current_target' => new TargetResource($timeline->current),
            'pending_target' => $timeline->pending === null ? null : new TargetResource($timeline->pending),
            'streaks_will_restart' => $schedule->streaksWillRestart,
            'initial_partial_period' => $schedule->initialPartialPeriod,
            'version' => $schedule->version,
        ]]);
    }
}
