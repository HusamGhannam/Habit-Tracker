import { ArrowRight } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { PageContainer } from '@/components/common/PageContainer';
import { PageHeader } from '@/components/common/PageHeader';
import { buttonVariants } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { AnalyticsFilterBar } from '@/features/analytics/components/AnalyticsFilterBar';
import { AnalyticsOverviewSection } from '@/features/analytics/components/AnalyticsOverviewSection';
import { BehaviorPatternsSection } from '@/features/analytics/components/BehaviorPatternsSection';
import { CrossHabitComparisonSection } from '@/features/analytics/components/CrossHabitComparisonSection';
import { HeatmapSection } from '@/features/analytics/components/HeatmapSection';
import { TrendsChartSection } from '@/features/analytics/components/TrendsChartSection';
import { useAnalyticsFilters } from '@/features/analytics/hooks/useAnalyticsFilters';
import {
    useAnalyticsBehavior,
    useAnalyticsComparison,
    useAnalyticsHabitDirectory,
    useAnalyticsHabitsComparison,
    useAnalyticsHeatmap,
    useAnalyticsOverview,
    useAnalyticsTrends,
} from '@/features/analytics/hooks/useAnalyticsQueries';
import type { AnalyticsDevScenario } from '@/features/analytics/types/analytics.types';
import { getDashboardViewer } from '@/features/dashboard/api/dashboardApi';
import { useHabitPeriods } from '@/features/performance/hooks/useHabitPerformance';
import { useHabitTargets } from '@/features/targets/hooks/useHabitTargets';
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
    { value: 'empty', label: 'Empty' },
    { value: 'insufficient_data', label: 'Insufficient data' },
    { value: 'loading', label: 'Loading' },
    { value: 'trends_error', label: 'Trends error' },
    { value: 'range_limit_422', label: 'Range limit (422)' },
    { value: 'rate_limited_429', label: 'Rate limited (429)' },
    { value: 'error_network', label: 'Network error' },
] as const;

export function AnalyticsPage() {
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
        setHabitId,
        setIncludeArchived,
        setBucket,
        setHeatmapMode,
        resetFilters,
    } = useAnalyticsFilters({ defaultRange: 'last_30_days' });

    const habitsDirectoryQuery = useAnalyticsHabitDirectory();
    const overviewQuery = useAnalyticsOverview(apiFilterParams, {
        previewScenario,
    });
    const comparisonQuery = useAnalyticsComparison(apiFilterParams, {
        previewScenario,
    });
    const habitsComparisonQuery = useAnalyticsHabitsComparison(
        apiFilterParams,
        {
            enabled: filters.habitId === null,
            previewScenario,
        },
    );
    const trendsQuery = useAnalyticsTrends(apiFilterParams, filters.bucket, {
        previewScenario,
    });
    const heatmapQuery = useAnalyticsHeatmap(apiFilterParams, filters.mode, {
        previewScenario,
    });
    const behaviorQuery = useAnalyticsBehavior(apiFilterParams, {
        previewScenario,
    });

    const habits = useMemo(
        () => habitsDirectoryQuery.data?.data ?? [],
        [habitsDirectoryQuery.data?.data],
    );
    const habitsById = useMemo(
        () => new Map(habits.map((habit) => [habit.id, habit])),
        [habits],
    );

    const selectedHabit =
        filters.habitId !== null
            ? (habitsById.get(filters.habitId) ?? null)
            : null;

    const effectiveTimezone =
        overviewQuery.data?.meta?.timezone ??
        trendsQuery.data?.meta?.timezone ??
        viewerTimezone;

    const heatmapTimezone =
        heatmapQuery.data?.meta?.timezone ?? effectiveTimezone;
    const resolvedFrom = overviewQuery.data?.meta?.from;
    const resolvedTo = overviewQuery.data?.meta?.to;
    const heatmapFrom = heatmapQuery.data?.meta?.from ?? resolvedFrom;
    const heatmapTo = heatmapQuery.data?.meta?.to ?? resolvedTo;
    const referenceDateKey = getTrackingDateKey(
        overviewQuery.data?.meta?.calculated_at ?? new Date().toISOString(),
        effectiveTimezone,
    );
    const heatmapTodayDateKey = getTrackingDateKey(
        heatmapQuery.data?.meta?.calculated_at ??
            overviewQuery.data?.meta?.calculated_at ??
            new Date().toISOString(),
        heatmapTimezone,
    );

    const habitPeriodsQuery = useHabitPeriods(
        filters.habitId ?? 0,
        resolvedFrom ?? '',
        resolvedTo ?? '',
        {
            enabled:
                filters.habitId !== null &&
                filters.mode === 'performance' &&
                Boolean(resolvedFrom) &&
                Boolean(resolvedTo),
        },
    );

    const habitTargetsQuery = useHabitTargets(filters.habitId ?? 0, {
        enabled: filters.habitId !== null,
    });

    const overviewData = overviewQuery.data?.data ?? null;
    const isWorkspaceEmpty =
        overviewData !== null && overviewData.habits_analyzed === 0;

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
            aria-label="Development analytics preview controls"
            className="space-y-3 border-dashed p-4 sm:p-5"
        >
            <div className="space-y-0.5">
                <p className="text-xs font-semibold text-foreground">
                    Development analytics preview scenarios
                </p>
                <p className="text-xs text-muted-foreground">
                    Isolated dev-only fixture switcher excluded from production
                    builds.
                </p>
            </div>
            <SegmentedControl<AnalyticsDevScenario>
                ariaLabel="Analytics preview scenario"
                value={previewScenario}
                onValueChange={setPreviewScenario}
                options={DEV_SCENARIOS}
            />
        </Card>
    ) : null;

    return (
        <PageContainer size="wide">
            <PageHeader
                title="Your progress"
                subtitle="Consistency measures eligible finished periods; activity reflects every logged action."
                actions={
                    filters.habitId !== null ? (
                        <Link
                            to={`/analytics/habits/${filters.habitId}`}
                            className={cn(
                                buttonVariants({
                                    variant: 'outline',
                                    size: 'sm',
                                }),
                                'no-underline',
                            )}
                        >
                            <span>Open full habit analytics</span>
                            <ArrowRight
                                className="h-4 w-4 shrink-0"
                                strokeWidth={ICON_STROKE}
                                aria-hidden="true"
                            />
                        </Link>
                    ) : null
                }
            />

            <AnalyticsFilterBar
                filters={filters}
                habits={habits}
                resolvedFrom={resolvedFrom}
                resolvedTo={resolvedTo}
                timezone={effectiveTimezone}
                hasCustomFilters={hasCustomFilters}
                onSelectRange={setRangePreset}
                onApplyCustomRange={applyCustomRange}
                onSelectHabit={setHabitId}
                onToggleIncludeArchived={setIncludeArchived}
                onResetFilters={resetFilters}
            />

            <AnalyticsOverviewSection
                mode="overview"
                overview={overviewData}
                comparison={comparisonQuery.data?.data ?? null}
                isLoading={overviewQuery.isLoading || comparisonQuery.isLoading}
                isError={overviewQuery.isError}
                error={overviewQuery.error}
                hasCustomFilters={hasCustomFilters}
                onResetFilters={resetFilters}
                onRetry={() => {
                    clearErrorScenario();
                    void Promise.all([
                        overviewQuery.refetch(),
                        comparisonQuery.refetch(),
                    ]);
                }}
            />

            {selectedHabit ? (
                <Card className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
                    <div className="flex min-w-0 items-center gap-3">
                        {(() => {
                            const Icon = getHabitIcon(selectedHabit.icon);
                            return (
                                <span
                                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border"
                                    style={{
                                        backgroundColor: `${selectedHabit.color}1A`,
                                        color: selectedHabit.color,
                                    }}
                                >
                                    <Icon
                                        className="h-5 w-5"
                                        strokeWidth={ICON_STROKE}
                                        aria-hidden="true"
                                    />
                                </span>
                            );
                        })()}
                        <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-foreground">
                                {selectedHabit.name}
                                {selectedHabit.status === 'archived'
                                    ? ' (Archived)'
                                    : ''}
                            </p>
                            <p className="text-xs tabular-nums text-muted-foreground">
                                {formatFrequencyLabel(
                                    selectedHabit.current_target.period,
                                )}{' '}
                                · Target:{' '}
                                {formatDecimalString(
                                    selectedHabit.current_target.amount,
                                )}{' '}
                                {selectedHabit.unit}
                            </p>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <Link
                            to={`/habits/${selectedHabit.id}`}
                            className={cn(
                                buttonVariants({
                                    variant: 'outline',
                                    size: 'sm',
                                }),
                                'no-underline',
                            )}
                        >
                            Habit details
                        </Link>
                        <Link
                            to={`/analytics/habits/${selectedHabit.id}`}
                            className={cn(
                                buttonVariants({
                                    variant: 'primary',
                                    size: 'sm',
                                }),
                                'no-underline',
                            )}
                        >
                            <span>Full habit analytics</span>
                            <ArrowRight
                                className="h-4 w-4 shrink-0"
                                strokeWidth={ICON_STROKE}
                                aria-hidden="true"
                            />
                        </Link>
                    </div>
                </Card>
            ) : null}

            {!overviewQuery.isError && !isWorkspaceEmpty ? (
                <>
                    <TrendsChartSection
                        points={trendsQuery.data?.data ?? []}
                        bucket={filters.bucket}
                        onBucketChange={setBucket}
                        referenceDateKey={referenceDateKey}
                        timezone={effectiveTimezone}
                        habitColor={selectedHabit?.color}
                        habitTargets={habitTargetsQuery.data?.data.history}
                        currentTarget={
                            habitTargetsQuery.data?.data.current ??
                            selectedHabit?.current_target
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

                    {filters.habitId === null ? (
                        <CrossHabitComparisonSection
                            rows={habitsComparisonQuery.data?.data ?? []}
                            habitsById={habitsById}
                            isLoading={
                                habitsComparisonQuery.isLoading ||
                                (habitsDirectoryQuery.isLoading &&
                                    habits.length === 0)
                            }
                            isError={habitsComparisonQuery.isError}
                            error={habitsComparisonQuery.error}
                            onRetry={() => {
                                clearErrorScenario();
                                void habitsComparisonQuery.refetch();
                            }}
                        />
                    ) : null}

                    <HeatmapSection
                        data={heatmapQuery.data?.data ?? []}
                        periods={habitPeriodsQuery.data?.data}
                        mode={filters.mode}
                        canSelectPerformance={filters.habitId !== null}
                        habitId={filters.habitId}
                        habitName={selectedHabit?.name ?? null}
                        habitUnit={selectedHabit?.unit}
                        habitColor={selectedHabit?.color}
                        includeArchived={filters.includeArchived}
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

export default AnalyticsPage;
