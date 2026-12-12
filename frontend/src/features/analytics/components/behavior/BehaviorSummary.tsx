import { buildBehaviorSummary } from '@/features/analytics/lib/analyticsPresentation';
import type { Behavior } from '@/features/analytics/types/analytics.types';

export interface BehaviorSummaryProps {
    behavior: Behavior | null | undefined;
    timezone: string;
}

export function BehaviorSummary({ behavior, timezone }: BehaviorSummaryProps) {
    const summary = buildBehaviorSummary(behavior, timezone);

    return (
        <div className="grid gap-3 rounded-xl border border-border bg-surface-muted/35 p-4 text-xs sm:grid-cols-2">
            <div className="space-y-1">
                <p className="font-medium text-muted-foreground">
                    Weekday concentration
                </p>
                <p className="font-semibold text-foreground">
                    {summary.headlineWeekdayText}
                </p>
                {summary.totalEntries > 0 ? (
                    <p className="tabular-nums text-muted-foreground">
                        Active on {summary.activeWeekdaysCount} of 7 weekdays ·{' '}
                        {summary.totalEntries}{' '}
                        {summary.totalEntries === 1 ? 'entry' : 'entries'} total
                    </p>
                ) : null}
            </div>

            <div className="space-y-1">
                <p className="font-medium text-muted-foreground">
                    Time-of-day concentration
                </p>
                <p className="font-semibold text-foreground">
                    {summary.headlineHourText}
                </p>
                <p className="text-muted-foreground">
                    Evaluated in historical tracking timezone (
                    {summary.timezone}
                    ).
                </p>
            </div>
        </div>
    );
}
