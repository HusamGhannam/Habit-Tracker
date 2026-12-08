<?php

namespace App\Services;

use App\Domain\Activity\PerformedInstant;
use App\Domain\Periods\LocalDateRange;
use App\Domain\Periods\PeriodBounds;
use App\DTOs\EntryCursor;
use App\DTOs\EntryPage;
use App\Exceptions\ApiProblem;
use App\Models\User;
use App\Queries\EntryQuery;
use App\Queries\HabitQuery;
use Carbon\CarbonImmutable;
use Illuminate\Contracts\Encryption\DecryptException;
use Illuminate\Support\Facades\Crypt;
use InvalidArgumentException;
use JsonException;
use RuntimeException;

final class EntryHistoryService
{
    public function __construct(
        private EntryQuery $entries,
        private HabitQuery $habits,
        private HistoricalCalendar $calendar,
        private ReadSnapshot $snapshot,
    ) {}

    public function page(User $user, ?string $pathHabit, array $input): EntryPage
    {
        return $this->snapshot->forUser($user, function (CarbonImmutable $at) use ($user, $pathHabit, $input): EntryPage {
            $limit = (int) ($input['limit'] ?? 20);
            $sort = $input['sort'] ?? 'newest';
            $includeArchived = filter_var($input['include_archived'] ?? true, FILTER_VALIDATE_BOOLEAN);
            $requestedHabit = $pathHabit ?? $input['habit_id'] ?? null;
            $habitId = $requestedHabit === null ? null : $this->habits->owned($user, $requestedHabit)->id;
            $from = $input['from'] ?? null;
            $to = $input['to'] ?? null;
            $scope = hash('sha256', json_encode([
                $user->id, $pathHabit !== null, $habitId, $from, $to, $includeArchived, $sort,
            ], JSON_THROW_ON_ERROR));

            $cursor = isset($input['cursor']) ? $this->decode($input['cursor'], $scope) : null;
            $ranges = null;
            if ($from !== null || $to !== null) {
                try {
                    $dates = new LocalDateRange($from, $to);
                } catch (InvalidArgumentException $exception) {
                    throw new ApiProblem(422, 'INVALID_DATE_RANGE', $exception->getMessage());
                }

                $firstZone = $user->timezoneHistory()->min('effective_from');
                if ($firstZone === null) {
                    throw new RuntimeException('The historical timezone timeline is unavailable.');
                }

                $window = new PeriodBounds(CarbonImmutable::parse($firstZone)->utc(), $at->addMicrosecond());
                $ranges = $this->calendar->matchingIntervals($this->calendar->timeline($user, $window), $dates, $window);
                if ($ranges === []) {
                    return new EntryPage(collect(), null, $limit);
                }
            }

            $entries = $this->entries->history($user, $at, $habitId, $includeArchived, $sort, $ranges, $cursor, $limit + 1);
            $hasMore = $entries->count() > $limit;
            $page = $entries->take($limit);
            if ($page->contains(fn ($entry) => $entry->unit === null)) {
                throw new RuntimeException('An entry has no applicable historical measurement definition.');
            }
            $tail = $page->last();
            $next = $hasMore ? Crypt::encryptString(json_encode([
                'scope' => $scope, 'at' => $tail->performed_at->toISOString(), 'id' => $tail->id,
            ], JSON_THROW_ON_ERROR)) : null;

            return new EntryPage($page, $next, $limit);
        });
    }

    private function decode(string $encoded, string $scope): EntryCursor
    {
        try {
            $value = json_decode(Crypt::decryptString($encoded), true, flags: JSON_THROW_ON_ERROR);
            if (($value['scope'] ?? null) === $scope && is_int($value['id'] ?? null) && $value['id'] > 0
                && is_string($value['at'] ?? null)) {
                return new EntryCursor(PerformedInstant::parse($value['at']), $value['id']);
            }
        } catch (DecryptException|JsonException|InvalidArgumentException) {
            // Treat malformed and out-of-scope cursors identically.
        }

        throw new ApiProblem(422, 'INVALID_CURSOR', 'Use the cursor returned for this history and its filters.');
    }
}
