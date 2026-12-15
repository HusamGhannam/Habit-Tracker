import { BarChart3 } from 'lucide-react';
import { Link } from 'react-router';
import { buttonVariants } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import type { HabitMetrics } from '@/features/habits/types/habit.types';
import { formatDecimalString, formatPercentage } from '@/lib/format/numbers';
import { ICON_STROKE } from '@/lib/icons/habit-icons';
import { cn } from '@/lib/utils/cn';

export interface LifetimeStatisticsProps {
    habitId: number;
    unit: string;
    metrics: HabitMetrics | null;
    lifetimeAmountFallback: string;
    isLoading?: boolean;
}

export function LifetimeStatistics({
    habitId,
    unit,
    metrics,
    lifetimeAmountFallback,
    isLoading = false,
}: LifetimeStatisticsProps) {
    const totalAmount = metrics?.total_amount ?? lifetimeAmountFallback;
    const eligiblePeriods = metrics?.eligible_periods ?? 0;
    const hasFinishedRates = eligiblePeriods > 0;

    return (
        <Card className="space-y-4 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-0.5">
                    <h2 className="text-base font-semibold text-foreground">
                        Lifetime statistics
                    </h2>
                    <p className="text-xs text-muted-foreground">
                        Cumulative effort and finished-period consistency.
                    </p>
                </div>

                <Link
                    to={`/analytics/habits/${habitId}`}
                    className={cn(
                        buttonVariants({ variant: 'outline', size: 'sm' }),
                        'no-underline',
                    )}
                >
                    <BarChart3
                        className="h-4 w-4 shrink-0"
                        strokeWidth={ICON_STROKE}
                        aria-hidden="true"
                    />
                    <span>View analytics</span>
                </Link>
            </div>

            {isLoading && !metrics ? (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    <Skeleton className="h-16 rounded-xl" />
                    <Skeleton className="h-16 rounded-xl" />
                    <Skeleton className="h-16 rounded-xl" />
                </div>
            ) : (
                <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    <div className="rounded-xl border border-border bg-surface-muted/35 p-3.5">
                        <dt className="text-xs text-muted-foreground">
                            Total effort
                        </dt>
                        <dd className="mt-1 text-base font-semibold tabular-nums text-foreground">
                            {formatDecimalString(totalAmount)} {unit}
                        </dd>
                    </div>

                    <div className="rounded-xl border border-border bg-surface-muted/35 p-3.5">
                        <dt className="text-xs text-muted-foreground">
                            Logged entries
                        </dt>
                        <dd className="mt-1 text-base font-semibold tabular-nums text-foreground">
                            {metrics ? metrics.total_entries : '—'}
                        </dd>
                    </div>

                    <div className="rounded-xl border border-border bg-surface-muted/35 p-3.5">
                        <dt className="text-xs text-muted-foreground">
                            Eligible periods
                        </dt>
                        <dd className="mt-1 text-base font-semibold tabular-nums text-foreground">
                            {metrics ? metrics.eligible_periods : '—'}
                        </dd>
                    </div>

                    <div className="rounded-xl border border-border bg-surface-muted/35 p-3.5">
                        <dt className="text-xs text-muted-foreground">
                            Participated
                        </dt>
                        <dd className="mt-1 text-base font-semibold tabular-nums text-foreground">
                            {metrics
                                ? hasFinishedRates &&
                                  metrics.participation_rate !== null
                                    ? `${metrics.participated_periods} · ${formatPercentage(metrics.participation_rate)}`
                                    : `${metrics.participated_periods} finished`
                                : '—'}
                        </dd>
                    </div>

                    <div className="rounded-xl border border-border bg-surface-muted/35 p-3.5">
                        <dt className="text-xs text-muted-foreground">
                            Targets achieved
                        </dt>
                        <dd className="mt-1 text-base font-semibold tabular-nums text-foreground">
                            {metrics
                                ? hasFinishedRates &&
                                  metrics.completion_rate !== null
                                    ? `${metrics.completed_periods} · ${formatPercentage(metrics.completion_rate)}`
                                    : `${metrics.completed_periods} finished`
                                : '—'}
                        </dd>
                    </div>

                    <div className="rounded-xl border border-border bg-surface-muted/35 p-3.5">
                        <dt className="text-xs text-muted-foreground">
                            Average progress
                        </dt>
                        <dd className="mt-1 text-base font-semibold tabular-nums text-foreground">
                            {metrics
                                ? hasFinishedRates &&
                                  metrics.average_normalized_progress !== null
                                    ? formatPercentage(
                                          metrics.average_normalized_progress,
                                      )
                                    : 'Insufficient finished data'
                                : '—'}
                        </dd>
                    </div>
                </dl>
            )}
        </Card>
    );
}
