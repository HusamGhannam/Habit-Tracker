import { BarChart3, HelpCircle, Plus } from 'lucide-react';
import { Link } from 'react-router';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { Button, buttonVariants } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { Tooltip } from '@/components/ui/Tooltip';
import {
    formatAnalyticsRate,
    formatCountDelta,
    formatPercentagePointDelta,
    getDeltaTone,
} from '@/features/analytics/lib/analyticsFormatting';
import type {
    Comparison,
    HabitMetrics,
    Metrics,
} from '@/features/analytics/types/analytics.types';
import { normalizeApiError } from '@/lib/api/errors';
import { formatDecimalString } from '@/lib/format/numbers';
import { ICON_STROKE } from '@/lib/icons/habit-icons';
import { cn } from '@/lib/utils/cn';

export interface AnalyticsOverviewSectionProps {
    mode: 'overview' | 'habit';
    overview?: Metrics | null;
    habitMetrics?: HabitMetrics | null;
    comparison?: Comparison | null;
    isLoading: boolean;
    isError: boolean;
    error: unknown;
    onRetry: () => void;
    onResetFilters?: () => void;
    hasCustomFilters?: boolean;
}

function DeltaReadout({
    label,
    tone,
}: {
    label: string;
    tone: 'positive' | 'negative' | 'neutral';
}) {
    return (
        <p className="text-xs tabular-nums text-muted-foreground">
            <span
                className={cn(
                    'font-semibold',
                    tone === 'positive' && 'text-success',
                    tone === 'negative' && 'text-destructive',
                    tone === 'neutral' && 'text-muted-foreground',
                )}
            >
                {label}
            </span>{' '}
            <span>vs previous period</span>
        </p>
    );
}

function MetricTooltipButton({
    label,
    explanation,
}: {
    label: string;
    explanation: string;
}) {
    return (
        <Tooltip content={explanation}>
            <button
                type="button"
                aria-label={`Explain ${label}`}
                className="inline-flex h-6 w-6 cursor-help items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-surface-hover hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
                <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
        </Tooltip>
    );
}

export function AnalyticsOverviewSection({
    mode,
    overview,
    habitMetrics,
    comparison,
    isLoading,
    isError,
    error,
    onRetry,
    onResetFilters,
    hasCustomFilters = false,
}: AnalyticsOverviewSectionProps) {
    if (isLoading && !overview && !habitMetrics) {
        return (
            <div
                aria-label="Loading analytics summary"
                aria-busy="true"
                className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
            >
                {Array.from({ length: 4 }, (_, index) => (
                    <Skeleton key={index} className="h-32 rounded-2xl" />
                ))}
            </div>
        );
    }

    if (isError) {
        const normalized = normalizeApiError(error);
        return (
            <ErrorState
                title="Couldn’t load analytics overview"
                description={normalized.message}
                action={
                    <Button variant="outline" size="sm" onClick={onRetry}>
                        Try again
                    </Button>
                }
            />
        );
    }

    if (mode === 'overview' && overview && overview.habits_analyzed === 0) {
        return (
            <EmptyState
                icon={
                    <BarChart3
                        className="h-6 w-6"
                        strokeWidth={ICON_STROKE}
                        aria-hidden="true"
                    />
                }
                title={
                    hasCustomFilters
                        ? 'No habits match these filters'
                        : 'No analytics available yet'
                }
                description={
                    hasCustomFilters
                        ? 'Try including archived habits or switching back to all habits.'
                        : 'Create your first habit and log your daily actions to see consistency and trends.'
                }
                action={
                    hasCustomFilters && onResetFilters ? (
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={onResetFilters}
                        >
                            Reset filters
                        </Button>
                    ) : (
                        <Link
                            to="/habits/new"
                            className={cn(
                                buttonVariants({
                                    variant: 'primary',
                                    size: 'md',
                                }),
                                'no-underline',
                            )}
                        >
                            <Plus
                                className="h-4 w-4 shrink-0"
                                strokeWidth={ICON_STROKE}
                                aria-hidden="true"
                            />
                            <span>Create your first habit</span>
                        </Link>
                    )
                }
            />
        );
    }

    const participationRate =
        mode === 'overview'
            ? (overview?.participation_rate ?? null)
            : (habitMetrics?.participation_rate ?? null);
    const completionRate =
        mode === 'overview'
            ? (overview?.completion_rate ?? null)
            : (habitMetrics?.completion_rate ?? null);
    const avgNormalized =
        mode === 'overview'
            ? (overview?.average_normalized_progress ?? null)
            : (habitMetrics?.average_normalized_progress ?? null);
    const totalEntries =
        mode === 'overview'
            ? (overview?.total_entries ?? 0)
            : (habitMetrics?.total_entries ?? 0);

    const targetsAchieved =
        mode === 'overview'
            ? (overview?.targets_achieved ?? 0)
            : (habitMetrics?.completed_periods ?? 0);

    const participationDelta =
        comparison?.participation_rate.change_percentage_points ?? null;
    const completionDelta =
        comparison?.completion_rate.change_percentage_points ?? null;
    const avgNormalizedDelta =
        comparison?.average_normalized_progress.change_percentage_points ??
        null;
    const entriesDelta = comparison?.total_entries.change ?? null;

    return (
        <div className="space-y-3">
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <Card className="flex flex-col justify-between gap-2 p-5">
                    <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-muted-foreground">
                            Participation rate
                        </span>
                        <MetricTooltipButton
                            label="Participation rate"
                            explanation="Share of eligible finished periods with at least one logged entry. Equal weight per habit with finished periods."
                        />
                    </div>
                    <p
                        className={cn(
                            'font-semibold tabular-nums tracking-tight',
                            participationRate === null
                                ? 'text-lg text-muted-foreground'
                                : 'text-2xl text-foreground sm:text-3xl',
                        )}
                    >
                        {formatAnalyticsRate(participationRate)}
                    </p>
                    <DeltaReadout
                        label={formatPercentagePointDelta(participationDelta)}
                        tone={getDeltaTone(participationDelta)}
                    />
                </Card>

                <Card className="flex flex-col justify-between gap-2 p-5">
                    <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-muted-foreground">
                            Completion rate
                        </span>
                        <MetricTooltipButton
                            label="Completion rate"
                            explanation="Share of eligible finished periods where the full target was reached or exceeded."
                        />
                    </div>
                    <p
                        className={cn(
                            'font-semibold tabular-nums tracking-tight',
                            completionRate === null
                                ? 'text-lg text-muted-foreground'
                                : 'text-2xl text-foreground sm:text-3xl',
                        )}
                    >
                        {formatAnalyticsRate(completionRate)}
                    </p>
                    <DeltaReadout
                        label={formatPercentagePointDelta(completionDelta)}
                        tone={getDeltaTone(completionDelta)}
                    />
                </Card>

                <Card className="flex flex-col justify-between gap-2 p-5">
                    <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-muted-foreground">
                            Average progress
                        </span>
                        <MetricTooltipButton
                            label="Average progress"
                            explanation="Mean progress across eligible finished periods, with each period capped at 100% before averaging."
                        />
                    </div>
                    <p
                        className={cn(
                            'font-semibold tabular-nums tracking-tight',
                            avgNormalized === null
                                ? 'text-lg text-muted-foreground'
                                : 'text-2xl text-foreground sm:text-3xl',
                        )}
                    >
                        {formatAnalyticsRate(avgNormalized)}
                    </p>
                    <DeltaReadout
                        label={formatPercentagePointDelta(avgNormalizedDelta)}
                        tone={getDeltaTone(avgNormalizedDelta)}
                    />
                </Card>

                <Card className="flex flex-col justify-between gap-2 p-5">
                    <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-muted-foreground">
                            {mode === 'habit' && habitMetrics
                                ? 'Total effort & entries'
                                : 'Activity & targets'}
                        </span>
                        <MetricTooltipButton
                            label="Total entries"
                            explanation="Total entries logged inside the selected range, including ongoing and partial periods."
                        />
                    </div>
                    <div className="space-y-0.5">
                        <p className="text-2xl font-semibold tabular-nums tracking-tight text-foreground sm:text-3xl">
                            {mode === 'habit' && habitMetrics
                                ? `${formatDecimalString(habitMetrics.total_amount)} ${habitMetrics.unit}`
                                : `${totalEntries} ${totalEntries === 1 ? 'entry' : 'entries'}`}
                        </p>
                        <p className="text-xs tabular-nums text-muted-foreground">
                            {mode === 'habit' && habitMetrics
                                ? `${totalEntries} ${totalEntries === 1 ? 'entry' : 'entries'} · ${targetsAchieved} targets achieved`
                                : `${targetsAchieved} targets achieved`}
                        </p>
                    </div>
                    <DeltaReadout
                        label={formatCountDelta(entriesDelta)}
                        tone={getDeltaTone(entriesDelta)}
                    />
                </Card>
            </div>

            {mode === 'overview' && overview ? (
                <p className="text-xs tabular-nums text-muted-foreground">
                    {overview.habits_with_sufficient_data} of{' '}
                    {overview.habits_analyzed}{' '}
                    {overview.habits_analyzed === 1
                        ? 'habit has'
                        : 'habits have'}{' '}
                    eligible finished periods in this range · Equal weight per
                    habit.
                </p>
            ) : null}

            {mode === 'habit' && habitMetrics ? (
                <p className="text-xs tabular-nums text-muted-foreground">
                    {habitMetrics.eligible_periods} eligible finished{' '}
                    {habitMetrics.eligible_periods === 1 ? 'period' : 'periods'}{' '}
                    · {habitMetrics.participated_periods} participated ·{' '}
                    {habitMetrics.completed_periods} completed.
                </p>
            ) : null}
        </div>
    );
}
