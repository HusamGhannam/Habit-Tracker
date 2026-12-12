import { Award } from 'lucide-react';
import type {
    StreakUnit,
    StreakVisualState,
} from '@/components/habits/StreakIndicator';
import { cn } from '@/lib/utils/cn';

export interface PerfectStreakIndicatorProps {
    count: number | null;
    unit: StreakUnit;
    state: StreakVisualState;
    className?: string;
}

const stateCopy: Record<Exclude<StreakVisualState, null>, string> = {
    secured: 'Perfect',
    pending: 'At target pace',
    broken: 'Reset',
};

const stateClasses: Record<Exclude<StreakVisualState, null>, string> = {
    secured: 'border-selected-border bg-selected text-selected-foreground',
    pending: 'border-info-border bg-info-bg text-info-foreground',
    broken: 'border-border bg-surface-muted text-muted-foreground',
};

function formatUnit(count: number, unit: StreakUnit): string {
    return `${count} ${unit}${count === 1 ? '' : 's'}`;
}

export function PerfectStreakIndicator({
    count,
    unit,
    state,
    className,
}: PerfectStreakIndicatorProps) {
    if (state === null || count === null) {
        return (
            <span
                className={cn(
                    'inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface-muted px-2.5 py-1 text-xs font-medium text-muted-foreground',
                    className,
                )}
            >
                <Award className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>No perfect streak</span>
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
            <Award className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="tabular-nums font-semibold">
                {formatUnit(count, unit)}
            </span>
            <span aria-hidden="true">·</span>
            <span>{stateCopy[state]}</span>
        </span>
    );
}
