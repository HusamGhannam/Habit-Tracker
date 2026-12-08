<?php

namespace App\Services;

use App\DTOs\Dashboard;
use App\DTOs\HabitPerformance;
use App\Models\User;
use App\Queries\HabitQuery;
use Brick\Math\BigRational;
use Carbon\CarbonImmutable;

final class DashboardService
{
    public function __construct(
        private HabitQuery $habits,
        private PerformanceService $performance,
        private ReadSnapshot $snapshot,
    ) {}

    public function dashboard(User $user, array $filters): Dashboard
    {
        return $this->snapshot->forUser($user, function (CarbonImmutable $at) use ($user, $filters): Dashboard {
            $active = $this->habits->ordered($user, ['status' => 'active'], $at)->get();
            $evaluated = $this->performance->batch($user, $active, $at);
            $sum = BigRational::zero();
            $completed = 0;

            foreach ($evaluated as $result) {
                $sum = $sum->plus($result->summary->progress->normalizedPercentage);
                $completed += (int) $result->summary->progress->achieved();
            }

            $visible = $evaluated->filter(function (HabitPerformance $result) use ($filters): bool {
                $progress = $result->summary->progress;

                return (! isset($filters['period']) || $progress->period->target->frequency->value === $filters['period'])
                    && (! isset($filters['completion']) || $progress->achieved() === ($filters['completion'] === 'completed'));
            });

            return new Dashboard(
                $visible->map(fn (HabitPerformance $result) => $result->summary)->values(),
                $active->count(),
                $completed,
                $active->isEmpty() ? null : $sum->dividedBy($active->count()),
                $at,
            );
        });
    }
}
