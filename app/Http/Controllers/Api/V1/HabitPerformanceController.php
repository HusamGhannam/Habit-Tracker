<?php

namespace App\Http\Controllers\Api\V1;

use App\Domain\Periods\LocalDateRange;
use App\Exceptions\ApiProblem;
use App\Http\Requests\Habits\PeriodHistoryRequest;
use App\Http\Resources\V1\HabitDetailsResource;
use App\Http\Resources\V1\PeriodHistoryResource;
use App\Http\Resources\V1\ProgressResource;
use App\Http\Resources\V1\StreakResource;
use App\Http\Resources\V1\TrackingPeriodResource;
use App\Services\PerformanceService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use InvalidArgumentException;

final class HabitPerformanceController
{
    public function __construct(private PerformanceService $performance) {}

    public function details(Request $request, string $habit): HabitDetailsResource
    {
        $result = $this->performance->details($request->user(), $habit);

        return (new HabitDetailsResource($result))->additional(['meta' => ['calculated_at' => $result->summary->evaluatedAt->toISOString()]]);
    }

    public function progress(Request $request, string $habit): JsonResponse
    {
        $summary = $this->performance->current($request->user(), $habit);
        $progress = $summary->progress;
        $data = null;
        if ($progress !== null) {
            $period = new TrackingPeriodResource($progress->period);
            $data = [
                'habit_id' => $summary->habit->id,
                'period' => [...$period->toArray($request), 'ineligibility_reasons' => $period->reasons()],
                ...(new ProgressResource($progress))->toArray($request),
            ];
        }

        return response()->json(['data' => $data, 'meta' => ['calculated_at' => $summary->evaluatedAt->toISOString()]]);
    }

    public function streaks(Request $request, string $habit): StreakResource
    {
        $summary = $this->performance->details($request->user(), $habit)->summary;

        return (new StreakResource($summary->streaks))->additional(['meta' => ['calculated_at' => $summary->evaluatedAt->toISOString()]]);
    }

    public function periods(PeriodHistoryRequest $request, string $habit): AnonymousResourceCollection
    {
        try {
            $range = new LocalDateRange($request->validated('from'), $request->validated('to'));
        } catch (InvalidArgumentException $exception) {
            throw new ApiProblem(422, 'INVALID_DATE_RANGE', $exception->getMessage());
        }

        $result = $this->performance->periodHistory($request->user(), $habit, $range);

        return PeriodHistoryResource::collection($result->periods)->additional(['meta' => ['calculated_at' => $result->evaluatedAt->toISOString()]]);
    }
}
