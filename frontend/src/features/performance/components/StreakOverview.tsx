import { Flame, Info, Trophy } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import type {
    Period,
    StreakCurrent,
} from '@/features/habits/types/habit.types';
import { formatStreakStateLabel } from '@/lib/format/numbers';
import { ICON_STROKE } from '@/lib/icons/habit-icons';

export interface StreakOverviewProps {
    streaks: StreakCurrent | null;
    period:
        | Pick<Period, 'eligible' | 'state'>
        | { eligible: boolean; state: 'ongoing' | 'finished' }
        | null;
    isArchived?: boolean;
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

export function StreakOverview({
    streaks,
    period,
    isArchived = false,
}: StreakOverviewProps) {
    if (isArchived) {
        return (
            <Card className="space-y-2 p-5">
                <h2 className="text-base font-semibold text-foreground">
                    Current streaks
                </h2>
                <p className="text-sm text-muted-foreground">
                    Active streaks are paused while this habit is archived. Your
                    all-time personal bests are preserved below.
                </p>
            </Card>
        );
    }

    const isIneligible = period !== null && !period.eligible;

    if (
        isIneligible ||
        !streaks ||
        (streaks.state === null && streaks.perfect_state === null)
    ) {
        return (
            <Card className="space-y-3 p-5">
                <div className="space-y-1">
                    <h2 className="text-base font-semibold text-foreground">
                        Current streaks
                    </h2>
                    <p className="text-sm text-muted-foreground">
                        Streaks evaluate full, eligible tracking periods.
                    </p>
                </div>
                <div className="flex items-start gap-2.5 rounded-xl border border-border bg-surface-muted/50 p-3.5 text-sm text-muted-foreground">
                    <Info
                        className="mt-0.5 h-4 w-4 shrink-0"
                        strokeWidth={ICON_STROKE}
                        aria-hidden="true"
                    />
                    <span>
                        {isIneligible
                            ? 'Not applicable during the current partial period. Your progress still counts toward lifetime effort.'
                            : 'Complete at least one eligible period to establish a streak.'}
                    </span>
                </div>
            </Card>
        );
    }

    const participationState = formatStreakStateLabel(streaks.state);
    const perfectState = formatStreakStateLabel(streaks.perfect_state);

    return (
        <Card className="space-y-4 p-5">
            <div className="space-y-1">
                <h2 className="text-base font-semibold text-foreground">
                    Current streaks
                </h2>
                <p className="text-xs leading-relaxed text-muted-foreground">
                    Participation rewards showing up with any logged effort;
                    perfect rewards reaching 100% of your target.
                </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5 rounded-xl border border-border bg-surface-muted/45 p-4">
                    <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                        <Flame
                            className="h-4 w-4 text-primary"
                            strokeWidth={ICON_STROKE}
                            aria-hidden="true"
                        />
                        <span>Participation streak</span>
                    </div>
                    <p className="text-xl font-semibold tabular-nums text-foreground">
                        {formatStreakLength(streaks.streak, streaks.unit)}
                    </p>
                    <p className="text-xs text-muted-foreground">
                        {participationState}
                        {streaks.provisional && streaks.state === 'secured'
                            ? ' · Provisional until period closes'
                            : ''}
                    </p>
                </div>

                <div className="space-y-1.5 rounded-xl border border-border bg-surface-muted/45 p-4">
                    <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                        <Trophy
                            className="h-4 w-4 text-primary"
                            strokeWidth={ICON_STROKE}
                            aria-hidden="true"
                        />
                        <span>Perfect streak</span>
                    </div>
                    <p className="text-xl font-semibold tabular-nums text-foreground">
                        {formatStreakLength(
                            streaks.perfect_streak,
                            streaks.unit,
                        )}
                    </p>
                    <p className="text-xs text-muted-foreground">
                        {perfectState}
                        {streaks.provisional &&
                        streaks.perfect_state === 'secured'
                            ? ' · Provisional until period closes'
                            : ''}
                    </p>
                </div>
            </div>
        </Card>
    );
}
