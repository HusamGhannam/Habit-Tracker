import { CalendarRange } from 'lucide-react';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import type { Habit, Period } from '@/features/habits/types/habit.types';
import { PeriodHistoryCard } from '@/features/performance/components/PeriodHistoryCard';
import { usePeriodHistory } from '@/features/performance/hooks/usePeriodHistory';
import { normalizeApiError } from '@/lib/api/errors';
import { formatDateKeyLabel } from '@/lib/format/dates';
import {
    formatDecimalString,
    formatFrequencyLabel,
} from '@/lib/format/numbers';
import { ICON_STROKE } from '@/lib/icons/habit-icons';

export interface PeriodHistoryProps {
    habit: Habit | null;
    availableHabits: readonly Habit[];
    from: string;
    to: string;
    timezone: string;
    onSelectHabit: (habitId: number) => void;
    onViewActivities: (period: Period) => void;
    onResetDateRange?: () => void;
}

function buildTransitionNote(
    current: Period,
    previousOlder: Period | undefined,
    unit: string,
): string | null {
    if (!previousOlder) return null;
    const changes: string[] = [];
    if (current.period !== previousOlder.period) {
        changes.push(
            `Frequency changed from ${formatFrequencyLabel(previousOlder.period).toLowerCase()} to ${formatFrequencyLabel(current.period).toLowerCase()}`,
        );
    }
    if (current.target !== previousOlder.target) {
        changes.push(
            `Target changed from ${formatDecimalString(previousOlder.target)} to ${formatDecimalString(current.target)} ${unit}`,
        );
    }
    return changes.length > 0 ? changes.join(' · ') : null;
}

export function PeriodHistory({
    habit,
    availableHabits,
    from,
    to,
    timezone,
    onSelectHabit,
    onViewActivities,
    onResetDateRange,
}: PeriodHistoryProps) {
    const periodQuery = usePeriodHistory({
        habitId: habit?.id ?? null,
        from,
        to,
        timezone,
        enabled: habit !== null,
    });

    if (!habit) {
        return (
            <Card className="space-y-4 p-5 sm:p-6">
                <div className="flex items-start gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-selected text-primary">
                        <CalendarRange
                            className="h-5 w-5"
                            strokeWidth={ICON_STROKE}
                            aria-hidden="true"
                        />
                    </span>
                    <div className="space-y-1">
                        <h2 className="text-base font-semibold text-foreground">
                            Select a habit to inspect period history
                        </h2>
                        <p className="text-sm leading-relaxed text-muted-foreground">
                            Tracking periods track goal completion per day,
                            week, or month according to the habit’s historical
                            targets and streak eligibility.
                        </p>
                    </div>
                </div>

                {availableHabits.length > 0 ? (
                    <div className="flex flex-wrap gap-2 pt-1">
                        {availableHabits.map((item) => (
                            <Button
                                key={item.id}
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() => onSelectHabit(item.id)}
                            >
                                {item.name}
                                {item.status === 'archived'
                                    ? ' (Archived)'
                                    : ''}
                            </Button>
                        ))}
                    </div>
                ) : null}
            </Card>
        );
    }

    if (periodQuery.rangeError) {
        return (
            <ErrorState
                title="Invalid date range for period history"
                description={periodQuery.rangeError}
                action={
                    onResetDateRange ? (
                        <Button
                            type="button"
                            variant="outline"
                            onClick={onResetDateRange}
                        >
                            Reset dates
                        </Button>
                    ) : undefined
                }
            />
        );
    }

    if (periodQuery.isLoading) {
        return (
            <div
                aria-label="Loading period history"
                aria-busy="true"
                className="space-y-3"
            >
                <Skeleton className="h-36 rounded-2xl" />
                <Skeleton className="h-36 rounded-2xl" />
                <Skeleton className="h-36 rounded-2xl" />
            </div>
        );
    }

    if (periodQuery.isError) {
        return (
            <ErrorState
                title="Unable to load tracking periods"
                description={normalizeApiError(periodQuery.error).message}
                onRetry={() => {
                    void periodQuery.refetch();
                }}
                retrying={periodQuery.isFetching}
            />
        );
    }

    if (periodQuery.periods.length === 0) {
        return (
            <EmptyState
                icon={
                    <CalendarRange
                        className="h-6 w-6"
                        strokeWidth={ICON_STROKE}
                        aria-hidden="true"
                    />
                }
                title="No tracking periods in this range"
                description={`No periods exist for ${habit.name} between ${formatDateKeyLabel(periodQuery.resolvedFrom)} and ${formatDateKeyLabel(periodQuery.resolvedTo)}.`}
                action={
                    onResetDateRange ? (
                        <Button
                            type="button"
                            variant="outline"
                            onClick={onResetDateRange}
                        >
                            Reset date range
                        </Button>
                    ) : undefined
                }
            />
        );
    }

    return (
        <section
            aria-label={`${habit.name} tracking periods`}
            className="space-y-3"
        >
            <div className="flex flex-wrap items-baseline justify-between gap-2 px-1">
                <h2 className="text-sm font-semibold text-foreground">
                    {habit.name} tracking periods
                </h2>
                <p className="text-xs tabular-nums text-muted-foreground">
                    {formatDateKeyLabel(periodQuery.resolvedFrom)} –{' '}
                    {formatDateKeyLabel(periodQuery.resolvedTo)} ·{' '}
                    {periodQuery.resolvedTimezone}
                </p>
            </div>

            <div className="space-y-3">
                {periodQuery.periods.map((period, index) => {
                    const olderNeighbor = periodQuery.periods[index + 1];
                    const transitionNote = buildTransitionNote(
                        period,
                        olderNeighbor,
                        habit.unit,
                    );
                    return (
                        <PeriodHistoryCard
                            key={`${period.period}-${period.starts_at}`}
                            period={period}
                            unit={habit.unit}
                            color={habit.color}
                            timezone={periodQuery.resolvedTimezone}
                            transitionNote={transitionNote}
                            onViewActivities={onViewActivities}
                        />
                    );
                })}
            </div>
        </section>
    );
}
