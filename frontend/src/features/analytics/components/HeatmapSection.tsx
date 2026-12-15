import { useEffect, useMemo, useState } from 'react';
import {
    ChartContainer,
    ChartEmptyState,
    ChartErrorState,
    ChartSkeleton,
} from '@/components/charts';
import { Button } from '@/components/ui/Button';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { ActivityHeatmap } from '@/features/analytics/components/heatmaps/ActivityHeatmap';
import {
    ActivityHeatmapCellDetails,
    PerformanceHeatmapCellDetails,
} from '@/features/analytics/components/heatmaps/HeatmapCellDetails';
import { HeatmapLegend } from '@/features/analytics/components/heatmaps/HeatmapLegend';
import { HeatmapSkeleton } from '@/features/analytics/components/heatmaps/HeatmapSkeleton';
import { PerformanceHeatmap } from '@/features/analytics/components/heatmaps/PerformanceHeatmap';
import {
    type ActivityHeatmapGridDay,
    isActivityCell,
} from '@/features/analytics/lib/analyticsFormatting';
import {
    buildActivityHeatmapColumns,
    enrichPerformanceCells,
    summarizeActivityHeatmap,
} from '@/features/analytics/lib/analyticsPresentation';
import type {
    ActivityCell,
    AnalyticsHeatmapMode,
    AnalyticsRangePreset,
    PerformanceCell,
} from '@/features/analytics/types/analytics.types';
import type { Period } from '@/features/habits/types/habit.types';
import { normalizeApiError } from '@/lib/api/errors';

export interface HeatmapSectionProps {
    data: readonly ActivityCell[] | readonly PerformanceCell[];
    periods?: readonly Period[] | null;
    mode: AnalyticsHeatmapMode;
    canSelectPerformance: boolean;
    habitId?: number | null;
    habitName?: string | null;
    habitUnit?: string | null;
    habitColor?: string;
    includeArchived?: boolean;
    fromDateKey?: string;
    toDateKey?: string;
    todayDateKey?: string;
    timezone: string;
    onModeChange?: (mode: AnalyticsHeatmapMode) => void;
    onSelectNarrowerRange?: (
        preset: Exclude<AnalyticsRangePreset, 'custom'>,
    ) => void;
    isLoading: boolean;
    isFetching?: boolean;
    isError: boolean;
    error: unknown;
    onRetry: () => void;
}

export function HeatmapSection({
    data,
    periods,
    mode,
    canSelectPerformance,
    habitId = null,
    habitName = null,
    habitUnit = null,
    habitColor = '#2563EB',
    includeArchived = true,
    fromDateKey,
    toDateKey,
    todayDateKey,
    timezone,
    onModeChange,
    onSelectNarrowerRange,
    isLoading,
    isFetching = false,
    isError,
    error,
    onRetry,
}: HeatmapSectionProps) {
    const [showTable, setShowTable] = useState(false);
    const [selectedActivityDate, setSelectedActivityDate] = useState<
        string | null
    >(null);
    const [selectedPerfCellKey, setSelectedPerfCellKey] = useState<
        string | null
    >(null);

    const effectiveMode: AnalyticsHeatmapMode =
        mode === 'performance' && canSelectPerformance
            ? 'performance'
            : 'activity';

    const resetSignature = `${effectiveMode}|${fromDateKey ?? ''}|${toDateKey ?? ''}|${habitId ?? ''}|${String(includeArchived)}`;

    useEffect(() => {
        setSelectedActivityDate(null);
        setSelectedPerfCellKey(null);
    }, [resetSignature]);

    const activityCells: ActivityCell[] = useMemo(
        () =>
            effectiveMode === 'activity'
                ? (data as readonly (ActivityCell | PerformanceCell)[]).filter(
                      isActivityCell,
                  )
                : [],
        [data, effectiveMode],
    );

    const activityColumns = useMemo(
        () =>
            effectiveMode === 'activity'
                ? buildActivityHeatmapColumns(activityCells, {
                      fromDateKey,
                      toDateKey,
                      todayDateKey,
                  })
                : [],
        [activityCells, effectiveMode, fromDateKey, toDateKey, todayDateKey],
    );

    const activitySummary = useMemo(
        () => summarizeActivityHeatmap(activityColumns),
        [activityColumns],
    );

    const slotByDate = useMemo(() => {
        const map = new Map<string, ActivityHeatmapGridDay>();
        for (const column of activityColumns) {
            for (const slot of column.days) {
                if (slot.status !== 'outside_range') {
                    map.set(slot.calendarDate, slot);
                }
            }
        }
        return map;
    }, [activityColumns]);

    const activeActivitySlot = useMemo(() => {
        if (!selectedActivityDate) return null;
        return slotByDate.get(selectedActivityDate) ?? null;
    }, [selectedActivityDate, slotByDate]);

    const performanceCells: PerformanceCell[] = useMemo(
        () =>
            effectiveMode === 'performance'
                ? (data as readonly (ActivityCell | PerformanceCell)[]).filter(
                      (cell): cell is PerformanceCell => !isActivityCell(cell),
                  )
                : [],
        [data, effectiveMode],
    );

    const enrichedPerformanceCells = useMemo(
        () => enrichPerformanceCells(performanceCells, periods, habitUnit),
        [performanceCells, periods, habitUnit],
    );

    const selectedEnrichedPerfCell = useMemo(() => {
        if (!selectedPerfCellKey) return null;
        return (
            enrichedPerformanceCells.find(
                (item) => item.key === selectedPerfCellKey,
            ) ?? null
        );
    }, [enrichedPerformanceCells, selectedPerfCellKey]);

    const normalizedError = isError ? normalizeApiError(error) : null;
    const isCellLimitError =
        normalizedError?.status === 422 ||
        normalizedError?.code === 'INVALID_DATE_RANGE';

    const isEmpty =
        effectiveMode === 'activity'
            ? activityCells.length === 0
            : enrichedPerformanceCells.length === 0;

    const filterContextLabel = habitName
        ? `Habit: ${habitName}`
        : includeArchived
          ? 'All habits (including archived)'
          : 'Active habits only';

    return (
        <ChartContainer
            title={
                effectiveMode === 'performance'
                    ? 'Period performance heatmap'
                    : 'Activity heatmap'
            }
            subtitle={
                effectiveMode === 'performance'
                    ? `Each tile preserves actual tracking-period boundaries in ${timezone}. Fill intensity caps at 100%; uncapped achievement and ineligibility notes appear in details.`
                    : `Daily recorded activities in ${timezone}. Select or hover any date to inspect exact counts.`
            }
            isLoading={isLoading && data.length === 0}
            isFetching={isFetching}
            isError={isError}
            isEmpty={isEmpty}
            loadingFallback={
                effectiveMode === 'activity' ? (
                    <HeatmapSkeleton ariaLabel="Loading analytics heatmap" />
                ) : (
                    <ChartSkeleton
                        variant="heatmap"
                        ariaLabel="Loading period performance heatmap"
                    />
                )
            }
            errorFallback={
                <ChartErrorState
                    title={
                        isCellLimitError
                            ? 'Heatmap exceeds the 366-cell limit'
                            : 'Couldn’t load heatmap'
                    }
                    description={
                        isCellLimitError
                            ? 'Narrow the date range to 366 days or fewer to inspect the daily heatmap.'
                            : (normalizedError?.message ??
                              'Unable to load heatmap right now.')
                    }
                    onRetry={onRetry}
                    action={
                        isCellLimitError && onSelectNarrowerRange ? (
                            <Button
                                variant="primary"
                                size="sm"
                                onClick={() =>
                                    onSelectNarrowerRange('last_90_days')
                                }
                            >
                                Show last 90 days
                            </Button>
                        ) : undefined
                    }
                />
            }
            emptyFallback={
                effectiveMode === 'activity' ? (
                    <ChartEmptyState
                        title="No recorded activity yet"
                        description="Your activity calendar will fill in as you record your habits."
                    />
                ) : (
                    <ChartEmptyState
                        title="No tracking periods in this range"
                        description="Adjust your range or log activity to inspect period-by-period achievement."
                    />
                )
            }
            controls={
                <>
                    {canSelectPerformance && onModeChange ? (
                        <SegmentedControl
                            ariaLabel="Heatmap mode"
                            options={[
                                { value: 'performance', label: 'Performance' },
                                { value: 'activity', label: 'Activity' },
                            ]}
                            value={effectiveMode}
                            onValueChange={onModeChange}
                        />
                    ) : null}

                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        aria-expanded={showTable}
                        onClick={() => setShowTable((prev) => !prev)}
                    >
                        {showTable ? 'Hide data table' : 'Show data table'}
                    </Button>
                </>
            }
            footer={
                <div className="space-y-3 border-t border-border pt-3">
                    <HeatmapLegend
                        mode={effectiveMode}
                        habitColor={habitColor}
                        hasUnavailableDates={
                            effectiveMode === 'activity' &&
                            activitySummary.missingDays > 0
                        }
                        hasFutureDates={
                            effectiveMode === 'activity' &&
                            activitySummary.futureDays > 0
                        }
                    />

                    {effectiveMode === 'activity' ? (
                        <ActivityHeatmapCellDetails
                            slot={activeActivitySlot}
                            timezone={timezone}
                            habitId={habitId}
                            includeArchived={includeArchived}
                            filterContextLabel={filterContextLabel}
                        />
                    ) : (
                        <PerformanceHeatmapCellDetails
                            enrichedCell={selectedEnrichedPerfCell}
                            timezone={timezone}
                            habitId={habitId}
                        />
                    )}
                </div>
            }
        >
            {effectiveMode === 'activity' ? (
                <ActivityHeatmap
                    cells={activityCells}
                    columns={activityColumns}
                    summary={activitySummary}
                    selectedDate={activeActivitySlot?.calendarDate ?? null}
                    onSelectSlot={(slot) =>
                        setSelectedActivityDate(slot.calendarDate)
                    }
                    showTable={showTable}
                />
            ) : (
                <PerformanceHeatmap
                    enrichedCells={enrichedPerformanceCells}
                    selectedCellKey={selectedEnrichedPerfCell?.key ?? null}
                    onSelectCell={setSelectedPerfCellKey}
                    habitColor={habitColor}
                    timezone={timezone}
                    showTable={showTable}
                />
            )}
        </ChartContainer>
    );
}
