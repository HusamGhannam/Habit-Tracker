import { History } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import type { Target } from '@/features/habits/types/habit.types';
import { formatTargetValidityRange } from '@/lib/format/dates';
import {
    formatDecimalString,
    formatFrequencyLabel,
} from '@/lib/format/numbers';
import { ICON_STROKE } from '@/lib/icons/habit-icons';

export interface TargetHistoryProps {
    current: Target;
    pending: Target | null;
    history: readonly Target[];
    unit: string;
    timezone: string;
    isLoading?: boolean;
}

interface TimelineRow {
    id: number;
    target: Target;
    statusLabel: 'Current' | 'Pending' | 'Historical';
    badgeVariant: 'success' | 'info' | 'neutral';
}

export function TargetHistory({
    current,
    pending,
    history,
    unit,
    timezone,
    isLoading = false,
}: TargetHistoryProps) {
    const timeline: TimelineRow[] = [];

    if (pending) {
        timeline.push({
            id: pending.id,
            target: pending,
            statusLabel: 'Pending',
            badgeVariant: 'info',
        });
    }

    timeline.push({
        id: current.id,
        target: current,
        statusLabel: 'Current',
        badgeVariant: 'success',
    });

    const sortedHistory = [...history].sort(
        (a, b) =>
            new Date(b.effective_from).getTime() -
            new Date(a.effective_from).getTime(),
    );

    for (const item of sortedHistory) {
        if (item.id === current.id || item.id === pending?.id) continue;
        timeline.push({
            id: item.id,
            target: item,
            statusLabel: 'Historical',
            badgeVariant: 'neutral',
        });
    }

    return (
        <Card className="space-y-4 p-5">
            <div className="space-y-1">
                <h2 className="text-base font-semibold text-foreground">
                    Target timeline
                </h2>
                <p className="text-xs leading-relaxed text-muted-foreground">
                    Historical targets are read-only so past periods remain
                    evaluated against the exact goal active at that time.
                </p>
            </div>

            {isLoading ? (
                <div className="space-y-2.5">
                    <Skeleton className="h-16 rounded-xl" />
                    <Skeleton className="h-16 rounded-xl" />
                </div>
            ) : timeline.length <= 1 && history.length === 0 ? (
                <div className="space-y-3">
                    <ul className="divide-y divide-border rounded-xl border border-border">
                        {timeline.map((row) => (
                            <li
                                key={`${row.statusLabel}-${row.id}`}
                                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
                            >
                                <div className="space-y-0.5">
                                    <p className="text-sm font-semibold tabular-nums text-foreground">
                                        {formatDecimalString(row.target.amount)}{' '}
                                        {unit} ·{' '}
                                        {formatFrequencyLabel(
                                            row.target.period,
                                        )}
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                        {formatTargetValidityRange(
                                            row.target.effective_from,
                                            row.target.effective_until,
                                            timezone,
                                        )}
                                    </p>
                                </div>
                                <Badge variant={row.badgeVariant}>
                                    {row.statusLabel}
                                </Badge>
                            </li>
                        ))}
                    </ul>
                    <div className="flex items-start gap-2.5 rounded-xl border border-dashed border-border bg-surface-muted/30 p-3.5 text-xs text-muted-foreground">
                        <History
                            className="mt-0.5 h-4 w-4 shrink-0"
                            strokeWidth={ICON_STROKE}
                            aria-hidden="true"
                        />
                        <span>
                            No previous target changes yet. Your original target
                            has remained unchanged since this habit started.
                        </span>
                    </div>
                </div>
            ) : (
                <ul className="divide-y divide-border rounded-xl border border-border">
                    {timeline.map((row) => (
                        <li
                            key={`${row.statusLabel}-${row.id}`}
                            className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
                        >
                            <div className="space-y-0.5">
                                <p className="text-sm font-semibold tabular-nums text-foreground">
                                    {formatDecimalString(row.target.amount)}{' '}
                                    {unit} ·{' '}
                                    {formatFrequencyLabel(row.target.period)}
                                </p>
                                <p className="text-xs text-muted-foreground">
                                    {formatTargetValidityRange(
                                        row.target.effective_from,
                                        row.target.effective_until,
                                        timezone,
                                    )}
                                </p>
                            </div>
                            <Badge variant={row.badgeVariant}>
                                {row.statusLabel}
                            </Badge>
                        </li>
                    ))}
                </ul>
            )}
        </Card>
    );
}
