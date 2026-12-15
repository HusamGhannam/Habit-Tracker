import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ProgressBar } from '@/components/ui/ProgressBar';
import type { Period } from '@/features/habits/types/habit.types';
import { PeriodEligibilityNotice } from '@/features/performance/components/PeriodEligibilityNotice';
import {
    formatPeriodOutcomeLabel,
    resolvePeriodOutcome,
} from '@/features/performance/hooks/usePeriodHistory';
import { useTheme } from '@/hooks/useTheme';
import { getHabitCardTheme } from '@/lib/color/habit-color';
import { formatHalfOpenPeriodRange } from '@/lib/format/dates';
import {
    formatDecimalString,
    formatFrequencyLabel,
    formatPercentage,
} from '@/lib/format/numbers';
import { ICON_STROKE } from '@/lib/icons/habit-icons';

export interface PeriodHistoryCardProps {
    period: Period;
    unit: string;
    color: string;
    timezone: string;
    transitionNote?: string | null;
    onViewActivities: (period: Period) => void;
}

export function PeriodHistoryCard({
    period,
    unit,
    color,
    timezone,
    transitionNote = null,
    onViewActivities,
}: PeriodHistoryCardProps) {
    const { isDark } = useTheme();
    const outcome = resolvePeriodOutcome(period);
    const outcomeLabel = formatPeriodOutcomeLabel(outcome);
    const stateLabel = period.state === 'ongoing' ? 'Ongoing' : 'Finished';
    const eligibilityLabel = period.eligible
        ? 'Counted in streaks'
        : 'Not counted in streaks';

    const rangeLabel = formatHalfOpenPeriodRange(
        period.starts_at,
        period.ends_at,
        period.period,
        timezone,
    );

    const cardTheme = getHabitCardTheme(color, period.percentage, isDark);

    const outcomeColorClass = (() => {
        switch (outcome) {
            case 'exceeded':
            case 'completed':
                return 'text-success';
            case 'missed':
                return 'text-destructive';
            case 'in_progress':
                return 'text-primary';
            case 'no_activity':
                return 'text-muted-foreground';
        }
    })();

    return (
        <Card className="space-y-3 p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                        <h3 className="text-base font-semibold text-foreground">
                            {rangeLabel}
                        </h3>
                        <span className="text-xs font-medium text-muted-foreground">
                            {formatFrequencyLabel(period.period)} · Target{' '}
                            <span className="tabular-nums text-foreground">
                                {formatDecimalString(period.target)} {unit}
                            </span>
                        </span>
                    </div>

                    <p className="text-xs text-muted-foreground">
                        {`${stateLabel} · ${eligibilityLabel}`}
                    </p>
                </div>

                <div className="text-right">
                    <p className={`text-sm font-semibold ${outcomeColorClass}`}>
                        {outcomeLabel}
                    </p>
                    <p className="text-xs font-semibold tabular-nums text-foreground">
                        {formatPercentage(period.percentage)}
                    </p>
                </div>
            </div>

            {transitionNote ? (
                <p className="border-l-2 border-primary/50 pl-3 text-xs font-medium text-muted-foreground">
                    {transitionNote}
                </p>
            ) : null}

            <div className="space-y-2">
                <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm tabular-nums">
                    <span className="font-semibold text-foreground">
                        {formatDecimalString(period.amount)} /{' '}
                        {formatDecimalString(period.target)} {unit}
                    </span>
                    {period.percentage > 100 ? (
                        <span className="text-xs font-medium text-success">
                            +{formatPercentage(period.percentage - 100)} above
                            target
                        </span>
                    ) : null}
                </div>

                <ProgressBar
                    percentage={period.percentage}
                    label={`${rangeLabel} completion`}
                    trackColor={cardTheme.trackBg}
                    fillColor={cardTheme.trackFill}
                />
            </div>

            {!period.eligible || period.ineligibility_reasons.length > 0 ? (
                <PeriodEligibilityNotice
                    reasons={period.ineligibility_reasons}
                />
            ) : null}

            <div className="flex justify-end border-t border-border pt-2.5">
                <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => onViewActivities(period)}
                >
                    <span>View activities</span>
                    <ArrowRight
                        className="h-3.5 w-3.5 shrink-0"
                        strokeWidth={ICON_STROKE}
                        aria-hidden="true"
                    />
                </Button>
            </div>
        </Card>
    );
}
