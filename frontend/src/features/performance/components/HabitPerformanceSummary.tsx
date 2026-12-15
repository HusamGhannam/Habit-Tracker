import { Archive, CheckCircle2, Info, TrendingUp } from 'lucide-react';
import { ProgressBar } from '@/components/habits/ProgressBar';
import { Card } from '@/components/ui/Card';
import type { Habit, HabitSummary } from '@/features/habits/types/habit.types';
import { useTheme } from '@/hooks/useTheme';
import { getHabitCardTheme } from '@/lib/color/habit-color';
import {
    formatHalfOpenPeriodRange,
    formatIneligibilityReason,
} from '@/lib/format/dates';
import {
    formatDecimalString,
    formatFrequencyLabel,
    formatPercentage,
    formatProgressStatusLabel,
} from '@/lib/format/numbers';
import { ICON_STROKE } from '@/lib/icons/habit-icons';

export interface HabitPerformanceSummaryProps {
    habit: Habit;
    summary: HabitSummary;
    currentPeriodDetails?: {
        ineligibility_reasons: readonly string[];
    } | null;
    timezone: string;
}

export function HabitPerformanceSummary({
    habit,
    summary,
    currentPeriodDetails,
    timezone,
}: HabitPerformanceSummaryProps) {
    const { isDark } = useTheme();
    const isArchived = habit.status === 'archived';
    const progress = summary.progress;
    const period = summary.period;
    const percentage = progress?.percentage ?? 0;
    const cardTheme = getHabitCardTheme(habit.color, percentage, isDark);

    if (isArchived || !progress || !period) {
        return (
            <Card className="space-y-3 p-5 sm:p-6">
                <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border bg-surface-muted text-muted-foreground">
                        <Archive
                            className="h-5 w-5"
                            strokeWidth={ICON_STROKE}
                            aria-hidden="true"
                        />
                    </div>
                    <div className="space-y-1">
                        <h2 className="text-base font-semibold text-foreground">
                            Current period paused
                        </h2>
                        <p className="text-sm leading-relaxed text-muted-foreground">
                            This habit is archived, so no active tracking period
                            is running. Your past entries, longest streaks, and
                            lifetime effort remain preserved.
                        </p>
                    </div>
                </div>
            </Card>
        );
    }

    const amountText = formatDecimalString(progress.amount);
    const targetText = formatDecimalString(progress.target);
    const remainingText = formatDecimalString(progress.remaining);
    const percentageText = formatPercentage(progress.percentage);
    const frequencyLabel = formatFrequencyLabel(period.type);
    const statusLabel = formatProgressStatusLabel(progress.status);
    const periodRangeLabel = formatHalfOpenPeriodRange(
        period.starts_at,
        period.ends_at,
        period.type,
        timezone,
    );

    const remainingSummary =
        progress.status === 'exceeded'
            ? 'Target exceeded for this period'
            : progress.status === 'completed'
              ? 'Target achieved for this period'
              : progress.status === 'not_started'
                ? `${targetText} ${habit.unit} remaining`
                : `${remainingText} ${habit.unit} remaining`;

    const reasons = currentPeriodDetails?.ineligibility_reasons ?? [];

    return (
        <section
            aria-label="Current period performance"
            className="space-y-4 rounded-2xl border p-5 transition-[background-color,border-color] duration-200 sm:p-6"
            style={{
                backgroundColor: cardTheme.surfaceBg,
                borderColor: cardTheme.borderColor,
                color: cardTheme.foreground,
            }}
        >
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                    <p
                        className="text-xs font-medium"
                        style={{ color: cardTheme.mutedForeground }}
                    >
                        {frequencyLabel} period · {periodRangeLabel}
                    </p>
                    <p className="text-2xl font-semibold tracking-tight tabular-nums sm:text-3xl">
                        {amountText}{' '}
                        <span
                            className="text-base font-medium sm:text-lg"
                            style={{ color: cardTheme.mutedForeground }}
                        >
                            / {targetText} {habit.unit}
                        </span>
                    </p>
                </div>

                <div className="text-right">
                    <div className="inline-flex items-center gap-1.5 text-2xl font-semibold tabular-nums sm:text-3xl">
                        {progress.status === 'completed' ? (
                            <CheckCircle2
                                className="h-5 w-5 shrink-0"
                                strokeWidth={ICON_STROKE}
                                aria-hidden="true"
                            />
                        ) : progress.status === 'exceeded' ? (
                            <TrendingUp
                                className="h-5 w-5 shrink-0"
                                strokeWidth={ICON_STROKE}
                                aria-hidden="true"
                            />
                        ) : null}
                        <span>{percentageText}</span>
                    </div>
                    <p
                        className="text-xs font-medium"
                        style={{ color: cardTheme.mutedForeground }}
                    >
                        {statusLabel}
                    </p>
                </div>
            </div>

            <ProgressBar
                percentage={progress.percentage}
                label={`${habit.name} current period progress`}
                trackColor={cardTheme.trackBg}
                fillColor={cardTheme.trackFill}
            />

            <div
                className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium tabular-nums"
                style={{ color: cardTheme.mutedForeground }}
            >
                <span>{remainingSummary}</span>
                <span>
                    {period.state === 'ongoing'
                        ? 'Ongoing period'
                        : 'Finished period'}
                </span>
            </div>

            {!period.eligible ? (
                <div
                    role="note"
                    className="flex items-start gap-2.5 border-t pt-3 text-xs leading-relaxed"
                    style={{
                        borderColor: cardTheme.borderColor,
                        color: cardTheme.mutedForeground,
                    }}
                >
                    <Info
                        className="mt-0.5 h-4 w-4 shrink-0"
                        strokeWidth={ICON_STROKE}
                        aria-hidden="true"
                    />
                    <div className="space-y-0.5">
                        <p
                            className="font-semibold"
                            style={{ color: cardTheme.foreground }}
                        >
                            Partial period · excluded from streaks and rates
                        </p>
                        <p>
                            {reasons.length > 0
                                ? reasons
                                      .map(formatIneligibilityReason)
                                      .join(' ')
                                : 'Effort logged now still counts toward your total progress without breaking or starting a streak.'}
                        </p>
                    </div>
                </div>
            ) : null}
        </section>
    );
}
