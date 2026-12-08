<?php

namespace App\Http\Controllers\Api\V1;

use App\DTOs\EntryRevision;
use App\Http\Requests\Entries\CreateEntryRequest;
use App\Http\Requests\Entries\UpdateEntryRequest;
use App\Http\Resources\V1\EntryResource;
use App\Http\Resources\V1\HabitSummaryResource;
use App\Queries\EntryQuery;
use App\Services\EntryService;
use App\Services\PerformanceService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class EntryController
{
    public function __construct(
        private EntryService $entries,
        private EntryQuery $query,
        private PerformanceService $performance,
    ) {}

    public function store(CreateEntryRequest $request, string $habit): JsonResponse
    {
        $result = $this->entries->create($request->user(), $habit, $request->attributes->get('idempotency_key'), $request->validated());

        return $this->mutationResponse($request, $result->entry->habit_id, ['entry' => new EntryResource($result->entry)],
            $result->replayed ? 200 : 201, ['idempotency_replayed' => $result->replayed]);
    }

    public function show(Request $request, string $entry): JsonResponse
    {
        $record = $this->query->owned($request->user(), $entry);

        return (new EntryResource($record))->response()->setEtag(EntryRevision::tag($record));
    }

    public function update(UpdateEntryRequest $request, string $entry): JsonResponse
    {
        $updated = $this->entries->update($request->user(), $entry, $request->validated('version'), $request->safe()->except('version'));

        return $this->mutationResponse($request, $updated->habit_id, ['entry' => new EntryResource($updated)]);
    }

    public function destroy(Request $request, string $entry): JsonResponse
    {
        $values = $request->headers->all('If-Match');
        $ifMatch = $values === [] ? null : implode(',', $values);
        $deleted = $this->entries->delete($request->user(), $entry, $ifMatch);

        return $this->mutationResponse($request, $deleted->habit_id, ['deleted_entry_id' => $deleted->id]);
    }

    private function mutationResponse(Request $request, int $habitId, array $data, int $status = 200, array $meta = []): JsonResponse
    {
        $summary = $this->performance->summary($request->user(), $habitId);

        return response()->json([
            'data' => [...$data, 'habit_summary' => new HabitSummaryResource($summary)],
            'meta' => [...$meta, 'calculated_at' => $summary->evaluatedAt->toISOString()],
        ], $status);
    }
}
