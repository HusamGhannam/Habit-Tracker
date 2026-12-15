import { ArrowLeft, History, ListChecks, SearchX } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { EmptyState } from '@/components/common/EmptyState';
import { PageContainer } from '@/components/common/PageContainer';
import { PageHeader } from '@/components/common/PageHeader';
import { InlineAlert } from '@/components/feedback/InlineAlert';
import { buttonVariants } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Skeleton } from '@/components/ui/Skeleton';
import { AnalyticsFilterBar } from '@/features/analytics/components/AnalyticsFilterBar';
import { AnalyticsOverviewSection } from '@/features/analytics/components/AnalyticsOverviewSection';
import { BehaviorPatternsSection } from '@/features/analytics/components/BehaviorPatternsSection';
import { HeatmapSection } from '@/features/analytics/components/HeatmapSection';
import { TrendsChartSection } from '@/features/analytics/components/TrendsChartSection';
import { useAnalyticsFilters } from '@/features/analytics/hooks/useAnalyticsFilters';
import {
    useAnalyticsBehavior,
    useAnalyticsComparison,
    useAnalyticsHeatmap,
    useAnalyticsSingleHabit,
    useAnalyticsTrends,
} from '@/features/analytics/hooks/useAnalyticsQueries';
import type { AnalyticsDevScenario } from '@/features/analytics/types/analytics.types';
import { getDashboardViewer } from '@/features/dashboard/api/dashboardApi';
import { useHabitDetails } from '@/features/habits/hooks/useHabitDetails';
import { HistoricalStreakRecords } from '@/features/performance/components/HistoricalStreakRecords';
import { StreakOverview } from '@/features/performance/components/StreakOverview';
import { useHabitPeriods } from '@/features/performance/hooks/useHabitPerformance';
import { useHabitTargets } from '@/features/targets/hooks/useHabitTargets';
import { normalizeApiError } from '@/lib/api/errors';
import { getTrackingDateKey } from '@/lib/format/dates';
import {
    formatDecimalString,
    formatFrequencyLabel,
} from '@/lib/format/numbers';
import { getHabitIcon, ICON_STROKE } from '@/lib/icons/habit-icons';
import { cn } from '@/lib/utils/cn';

const DEV_SCENARIOS: readonly {
    value: AnalyticsDevScenario;
    label: string;
}[] = [
    { value: 'default', label: 'Default' },
    { value: 'high_intensity_ties', label: 'Peak & ties' },
    { value: 'heatmap_zero_activity', label: 'Zero activity' },
    { value: 'heatmap_missing_data', label: 'Missing days' },
    { value: 'insufficient_data', label: 'Insufficient data' },
    { value: 'loading', label: 'Loading' },
    { value: 'trends_error', label: 'Trends error' },
    { value: 'range_limit_422', label: 'Range limit (422)' },
    { value: 'rate_limited_429', label: 'Rate limited (429)' },
    { value: 'error_network', label: 'Network error' },
] as const;

export function HabitAnalyticsPage() {
    const { habitId: habitIdParam = '' } = useParams();

    const parsedId = Number.parseInt(habitIdParam, 10);
    const isValidHabitId =
        Number.isInteger(parsedId) &&
        parsedId > 0 &&
        String(parsedId) === habitIdParam.trim();

    const [previewScenario, setPreviewScenario] =
        useState<AnalyticsDevScenario>('default');
    const [viewerTimezone, setViewerTimezone] = useState('UTC');

    useEffect(() => {
        let active = true;
        void getDashboardViewer().then((viewer) => {
            if (active && viewer.timezone) {
                setViewerTimezone(viewer.timezone);
            }
        });
        return () => {
            active = false;
        };
    }, []);

    const {
        filters,
        apiFilterParams,
        hasCustomFilters,
        setRangePreset,
        applyCustomRange,
        setBucket,
        setHeatmapMode,
        resetFilters,
    } = useAnalyticsFilters({
        defaultRange: 'all_time',
        lockedHabitId: isValidHabitId ? parsedId : null,
    });

    const singleHabitParams = {
        range: apiFilterParams.range,
        ...(apiFilterParams.from ? { from: apiFilterParams.from } : {}),
        ...(apiFilterParams.to ? { to: apiFilterParams.to } : {}),
        include_archived: true,
    };

    const habitDetailsQuery = useHabitDetails(parsedId, {
        enabled: isValidHabitId,
    });

    const singleHabitQuery = useAnalyticsSingleHabit(
        parsedId,
        singleHabitParams,
        {
            enabled: isValidHabitId,
            previewScenario,
        },
    );

    const comparisonQuery = useAnalyticsComparison(apiFilterParams, {
        enabled: isValidHabitId,
        previewScenario,
    });

    const trendsQuery = useAnalyticsTrends(apiFilterParams, filters.bucket, {
        enabled: isValidHabitId,
        previewScenario,
    });

    const heatmapQuery = useAnalyticsHeatmap(apiFilterParams, filters.mode, {
        enabled: isValidHabitId,
        previewScenario,
    });

    const behaviorQuery = useAnalyticsBehavior(apiFilterParams, {
        enabled: isValidHabitId,
        previewScenario,
    });

    const effectiveTimezone =
        singleHabitQuery.data?.meta?.timezone ??
        habitDetailsQuery.data?.meta?.timezone ??
        viewerTimezone;
    const heatmapTimezone =
        heatmapQuery.data?.meta?.timezone ?? effectiveTimezone;
    const resolvedFrom = singleHabitQuery.data?.meta?.from;
    const resolvedTo = singleHabitQuery.data?.meta?.to;
    const heatmapFrom = heatmapQuery.data?.meta?.from ?? resolvedFrom;
    const heatmapTo = heatmapQuery.data?.meta?.to ?? resolvedTo;
    const referenceDateKey = getTrackingDateKey(
        singleHabitQuery.data?.meta?.calculated_at ?? new Date().toISOString(),
        effectiveTimezone,
    );
    const heatmapTodayDateKey = getTrackingDateKey(
        heatmapQuery.data?.meta?.calculated_at ??
            singleHabitQuery.data?.meta?.calculated_at ??
            new Date().toISOString(),
        heatmapTimezone,
    );

    const habitPeriodsQuery = useHabitPeriods(
        parsedId,
        resolvedFrom ?? '',
        resolvedTo ?? '',
        {
            enabled:
                isValidHabitId &&
                filters.mode === 'performance' &&
                Boolean(resolvedFrom) &&
                Boolean(resolvedTo),
        },
    );

    const habitTargetsQuery = useHabitTargets(parsedId, {
        enabled: isValidHabitId,
    });

    const clearErrorScenario = () => {
        if (
            import.meta.env.DEV &&
            (previewScenario === 'error_network' ||
                previewScenario === 'rate_limited_429' ||
                previewScenario === 'range_limit_422' ||
                previewScenario === 'trends_error')
        ) {
            setPreviewScenario('default');
        }
    };

    const devControls = import.meta.env.DEV ? (
        <Card
            aria-label="Development habit analytics preview controls"
            className="space-y-3 border-dashed p-4 sm:p-5"
        >
            <div className="space-y-0.5">
                <p className="text-xs font-semibold text-foreground">
                    Development habit analytics preview scenarios
                </p>
                <p className="text-xs text-muted-foreground">
                    Isolated dev-only fixture switcher excluded from production
                    builds.
                </p>
            </div>
            <SegmentedControl<AnalyticsDevScenario>
                ariaLabel="Habit analytics preview scenario"
                value={previewScenario}
                onValueChange={setPreviewScenario}
                options={DEV_SCENARIOS}
            />
        </Card>
    ) : null;

    const singleHabitError = singleHabitQuery.isError
        ? normalizeApiError(singleHabitQuery.error)
        : null;
    const detailsError = habitDetailsQuery.isError
        ? normalizeApiError(habitDetailsQuery.error)
        : null;
    const isNotFound =
        !isValidHabitId ||
        singleHabitError?.status === 404 ||
        detailsError?.status === 404;

    if (isNotFound) {
        return (
            <PageContainer size="wide">
                <div className="flex min-h-11 items-center">
                    <Link
                        to="/analytics"
                        className="-ml-2 inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-sm font-medium text-muted-foreground no-underline transition-colors hover:bg-surface-hover hover:text-foreground"
                    >
                        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                        <span>Back to analytics</span>
                    </Link>
                </div>

                <EmptyState
                    icon={
                        <SearchX
                            className="h-6 w-6"
                            strokeWidth={ICON_STROKE}
                            aria-hidden="true"
                        />
                    }
                    title="Habit analytics not found"
                    description="This habit doesn’t exist or is not accessible from your account."
                    action={
                        <div className="flex flex-wrap items-center justify-center gap-3">
                            <Link
                                to="/analytics"
                                className={cn(
                                    buttonVariants({ variant: 'primary' }),
                                    'no-underline',
                                )}
                            >
                                Back to analytics
                            </Link>
                            <Link
                                to="/habits"
                                className={cn(
                                    buttonVariants({ variant: 'outline' }),
                                    'no-underline',
                                )}
                            >
                                Go to habits
                            </Link>
                        </div>
                    }
                />
                {devControls}
            </PageContainer>
        );
    }

    const habitDetails = habitDetailsQuery.data?.data ?? null;
    const habit = habitDetails?.habit ?? null;
    const isArchived = habit?.status === 'archived';

    const HabitIcon = getHabitIcon(habit?.icon ?? 'sparkles');
    const subtitle = habit
        ? `${formatFrequencyLabel(habit.current_target.period)} · Target: ${formatDecimalString(habit.current_target.amount)} ${habit.unit}${isArchived ? ' · Archived (read-only)' : ''}`
        : 'Individual participation, completion rate, and lifetime effort.';

    return (
        <PageContainer size="wide">
            <div className="flex items-start gap-3">
                {habit ? (
                    <span
                        className="mt-8 hidden h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-border sm:flex"
                        style={{
                            backgroundColor: `${habit.color}1A`,
                            color: habit.color,
                        }}
                    >
                        <HabitIcon
                            className="h-5 w-5"
                            strokeWidth={ICON_STROKE}
                            aria-hidden="true"
                        />
                    </span>
                ) : null}

                <div className="min-w-0 flex-1">
                    <PageHeader
                        title={
                            habit ? habit.name : `Habit #${parsedId} analytics`
                        }
                        subtitle={subtitle}
                        backTo="/analytics"
                        backLabel="Back to analytics"
                        actions={
                            <div className="flex flex-wrap items-center gap-2">
                                <Link
                                    to={`/habits/${parsedId}`}
                                    className={cn(
                                        buttonVariants({
                                            variant: 'outline',
                                            size: 'sm',
                                        }),
                                        'no-underline',
                                    )}
                                >
                                    <ListChecks
                                        className="h-4 w-4 shrink-0"
                                        strokeWidth={ICON_STROKE}
                                        aria-hidden="true"
                                    />
                                    <span>Habit details</span>
                                </Link>
                                <Link
                                    to={`/history?habit_id=${parsedId}`}
                                    className={cn(
                                        buttonVariants({
                                            variant: 'outline',
                                            size: 'sm',
                                        }),
                                        'no-underline',
                                    )}
                                >
                                    <History
                                        className="h-4 w-4 shrink-0"
                                        strokeWidth={ICON_STROKE}
                                        aria-hidden="true"
                                    />
                                    <span>View history</span>
                                </Link>
                            </div>
                        }
                    />
                </div>
            </div>

            {isArchived ? (
                <InlineAlert
                    tone="info"
                    title="Viewing archived habit analytics"
                    description="Tracking and active streaks are paused while this habit is archived. Historical metrics, period cells, and logged entries remain available read-only."
                />
            ) : null}

            <AnalyticsFilterBar
                filters={filters}
                habits={habit ? [habit] : []}
                resolvedFrom={resolvedFrom}
                resolvedTo={resolvedTo}
                timezone={effectiveTimezone}
                showHabitSelector={false}
                showArchivedToggle={false}
                hasCustomFilters={hasCustomFilters}
                onSelectRange={setRangePreset}
                onApplyCustomRange={applyCustomRange}
                onResetFilters={resetFilters}
            />

            <AnalyticsOverviewSection
                mode="habit"
                habitMetrics={singleHabitQuery.data?.data ?? null}
                comparison={comparisonQuery.data?.data ?? null}
                isLoading={
                    singleHabitQuery.isLoading || comparisonQuery.isLoading
                }
                isError={singleHabitQuery.isError}
                error={singleHabitQuery.error}
                onRetry={() => {
                    clearErrorScenario();
                    void Promise.all([
                        singleHabitQuery.refetch(),
                        comparisonQuery.refetch(),
                    ]);
                }}
            />

            {habitDetailsQuery.isLoading && !habitDetails ? (
                <div className="grid gap-4 lg:grid-cols-2">
                    <Skeleton className="h-44 rounded-2xl" />
                    <Skeleton className="h-44 rounded-2xl" />
                </div>
            ) : habitDetails ? (
                <div className="grid gap-6 lg:grid-cols-2">
                    <StreakOverview
                        streaks={habitDetails.streaks.current}
                        period={habitDetails.summary.period}
                        isArchived={isArchived}
                    />
                    <HistoricalStreakRecords
                        longest={habitDetails.streaks.longest}
                    />
                </div>
            ) : null}

            {!singleHabitQuery.isError ? (
                <>
                    <TrendsChartSection
                        points={trendsQuery.data?.data ?? []}
                        bucket={filters.bucket}
                        onBucketChange={setBucket}
                        referenceDateKey={referenceDateKey}
                        timezone={effectiveTimezone}
                        habitColor={habit?.color}
                        habitTargets={habitTargetsQuery.data?.data.history}
                        currentTarget={
                            habitTargetsQuery.data?.data.current ??
                            habit?.current_target
                        }
                        isLoading={trendsQuery.isLoading}
                        isFetching={trendsQuery.isFetching}
                        isError={trendsQuery.isError}
                        error={trendsQuery.error}
                        onRetry={() => {
                            clearErrorScenario();
                            void trendsQuery.refetch();
                        }}
                    />

                    <HeatmapSection
                        data={heatmapQuery.data?.data ?? []}
                        periods={habitPeriodsQuery.data?.data}
                        mode={filters.mode}
                        canSelectPerformance
                        habitId={parsedId}
                        habitName={habit?.name ?? null}
                        habitUnit={habit?.unit}
                        habitColor={habit?.color}
                        includeArchived
                        fromDateKey={heatmapFrom}
                        toDateKey={heatmapTo}
                        todayDateKey={heatmapTodayDateKey}
                        timezone={heatmapTimezone}
                        onModeChange={setHeatmapMode}
                        onSelectNarrowerRange={setRangePreset}
                        isLoading={heatmapQuery.isLoading}
                        isFetching={heatmapQuery.isFetching}
                        isError={heatmapQuery.isError}
                        error={heatmapQuery.error}
                        onRetry={() => {
                            clearErrorScenario();
                            void heatmapQuery.refetch();
                        }}
                    />

                    <BehaviorPatternsSection
                        behavior={behaviorQuery.data?.data ?? null}
                        timezone={effectiveTimezone}
                        isLoading={behaviorQuery.isLoading}
                        isFetching={behaviorQuery.isFetching}
                        isError={behaviorQuery.isError}
                        error={behaviorQuery.error}
                        onRetry={() => {
                            clearErrorScenario();
                            void behaviorQuery.refetch();
                        }}
                    />
                </>
            ) : null}

            {devControls}
        </PageContainer>
    );
}

export default HabitAnalyticsPage;
