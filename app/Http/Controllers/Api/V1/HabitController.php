<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Requests\Habits\CreateHabitRequest;
use App\Http\Requests\Habits\HabitVersionRequest;
use App\Http\Requests\Habits\ListHabitsRequest;
use App\Http\Requests\Habits\OrderHabitsRequest;
use App\Http\Requests\Habits\UpdateHabitRequest;
use App\Http\Resources\V1\HabitResource;
use App\Http\Resources\V1\HabitStatusResource;
use App\Services\HabitService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

final class HabitController
{
    public function __construct(private HabitService $habits) {}

    public function index(ListHabitsRequest $request): AnonymousResourceCollection
    {
        return HabitResource::collection($this->habits->list($request->user(), $request->validated()));
    }

    public function store(CreateHabitRequest $request): JsonResponse
    {
        $result = $this->habits->create($request->user(), $request->attributes->get('idempotency_key'), $request->validated());

        return (new HabitResource($result->definition))
            ->additional(['meta' => ['idempotency_replayed' => $result->replayed]])
            ->response()->setStatusCode($result->replayed ? 200 : 201);
    }

    public function update(UpdateHabitRequest $request, string $habit): HabitResource
    {
        return new HabitResource($this->habits->update(
            $request->user(), $habit, $request->validated('version'), $request->safe()->except('version'),
        ));
    }

    public function archive(HabitVersionRequest $request, string $habit): HabitResource
    {
        return new HabitResource($this->habits->setStatus($request->user(), $habit, $request->validated('version'), 'archived'));
    }

    public function restore(HabitVersionRequest $request, string $habit): HabitResource
    {
        return new HabitResource($this->habits->setStatus($request->user(), $habit, $request->validated('version'), 'active'));
    }

    public function reorder(OrderHabitsRequest $request): JsonResponse
    {
        return response()->json(['data' => $this->habits->reorder(
            $request->user(), $request->validated('version'), $request->validated('habit_ids'),
        )]);
    }

    public function statusHistory(Request $request, string $habit): AnonymousResourceCollection
    {
        return HabitStatusResource::collection($this->habits->statusHistory($request->user(), $habit));
    }
}
