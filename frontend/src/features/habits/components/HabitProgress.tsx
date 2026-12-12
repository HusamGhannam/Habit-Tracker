import { CheckCircle2, TrendingUp } from 'lucide-react';
import { ProgressBar } from '@/components/habits/ProgressBar';
import type { HabitProgressData } from '@/features/dashboard/types/dashboard.types';
import type { HabitCardTheme } from '@/lib/color/habit-color';
import { formatDecimalString, formatPercentage } from '@/lib/format/numbers';
import { ICON_STROKE } from '@/lib/icons/habit-icons';

export interface HabitProgressProps {
    habitName: string;
    unit: string;
    progress: HabitProgressData | null;
    cardTheme: HabitCardTheme;
}

function getStatusLine(
    progress: HabitProgressData,
    unit: string,
): { label: string; kind: 'completed' | 'exceeded' | 'active' } {
    if (progress.status === 'exceeded') {
        return { label: 'Exceeded target', kind: 'exceeded' };
    }
    if (progress.status === 'completed') {
        return { label: 'Target achieved', kind: 'completed' };
    }
    if (progress.status === 'not_started') {
        return {
            label: `${formatDecimalString(progress.target)} ${unit} remaining`,
            kind: 'active',
        };
    }
    return {
        label: `${formatDecimalString(progress.remaining)} ${unit} remaining`,
        kind: 'active',
    };
}

export function HabitProgress({
    habitName,
    unit,
    progress,
    cardTheme,
}: HabitProgressProps) {
    if (!progress) {
        return (
            <p
                className="text-xs font-medium"
                style={{ color: cardTheme.mutedForeground }}
            >
                No active target period
            </p>
        );
    }

    const amountText = formatDecimalString(progress.amount);
    const targetText = formatDecimalString(progress.target);
    const percentageText = formatPercentage(progress.percentage);
    const statusLine = getStatusLine(progress, unit);

    return (
        <div className="space-y-2.5">
            <div className="flex items-baseline justify-between gap-3">
                <p className="text-sm font-medium tabular-nums">
                    <span className="text-base font-semibold">
                        {amountText}
                    </span>{' '}
                    <span style={{ color: cardTheme.mutedForeground }}>
                        / {targetText} {unit}
                    </span>
                </p>

                <span className="inline-flex items-center gap-1 text-base font-semibold tabular-nums">
                    {statusLine.kind === 'completed' ? (
                        <CheckCircle2
                            className="h-4 w-4 shrink-0"
                            strokeWidth={ICON_STROKE}
                            aria-hidden="true"
                        />
                    ) : statusLine.kind === 'exceeded' ? (
                        <TrendingUp
                            className="h-4 w-4 shrink-0"
                            strokeWidth={ICON_STROKE}
                            aria-hidden="true"
                        />
                    ) : null}
                    <span>{percentageText}</span>
                </span>
            </div>

            <ProgressBar
                percentage={progress.percentage}
                label={`${habitName} progress`}
                trackColor={cardTheme.trackBg}
                fillColor={cardTheme.trackFill}
            />

            <p
                className="text-xs font-medium tabular-nums"
                style={{ color: cardTheme.mutedForeground }}
            >
                {statusLine.label}
            </p>
        </div>
    );
}
