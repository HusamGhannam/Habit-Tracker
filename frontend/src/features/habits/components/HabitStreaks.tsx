import { Flame, Info, Trophy } from 'lucide-react';
import type {
    HabitPeriodData,
    HabitStreakData,
} from '@/features/dashboard/types/dashboard.types';
import type { HabitCardTheme } from '@/lib/color/habit-color';
import { formatStreakStateLabel } from '@/lib/format/numbers';
import { ICON_STROKE } from '@/lib/icons/habit-icons';

export interface HabitStreaksProps {
    streaks: HabitStreakData | null;
    period: HabitPeriodData;
    cardTheme: HabitCardTheme;
}

function formatStreakLength(
    count: number,
    unit: 'days' | 'weeks' | 'months',
): string {
    if (count === 1) {
        return `1 ${unit.slice(0, -1)}`;
    }
    return `${count} ${unit}`;
}

export function HabitStreaks({
    streaks,
    period,
    cardTheme,
}: HabitStreaksProps) {
    const isIneligiblePeriod = period !== null && !period.eligible;

    if (
        isIneligiblePeriod ||
        !streaks ||
        (streaks.state === null && streaks.perfect_state === null)
    ) {
        return (
            <div
                className="flex items-center gap-1.5 border-t pt-3 text-xs font-medium"
                style={{
                    borderColor: cardTheme.borderColor,
                    color: cardTheme.mutedForeground,
                }}
                title="Initial or transitioning partial periods record effort without counting toward or breaking streaks."
            >
                <Info className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Partial period · not counted in streaks</span>
            </div>
        );
    }

    const participationState = formatStreakStateLabel(streaks.state);
    const perfectState = formatStreakStateLabel(streaks.perfect_state);

    return (
        <div
            className="grid grid-cols-2 gap-3 border-t pt-3 text-xs"
            style={{ borderColor: cardTheme.borderColor }}
        >
            <div
                className="min-w-0 space-y-0.5"
                title="Participation streak: consecutive eligible periods with any recorded effort."
            >
                <div className="flex items-center gap-1.5 font-medium">
                    <Flame
                        className="h-3.5 w-3.5 shrink-0"
                        strokeWidth={ICON_STROKE}
                        aria-hidden="true"
                    />
                    <span className="truncate">
                        Streak{' '}
                        <span className="tabular-nums font-semibold">
                            {formatStreakLength(streaks.streak, streaks.unit)}
                        </span>
                    </span>
                </div>
                <p
                    className="truncate pl-5 text-[11px]"
                    style={{ color: cardTheme.mutedForeground }}
                >
                    {participationState}
                    {streaks.provisional && streaks.state === 'secured'
                        ? ' · Provisional'
                        : ''}
                </p>
            </div>

            <div
                className="min-w-0 space-y-0.5"
                title="Perfect streak: consecutive eligible periods where the full target was achieved."
            >
                <div className="flex items-center gap-1.5 font-medium">
                    <Trophy
                        className="h-3.5 w-3.5 shrink-0"
                        strokeWidth={ICON_STROKE}
                        aria-hidden="true"
                    />
                    <span className="truncate">
                        Perfect{' '}
                        <span className="tabular-nums font-semibold">
                            {formatStreakLength(
                                streaks.perfect_streak,
                                streaks.unit,
                            )}
                        </span>
                    </span>
                </div>
                <p
                    className="truncate pl-5 text-[11px]"
                    style={{ color: cardTheme.mutedForeground }}
                >
                    {perfectState}
                    {streaks.provisional && streaks.perfect_state === 'secured'
                        ? ' · Provisional'
                        : ''}
                </p>
            </div>
        </div>
    );
}
