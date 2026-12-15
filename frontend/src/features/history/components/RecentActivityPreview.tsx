import { ArrowRight, Calendar, ChevronRight } from 'lucide-react';
import { Link } from 'react-router';
import { ErrorState } from '@/components/common/ErrorState';
import { buttonVariants } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import type { EntryHistoryItem } from '@/features/habits/types/habit.types';
import { formatDateTime } from '@/lib/format/dates';
import { formatDecimalString } from '@/lib/format/numbers';
import { ICON_STROKE } from '@/lib/icons/habit-icons';
import { cn } from '@/lib/utils/cn';

export interface RecentActivityPreviewProps {
    habitId: number;
    entries: readonly EntryHistoryItem[];
    timezone: string;
    isArchived?: boolean;
    isLoading?: boolean;
    isError?: boolean;
    showPeriodHistoryLink?: boolean;
    onSelectEntry?: (entry: EntryHistoryItem) => void;
    onRetry?: () => void;
}

export function RecentActivityPreview({
    habitId,
    entries,
    timezone,
    isArchived = false,
    isLoading = false,
    isError = false,
    showPeriodHistoryLink = false,
    onSelectEntry,
    onRetry,
}: RecentActivityPreviewProps) {
    return (
        <Card className="space-y-4 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-0.5">
                    <h2 className="text-base font-semibold text-foreground">
                        Recent activity
                    </h2>
                    <p className="text-xs text-muted-foreground">
                        {isArchived
                            ? 'Read-only historical activity log in your tracking timezone.'
                            : `Latest entries recorded in ${timezone}.`}
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    {showPeriodHistoryLink ? (
                        <Link
                            to={`/history?habit_id=${habitId}&view=periods`}
                            className={cn(
                                buttonVariants({
                                    variant: 'outline',
                                    size: 'sm',
                                }),
                                'no-underline',
                            )}
                        >
                            <span>View period history</span>
                        </Link>
                    ) : null}

                    <Link
                        to={`/history?habit_id=${habitId}`}
                        className={cn(
                            buttonVariants({ variant: 'outline', size: 'sm' }),
                            'no-underline',
                        )}
                    >
                        <span>View all activity</span>
                        <ArrowRight
                            className="h-3.5 w-3.5 shrink-0"
                            strokeWidth={ICON_STROKE}
                            aria-hidden="true"
                        />
                    </Link>
                </div>
            </div>

            {isLoading ? (
                <div className="space-y-2.5">
                    <Skeleton className="h-14 rounded-xl" />
                    <Skeleton className="h-14 rounded-xl" />
                    <Skeleton className="h-14 rounded-xl" />
                </div>
            ) : isError ? (
                <ErrorState
                    title="Unable to load recent entries"
                    description="We couldn’t fetch recent activity right now."
                    onRetry={onRetry}
                />
            ) : entries.length === 0 ? (
                <div className="flex items-start gap-3 rounded-xl border border-dashed border-border bg-surface-muted/30 p-4">
                    <Calendar
                        className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground"
                        strokeWidth={ICON_STROKE}
                        aria-hidden="true"
                    />
                    <div className="space-y-0.5">
                        <p className="text-sm font-medium text-foreground">
                            No activity logged yet
                        </p>
                        <p className="text-xs text-muted-foreground">
                            {isArchived
                                ? 'Restore this habit when you are ready to log activity again.'
                                : 'Entries you record will appear here in chronological order.'}
                        </p>
                    </div>
                </div>
            ) : (
                <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border">
                    {entries.map((entry) =>
                        onSelectEntry ? (
                            <li key={entry.id}>
                                <button
                                    type="button"
                                    onClick={() => onSelectEntry(entry)}
                                    aria-label={`Inspect +${formatDecimalString(entry.amount)} ${entry.unit} entry from ${formatDateTime(entry.performed_at, timezone)}`}
                                    className="flex min-h-11 w-full cursor-pointer items-center justify-between gap-3 px-4 py-3 text-left transition-colors duration-150 hover:bg-surface-hover focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
                                >
                                    <div className="min-w-0 flex-1 space-y-0.5">
                                        <p className="text-sm font-semibold tabular-nums text-foreground">
                                            +{formatDecimalString(entry.amount)}{' '}
                                            {entry.unit}
                                        </p>
                                        {entry.note ? (
                                            <p className="line-clamp-2 break-words text-xs leading-relaxed text-muted-foreground">
                                                {entry.note}
                                            </p>
                                        ) : null}
                                    </div>
                                    <div className="flex shrink-0 items-center gap-2">
                                        <time
                                            dateTime={entry.performed_at}
                                            className="text-xs tabular-nums text-muted-foreground"
                                        >
                                            {formatDateTime(
                                                entry.performed_at,
                                                timezone,
                                            )}
                                        </time>
                                        <ChevronRight
                                            className="h-4 w-4 text-muted-foreground"
                                            strokeWidth={ICON_STROKE}
                                            aria-hidden="true"
                                        />
                                    </div>
                                </button>
                            </li>
                        ) : (
                            <li
                                key={entry.id}
                                className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-baseline sm:justify-between"
                            >
                                <div className="min-w-0 space-y-0.5">
                                    <p className="text-sm font-semibold tabular-nums text-foreground">
                                        +{formatDecimalString(entry.amount)}{' '}
                                        {entry.unit}
                                    </p>
                                    {entry.note ? (
                                        <p className="text-xs leading-relaxed text-muted-foreground">
                                            {entry.note}
                                        </p>
                                    ) : null}
                                </div>
                                <time
                                    dateTime={entry.performed_at}
                                    className="shrink-0 text-xs tabular-nums text-muted-foreground"
                                >
                                    {formatDateTime(
                                        entry.performed_at,
                                        timezone,
                                    )}
                                </time>
                            </li>
                        ),
                    )}
                </ul>
            )}
        </Card>
    );
}
