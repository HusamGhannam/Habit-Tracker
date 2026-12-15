import { Archive, CheckCircle2, RotateCcw } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import type { HabitStatusEvent } from '@/features/habits/types/habit.types';
import { formatDateTime } from '@/lib/format/dates';
import { ICON_STROKE } from '@/lib/icons/habit-icons';

export interface HabitStatusHistoryProps {
    events: readonly HabitStatusEvent[];
    timezone: string;
    isLoading?: boolean;
}

export function HabitStatusHistory({
    events,
    timezone,
    isLoading = false,
}: HabitStatusHistoryProps) {
    return (
        <Card className="space-y-4 p-5">
            <div className="space-y-0.5">
                <h2 className="text-base font-semibold text-foreground">
                    Lifecycle history
                </h2>
                <p className="text-xs text-muted-foreground">
                    Active and archived status transitions recorded over time.
                </p>
            </div>

            {isLoading ? (
                <div className="space-y-2">
                    <Skeleton className="h-12 rounded-xl" />
                    <Skeleton className="h-12 rounded-xl" />
                </div>
            ) : events.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                    No status transitions recorded.
                </p>
            ) : (
                <ol className="space-y-2.5">
                    {events.map((event, index) => {
                        const isInitial =
                            index === 0 && event.status === 'active';
                        const label = isInitial
                            ? 'Habit started'
                            : event.status === 'active'
                              ? 'Restored to active'
                              : 'Archived';

                        return (
                            <li
                                key={`${event.status}-${event.effective_at}-${index}`}
                                className="flex items-start justify-between gap-3 rounded-xl border border-border bg-surface-muted/35 px-3.5 py-2.5"
                            >
                                <div className="flex items-center gap-2.5">
                                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-surface text-muted-foreground">
                                        {isInitial ? (
                                            <CheckCircle2
                                                className="h-4 w-4 text-primary"
                                                strokeWidth={ICON_STROKE}
                                                aria-hidden="true"
                                            />
                                        ) : event.status === 'active' ? (
                                            <RotateCcw
                                                className="h-4 w-4 text-success"
                                                strokeWidth={ICON_STROKE}
                                                aria-hidden="true"
                                            />
                                        ) : (
                                            <Archive
                                                className="h-4 w-4 text-muted-foreground"
                                                strokeWidth={ICON_STROKE}
                                                aria-hidden="true"
                                            />
                                        )}
                                    </span>
                                    <span className="text-xs font-medium text-foreground">
                                        {label}
                                    </span>
                                </div>

                                <time
                                    dateTime={event.effective_at}
                                    className="shrink-0 text-xs tabular-nums text-muted-foreground"
                                >
                                    {formatDateTime(
                                        event.effective_at,
                                        timezone,
                                    )}
                                </time>
                            </li>
                        );
                    })}
                </ol>
            )}
        </Card>
    );
}
