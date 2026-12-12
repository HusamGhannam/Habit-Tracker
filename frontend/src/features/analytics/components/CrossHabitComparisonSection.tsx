import { ArrowDown, ArrowUp, ArrowUpDown, ChevronRight } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { formatAnalyticsRate } from '@/features/analytics/lib/analyticsFormatting';
import type { HabitMetrics } from '@/features/analytics/types/analytics.types';
import type { Habit } from '@/features/habits/types/habit.types';
import { normalizeApiError } from '@/lib/api/errors';
import {
    formatDecimalString,
    formatFrequencyLabel,
} from '@/lib/format/numbers';
import { getHabitIcon, ICON_STROKE } from '@/lib/icons/habit-icons';
import { cn } from '@/lib/utils/cn';

type SortField =
    | 'order'
    | 'name'
    | 'entries'
    | 'eligible'
    | 'participation'
    | 'completion'
    | 'progress';

export interface CrossHabitComparisonSectionProps {
    rows: readonly HabitMetrics[];
    habitsById: ReadonlyMap<number, Habit>;
    isLoading: boolean;
    isError: boolean;
    error: unknown;
    onRetry: () => void;
    onSelectHabit?: (habitId: number) => void;
}

export function CrossHabitComparisonSection({
    rows,
    habitsById,
    isLoading,
    isError,
    error,
    onRetry,
}: CrossHabitComparisonSectionProps) {
    const [sortField, setSortField] = useState<SortField>('order');
    const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');

    const handleSort = (field: SortField) => {
        if (sortField === field) {
            setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
            return;
        }
        setSortField(field);
        setSortDir(field === 'name' || field === 'order' ? 'asc' : 'desc');
    };

    const sortedRows = useMemo(() => {
        const list = [...rows];
        if (sortField === 'order') {
            return list;
        }
        const compareNullableRate = (a: number | null, b: number | null) => {
            if (a === null && b === null) return 0;
            if (a === null) return 1;
            if (b === null) return -1;
            return sortDir === 'asc' ? a - b : b - a;
        };

        return list.sort((a, b) => {
            const habitA = habitsById.get(a.habit_id);
            const habitB = habitsById.get(b.habit_id);
            switch (sortField) {
                case 'name': {
                    const nameA = habitA?.name ?? `Habit #${a.habit_id}`;
                    const nameB = habitB?.name ?? `Habit #${b.habit_id}`;
                    return sortDir === 'asc'
                        ? nameA.localeCompare(nameB)
                        : nameB.localeCompare(nameA);
                }
                case 'entries':
                    return sortDir === 'asc'
                        ? a.total_entries - b.total_entries
                        : b.total_entries - a.total_entries;
                case 'eligible':
                    return sortDir === 'asc'
                        ? a.eligible_periods - b.eligible_periods
                        : b.eligible_periods - a.eligible_periods;
                case 'participation':
                    return compareNullableRate(
                        a.participation_rate,
                        b.participation_rate,
                    );
                case 'completion':
                    return compareNullableRate(
                        a.completion_rate,
                        b.completion_rate,
                    );
                case 'progress':
                    return compareNullableRate(
                        a.average_normalized_progress,
                        b.average_normalized_progress,
                    );
                default:
                    return 0;
            }
        });
    }, [rows, sortField, sortDir, habitsById]);

    const SortIcon = ({ field }: { field: SortField }) => {
        if (sortField !== field) {
            return (
                <ArrowUpDown
                    className="h-3.5 w-3.5 text-muted-foreground/70"
                    aria-hidden="true"
                />
            );
        }
        return sortDir === 'asc' ? (
            <ArrowUp className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
        ) : (
            <ArrowDown
                className="h-3.5 w-3.5 text-primary"
                aria-hidden="true"
            />
        );
    };

    const getAriaSort = (
        field: SortField,
    ): 'ascending' | 'descending' | 'none' => {
        if (sortField !== field) return 'none';
        return sortDir === 'asc' ? 'ascending' : 'descending';
    };

    return (
        <Card className="space-y-4 p-5">
            <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="space-y-1">
                    <h2 className="text-lg font-semibold text-foreground">
                        Habit comparison
                    </h2>
                    <p className="text-xs text-muted-foreground">
                        Compare finished-period consistency and total effort per
                        habit. Amounts stay in each habit’s own unit and are
                        never summed across habits.
                    </p>
                </div>
            </div>

            {isLoading && rows.length === 0 ? (
                <div
                    aria-label="Loading habit comparison"
                    aria-busy="true"
                    className="space-y-2.5"
                >
                    <Skeleton className="h-12 w-full rounded-xl" />
                    <Skeleton className="h-12 w-full rounded-xl" />
                    <Skeleton className="h-12 w-full rounded-xl" />
                </div>
            ) : isError ? (
                <ErrorState
                    title="Couldn’t load habit comparison"
                    description={normalizeApiError(error).message}
                    action={
                        <Button variant="outline" size="sm" onClick={onRetry}>
                            Try again
                        </Button>
                    }
                />
            ) : rows.length === 0 ? (
                <EmptyState
                    title="No habits to compare"
                    description="Adjust your filters or include archived habits to compare performance across habits."
                />
            ) : (
                <>
                    {/* Desktop comparison table */}
                    <div className="hidden overflow-x-auto md:block">
                        <table className="w-full border-collapse text-left text-sm">
                            <thead className="border-b border-border text-xs text-muted-foreground">
                                <tr>
                                    <th
                                        className="py-2.5 pr-3 font-medium"
                                        aria-sort={getAriaSort('name')}
                                    >
                                        <button
                                            type="button"
                                            onClick={() => handleSort('name')}
                                            className="inline-flex cursor-pointer items-center gap-1.5 font-medium hover:text-foreground"
                                        >
                                            <span>Habit</span>
                                            <SortIcon field="name" />
                                        </button>
                                    </th>
                                    <th className="px-3 py-2.5 text-right font-medium">
                                        Effort
                                    </th>
                                    <th
                                        className="px-3 py-2.5 text-right font-medium"
                                        aria-sort={getAriaSort('entries')}
                                    >
                                        <button
                                            type="button"
                                            onClick={() =>
                                                handleSort('entries')
                                            }
                                            className="inline-flex cursor-pointer items-center gap-1.5 font-medium hover:text-foreground"
                                        >
                                            <span>Entries</span>
                                            <SortIcon field="entries" />
                                        </button>
                                    </th>
                                    <th
                                        className="px-3 py-2.5 text-right font-medium"
                                        aria-sort={getAriaSort('eligible')}
                                    >
                                        <button
                                            type="button"
                                            onClick={() =>
                                                handleSort('eligible')
                                            }
                                            className="inline-flex cursor-pointer items-center gap-1.5 font-medium hover:text-foreground"
                                        >
                                            <span>Eligible periods</span>
                                            <SortIcon field="eligible" />
                                        </button>
                                    </th>
                                    <th
                                        className="px-3 py-2.5 text-right font-medium"
                                        aria-sort={getAriaSort('participation')}
                                    >
                                        <button
                                            type="button"
                                            onClick={() =>
                                                handleSort('participation')
                                            }
                                            className="inline-flex cursor-pointer items-center gap-1.5 font-medium hover:text-foreground"
                                        >
                                            <span>Participation</span>
                                            <SortIcon field="participation" />
                                        </button>
                                    </th>
                                    <th
                                        className="px-3 py-2.5 text-right font-medium"
                                        aria-sort={getAriaSort('completion')}
                                    >
                                        <button
                                            type="button"
                                            onClick={() =>
                                                handleSort('completion')
                                            }
                                            className="inline-flex cursor-pointer items-center gap-1.5 font-medium hover:text-foreground"
                                        >
                                            <span>Completion</span>
                                            <SortIcon field="completion" />
                                        </button>
                                    </th>
                                    <th
                                        className="py-2.5 pl-3 text-right font-medium"
                                        aria-sort={getAriaSort('progress')}
                                    >
                                        <button
                                            type="button"
                                            onClick={() =>
                                                handleSort('progress')
                                            }
                                            className="inline-flex cursor-pointer items-center gap-1.5 font-medium hover:text-foreground"
                                        >
                                            <span>Avg progress</span>
                                            <SortIcon field="progress" />
                                        </button>
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border">
                                {sortedRows.map((row) => {
                                    const habit = habitsById.get(row.habit_id);
                                    const Icon = getHabitIcon(
                                        habit?.icon ?? 'sparkles',
                                    );
                                    const habitName =
                                        habit?.name ?? `Habit #${row.habit_id}`;
                                    const isArchived =
                                        habit?.status === 'archived';
                                    const color = habit?.color ?? '#2563EB';
                                    const barWidth =
                                        row.completion_rate !== null
                                            ? Math.min(
                                                  100,
                                                  Math.max(
                                                      0,
                                                      row.completion_rate,
                                                  ),
                                              )
                                            : 0;

                                    return (
                                        <tr
                                            key={row.habit_id}
                                            className="transition-colors hover:bg-surface-hover/55"
                                        >
                                            <td className="py-3 pr-3">
                                                <Link
                                                    to={`/analytics/habits/${row.habit_id}`}
                                                    className="group flex items-center gap-2.5 text-foreground no-underline"
                                                >
                                                    <span
                                                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border"
                                                        style={{
                                                            backgroundColor: `${color}1A`,
                                                            color,
                                                        }}
                                                    >
                                                        <Icon
                                                            className="h-4 w-4"
                                                            strokeWidth={
                                                                ICON_STROKE
                                                            }
                                                            aria-hidden="true"
                                                        />
                                                    </span>
                                                    <span className="min-w-0">
                                                        <span className="block truncate font-medium group-hover:text-primary group-hover:underline">
                                                            {habitName}
                                                            {isArchived ? (
                                                                <span className="ml-1.5 text-xs font-normal text-muted-foreground">
                                                                    (Archived)
                                                                </span>
                                                            ) : null}
                                                        </span>
                                                        {habit ? (
                                                            <span className="block text-xs text-muted-foreground">
                                                                {formatFrequencyLabel(
                                                                    habit
                                                                        .current_target
                                                                        .period,
                                                                )}{' '}
                                                                ·{' '}
                                                                {formatDecimalString(
                                                                    habit
                                                                        .current_target
                                                                        .amount,
                                                                )}{' '}
                                                                {habit.unit}
                                                            </span>
                                                        ) : null}
                                                    </span>
                                                </Link>
                                            </td>
                                            <td className="px-3 py-3 text-right tabular-nums text-foreground">
                                                {formatDecimalString(
                                                    row.total_amount,
                                                )}{' '}
                                                <span className="text-xs text-muted-foreground">
                                                    {row.unit}
                                                </span>
                                            </td>
                                            <td className="px-3 py-3 text-right tabular-nums text-foreground">
                                                {row.total_entries}
                                            </td>
                                            <td className="px-3 py-3 text-right tabular-nums text-foreground">
                                                {row.eligible_periods}
                                            </td>
                                            <td className="px-3 py-3 text-right tabular-nums text-foreground">
                                                {formatAnalyticsRate(
                                                    row.participation_rate,
                                                )}
                                            </td>
                                            <td className="px-3 py-3 text-right">
                                                <div className="inline-flex flex-col items-end gap-1">
                                                    <span
                                                        className={cn(
                                                            'tabular-nums font-medium',
                                                            row.completion_rate ===
                                                                null
                                                                ? 'text-xs font-normal text-muted-foreground'
                                                                : 'text-foreground',
                                                        )}
                                                    >
                                                        {formatAnalyticsRate(
                                                            row.completion_rate,
                                                        )}
                                                    </span>
                                                    {row.completion_rate !==
                                                    null ? (
                                                        <span
                                                            className="h-1.5 w-20 overflow-hidden rounded-full bg-surface-muted"
                                                            aria-hidden="true"
                                                        >
                                                            <span
                                                                className="block h-full rounded-full"
                                                                style={{
                                                                    width: `${barWidth}%`,
                                                                    backgroundColor:
                                                                        color,
                                                                }}
                                                            />
                                                        </span>
                                                    ) : null}
                                                </div>
                                            </td>
                                            <td className="py-3 pl-3 text-right tabular-nums text-foreground">
                                                {formatAnalyticsRate(
                                                    row.average_normalized_progress,
                                                )}
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>

                    {/* Mobile comparison cards */}
                    <div className="space-y-3 md:hidden">
                        {sortedRows.map((row) => {
                            const habit = habitsById.get(row.habit_id);
                            const Icon = getHabitIcon(
                                habit?.icon ?? 'sparkles',
                            );
                            const habitName =
                                habit?.name ?? `Habit #${row.habit_id}`;
                            const isArchived = habit?.status === 'archived';
                            const color = habit?.color ?? '#2563EB';

                            return (
                                <Link
                                    key={row.habit_id}
                                    to={`/analytics/habits/${row.habit_id}`}
                                    className="block rounded-xl border border-border bg-surface p-3.5 text-foreground no-underline transition-colors hover:bg-surface-hover/50"
                                >
                                    <div className="flex items-center justify-between gap-2">
                                        <div className="flex min-w-0 items-center gap-2.5">
                                            <span
                                                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border"
                                                style={{
                                                    backgroundColor: `${color}1A`,
                                                    color,
                                                }}
                                            >
                                                <Icon
                                                    className="h-4 w-4"
                                                    strokeWidth={ICON_STROKE}
                                                    aria-hidden="true"
                                                />
                                            </span>
                                            <span className="truncate text-sm font-medium">
                                                {habitName}
                                                {isArchived
                                                    ? ' (Archived)'
                                                    : ''}
                                            </span>
                                        </div>
                                        <ChevronRight
                                            className="h-4 w-4 shrink-0 text-muted-foreground"
                                            aria-hidden="true"
                                        />
                                    </div>

                                    <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 text-xs">
                                        <div>
                                            <dt className="text-muted-foreground">
                                                Completion
                                            </dt>
                                            <dd className="font-semibold tabular-nums">
                                                {formatAnalyticsRate(
                                                    row.completion_rate,
                                                )}
                                            </dd>
                                        </div>
                                        <div>
                                            <dt className="text-muted-foreground">
                                                Participation
                                            </dt>
                                            <dd className="font-semibold tabular-nums">
                                                {formatAnalyticsRate(
                                                    row.participation_rate,
                                                )}
                                            </dd>
                                        </div>
                                        <div>
                                            <dt className="text-muted-foreground">
                                                Total effort
                                            </dt>
                                            <dd className="font-medium tabular-nums">
                                                {formatDecimalString(
                                                    row.total_amount,
                                                )}{' '}
                                                {row.unit}
                                            </dd>
                                        </div>
                                        <div>
                                            <dt className="text-muted-foreground">
                                                Entries / Eligible
                                            </dt>
                                            <dd className="font-medium tabular-nums">
                                                {row.total_entries} /{' '}
                                                {row.eligible_periods}
                                            </dd>
                                        </div>
                                    </dl>
                                </Link>
                            );
                        })}
                    </div>
                </>
            )}
        </Card>
    );
}
