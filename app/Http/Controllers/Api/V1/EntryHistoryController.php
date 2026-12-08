<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Requests\Entries\EntryHistoryRequest;
use App\Http\Resources\V1\EntryHistoryResource;
use App\Services\EntryHistoryService;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

final class EntryHistoryController
{
    public function __construct(private EntryHistoryService $history) {}

    public function index(EntryHistoryRequest $request, ?string $habit = null): AnonymousResourceCollection
    {
        $page = $this->history->page($request->user(), $habit, $request->validated());

        return EntryHistoryResource::collection($page->entries)->additional(['meta' => [
            'next_cursor' => $page->nextCursor,
            'has_more' => $page->nextCursor !== null,
            'limit' => $page->limit,
        ]]);
    }
}
