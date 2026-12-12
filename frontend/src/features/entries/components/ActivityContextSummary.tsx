import type { QuickLogHabitTargetContext } from '@/features/entries/types/entry.types';
import type { TimestampMode } from '@/features/entries/schemas/activityForm.schema';
import type { Target } from '@/features/habits/types/habit.types';
import { useTheme } from '@/hooks/useTheme';
import { getHabitCardTheme } from '@/lib/color/habit-color';
import { formatHalfOpenPeriodRange, formatShortDate } from '@/lib/format/dates';
import {
    formatDecimalString,
    formatFrequencyLabel,
    formatPercentage,
    formatProgressStatusLabel,
} from '@/lib/format/numbers';
import { getHabitIcon, ICON_STROKE } from '@/lib/icons/habit-icons';
import { compareDecimalStrings } from '@/lib/measurement/units';

export interface ActivityContextSummaryProps {
    habit: QuickLogHabitTargetContext;
    timezone: string;
    timestampMode: TimestampMode;
    selectedPerformedAtIso: string | null;
    applicableTarget: Target | null;
    isLoadingHistoricalTarget?: boolean;
    isInsideCurrentPeriod: boolean;
}

export function ActivityContextSummary({
    habit,
    timezone,
    timestampMode,
    selectedPerformedAtIso,
    applicableTarget,
    isLoadingHistoricalTarget = false,
    isInsideCurrentPeriod,
}: ActivityContextSummaryProps) {
    const { isDark } = useTheme();
    const progressPct = habit.progress?.percentage ?? 0;
    const visualBarPct = Math.min(100, Math.max(0, progressPct));
    const theme = getHabitCardTheme(habit.color, progressPct, isDark);
    const HabitIcon = getHabitIcon(habit.icon);

    const remainingPositive =
        habit.progress &&
        compareDecimalStrings(habit.progress.remaining, '0') === 1;

    const currentTarget = habit.target;
    const isOverachieved =
        habit.progress?.status === 'exceeded' || progressPct > 100;

    return (
        <section
            aria-label="Habit activity context"
            className="space-y-3 rounded-2xl border p-4"
            style={{
                backgroundColor: theme.surfaceBg,
                borderColor: theme.borderColor,
            }}
        >
            <div className="flex items-start gap-3">
                <span
                    aria-hidden="true"
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border"
                    style={{
                        backgroundColor: theme.iconBg,
                        color: theme.iconColor,
                        borderColor: theme.borderColor,
                    }}
                >
                    <HabitIcon className="h-5 w-5" strokeWidth={ICON_STROKE} />
                </span>

                <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <h3
                            className="truncate text-base font-semibold"
                            style={{ color: theme.foreground }}
                        >
                            {habit.name}
                        </h3>
                        {habit.progress ? (
                            <span
                                className="text-sm font-semibold tabular-nums"
                                style={{ color: theme.foreground }}
                            >
                                {formatPercentage(progressPct)}
                            </span>
                        ) : null}
                    </div>

                    {habit.progress ? (
                        <div className="space-y-1.5">
                            <p
                                className="text-xs font-medium tabular-nums"
                                style={{ color: theme.mutedForeground }}
                            >
                                <span>
                                    {formatDecimalString(habit.progress.amount)}{' '}
                                    /{' '}
                                    {formatDecimalString(habit.progress.target)}{' '}
                                    {habit.unit}
                                </span>
                                <span aria-hidden="true"> · </span>
                                <span>
                                    {formatProgressStatusLabel(
                                        habit.progress.status,
                                    )}
                                </span>
                                {remainingPositive ? (
                                    <>
                                        <span aria-hidden="true"> · </span>
                                        <span>
                                            {formatDecimalString(
                                                habit.progress.remaining,
                                            )}{' '}
                                            {habit.unit} remaining
                                        </span>
                                    </>
                                ) : isOverachieved ? (
                                    <>
                                        <span aria-hidden="true"> · </span>
                                        <span>
                                            Target achieved — any extra counts
                                        </span>
                                    </>
                                ) : null}
                            </p>

                            <div
                                role="progressbar"
                                aria-label={`${habit.name} current progress`}
                                aria-valuemin={0}
                                aria-valuemax={100}
                                aria-valuenow={Math.round(visualBarPct)}
                                aria-valuetext={`${formatPercentage(progressPct)} complete`}
                                className="h-2 w-full overflow-hidden rounded-full"
                                style={{ backgroundColor: theme.trackBg }}
                            >
                                <div
                                    className="h-full rounded-full transition-[width] duration-200"
                                    style={{
                                        width: `${visualBarPct}%`,
                                        backgroundColor: theme.trackFill,
                                    }}
                                />
                            </div>
                        </div>
                    ) : currentTarget ? (
                        <p
                            className="text-xs"
                            style={{ color: theme.mutedForeground }}
                        >
                            {formatFrequencyLabel(currentTarget.period)} ·{' '}
                            {formatDecimalString(currentTarget.amount)}{' '}
                            {habit.unit}
                        </p>
                    ) : null}
                </div>
            </div>

            {timestampMode === 'now' && habit.period ? (
                <p className="text-xs" style={{ color: theme.mutedForeground }}>
                    Current {habit.period.type} window:{' '}
                    {formatHalfOpenPeriodRange(
                        habit.period.starts_at,
                        habit.period.ends_at,
                        habit.period.type,
                        timezone,
                    )}
                </p>
            ) : timestampMode === 'earlier' ? (
                <div
                    className="border-t pt-2.5 text-xs"
                    style={{
                        borderColor: theme.borderColor,
                        color: theme.mutedForeground,
                    }}
                >
                    {isInsideCurrentPeriod ? (
                        <p>
                            Selected time falls inside your current{' '}
                            {habit.period?.type ?? 'tracking'} period and will
                            update active progress.
                        </p>
                    ) : (
                        <p>
                            Past-period entry: recorded in your activity log and
                            historical analytics without changing today’s
                            current progress card.
                        </p>
                    )}

                    {isLoadingHistoricalTarget ? (
                        <p className="mt-1">
                            Checking historical target for that date...
                        </p>
                    ) : applicableTarget && selectedPerformedAtIso ? (
                        <p className="mt-1 tabular-nums">
                            Applicable target on{' '}
                            {formatShortDate(
                                selectedPerformedAtIso,
                                timezone,
                                true,
                            )}
                            :{' '}
                            <span
                                className="font-medium"
                                style={{ color: theme.foreground }}
                            >
                                {formatDecimalString(applicableTarget.amount)}{' '}
                                {habit.unit} (
                                {formatFrequencyLabel(
                                    applicableTarget.period,
                                ).toLowerCase()}
                                )
                            </span>
                        </p>
                    ) : null}
                </div>
            ) : null}
        </section>
    );
}
