import { Flame } from 'lucide-react';
import { cn } from '@/lib/utils/cn';

export type StreakVisualState = 'secured' | 'pending' | 'broken' | null;
export type StreakUnit = 'day' | 'week' | 'month';

export interface StreakIndicatorProps {
    count: number | null;
    unit: StreakUnit;
    state: StreakVisualState;
    className?: string;
}

const stateCopy: Record<Exclude<StreakVisualState, null>, string> = {
    secured: 'Secured',
    pending: 'In progress',
    broken: 'Reset',
};

const stateClasses: Record<Exclude<StreakVisualState, null>, string> = {
    secured: 'border-success-border bg-success-bg text-success-foreground',
    pending: 'border-warning-border bg-warning-bg text-warning-foreground',
    broken: 'border-border bg-surface-muted text-muted-foreground',
};

function formatUnit(count: number, unit: StreakUnit): string {
    return `${count} ${unit}${count === 1 ? '' : 's'}`;
}

export function StreakIndicator({
    count,
    unit,
    state,
    className,
}: StreakIndicatorProps) {
    if (state === null || count === null) {
        return (
            <span
                className={cn(
                    'inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface-muted px-2.5 py-1 text-xs font-medium text-muted-foreground',
                    className,
                )}
            >
                <Flame className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>No streak yet</span>
            </span>
        );
    }

    return (
        <span
            className={cn(
                'inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium',
                stateClasses[state],
                className,
            )}
        >
            <Flame className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="tabular-nums font-semibold">
                {formatUnit(count, unit)}
            </span>
            <span aria-hidden="true">·</span>
            <span>{stateCopy[state]}</span>
        </span>
    );
}
