import { useMemo, useState } from 'react';
import {
    ChartContainer,
    ChartEmptyState,
    ChartErrorState,
    ChartSkeleton,
} from '@/components/charts';
import { Button } from '@/components/ui/Button';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { EffortTrendChart } from '@/features/analytics/components/trends/EffortTrendChart';
import {
    PerformanceTrendChart,
    type TrendChartDatum,
} from '@/features/analytics/components/trends/PerformanceTrendChart';
import { TrendGranularitySelector } from '@/features/analytics/components/trends/TrendGranularitySelector';
import {
    type PerformanceTrendMetricFilter,
    TrendMetricSelector,
} from '@/features/analytics/components/trends/TrendMetricSelector';
import {
    formatAnalyticsRate,
    formatBucketDateLabel,
} from '@/features/analytics/lib/analyticsFormatting';
import {
    buildTargetTransitionNotes,
    detectOngoingTrendBucket,
} from '@/features/analytics/lib/analyticsPresentation';
import type {
    AnalyticsTrendBucket,
    TrendPoint,
} from '@/features/analytics/types/analytics.types';
import type { Target } from '@/features/habits/types/habit.types';
import { normalizeApiError } from '@/lib/api/errors';
import { formatDecimalString } from '@/lib/format/numbers';
import { parseNonNegativeDecimalToScaled } from '@/lib/measurement/units';
import { cn } from '@/lib/utils/cn';

export interface TrendsChartSectionProps {
    points: readonly TrendPoint[];
    bucket: AnalyticsTrendBucket;
    onBucketChange: (bucket: AnalyticsTrendBucket) => void;
    referenceDateKey?: string;
    timezone?: string;
    habitColor?: string;
    habitTargets?: readonly Target[];
    currentTarget?: Target | null;
    isLoading: boolean;
    isFetching?: boolean;
    isError: boolean;
    error: unknown;
    onRetry: () => void;
}

type TrendChartMetricView = 'rates' | 'effort';

function toChartNumber(raw: string | null): number | null {
    if (raw === null) return null;
    const scaled = parseNonNegativeDecimalToScaled(raw);
    if (scaled === null) return null;
    return Number(scaled) / 1000;
}

export function TrendsChartSection({
    points,
    bucket,
    onBucketChange,
    referenceDateKey = '',
    timezone = 'UTC',
    habitColor,
    habitTargets,
    currentTarget,
    isLoading,
    isFetching = false,
    isError,
    error,
    onRetry,
}: TrendsChartSectionProps) {
    const [showTable, setShowTable] = useState(false);
    const [metricView, setMetricView] = useState<TrendChartMetricView>('rates');
    const [metricFilter, setMetricFilter] =
        useState<PerformanceTrendMetricFilter>('all');
    const [selectedRangeLabel, setSelectedRangeLabel] = useState<string | null>(
        null,
    );

    const singleUnit =
        points.find((point) => point.unit !== null)?.unit ?? null;
    const activeView: TrendChartMetricView =
        singleUnit !== null ? metricView : 'rates';

    const chartData: TrendChartDatum[] = useMemo(
        () =>
            points.map((point) => ({
                from: point.from,
                to: point.to,
                label: formatBucketDateLabel(point.from, point.to, bucket),
                rangeLabel:
                    point.from === point.to
                        ? point.from
                        : `${point.from} to ${point.to}`,
                isOngoing: detectOngoingTrendBucket(point, referenceDateKey),
                participation_rate: point.participation_rate,
                completion_rate: point.completion_rate,
                average_normalized_progress: point.average_normalized_progress,
                total_entries: point.total_entries,
                total_amount_numeric: toChartNumber(point.total_amount),
                total_amount_raw: point.total_amount,
            })),
        [points, bucket, referenceDateKey],
    );

    const hasAnyActivityOrRates = chartData.some(
        (item) =>
            item.total_entries > 0 ||
            item.participation_rate !== null ||
            item.completion_rate !== null ||
            item.average_normalized_progress !== null,
    );

    const targetTransitions = useMemo(
        () =>
            singleUnit
                ? buildTargetTransitionNotes(
                      habitTargets,
                      currentTarget,
                      singleUnit,
                      timezone,
                  )
                : [],
        [singleUnit, habitTargets, currentTarget, timezone],
    );

    const normalizedError = isError ? normalizeApiError(error) : null;
    const isCellLimitError =
        normalizedError?.status === 422 ||
        normalizedError?.code === 'INVALID_DATE_RANGE';

    return (
        <ChartContainer
            title="Trends over time"
            subtitle="Time buckets group performance by closing period day and activities by performed date; visualization granularity is independent of a habit’s tracking frequency."
            isLoading={isLoading && points.length === 0}
            isFetching={isFetching}
            isError={isError}
            isEmpty={!hasAnyActivityOrRates}
            loadingFallback={
                <ChartSkeleton
                    variant="chart"
                    ariaLabel="Loading performance trend chart"
                />
            }
            errorFallback={
                <ChartErrorState
                    title={
                        isCellLimitError
                            ? 'Date range exceeds 366 chart buckets'
                            : 'Couldn’t load trend series'
                    }
                    description={
                        isCellLimitError
                            ? 'Switch to a weekly or monthly view, or narrow your custom date range.'
                            : (normalizedError?.message ??
                              'Unable to load trends right now.')
                    }
                    onRetry={onRetry}
                    action={
                        <div className="flex flex-wrap gap-2">
                            {isCellLimitError && bucket === 'day' ? (
                                <Button
                                    variant="primary"
                                    size="sm"
                                    onClick={() => onBucketChange('week')}
                                >
                                    Switch to weekly
                                </Button>
                            ) : null}
                            {isCellLimitError && bucket !== 'month' ? (
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => onBucketChange('month')}
                                >
                                    Switch to monthly
                                </Button>
                            ) : null}
                        </div>
                    }
                />
            }
            emptyFallback={
                <ChartEmptyState
                    title="No trend data in this range"
                    description="Log activity or widen your date range to inspect consistency and entry volume over time."
                />
            }
            controls={
                <>
                    <TrendGranularitySelector
                        value={bucket}
                        onChange={onBucketChange}
                    />
                    {singleUnit !== null ? (
                        <SegmentedControl
                            ariaLabel="Trend metric view"
                            options={[
                                { value: 'rates', label: 'Rates & entries' },
                                {
                                    value: 'effort',
                                    label: `Effort (${singleUnit})`,
                                },
                            ]}
                            value={activeView}
                            onValueChange={setMetricView}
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
            contextStrip={
                activeView === 'rates' &&
                !isError &&
                !(isLoading && points.length === 0) &&
                hasAnyActivityOrRates ? (
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <TrendMetricSelector
                            value={metricFilter}
                            onChange={setMetricFilter}
                        />
                    </div>
                ) : null
            }
        >
            {activeView === 'effort' && singleUnit ? (
                <EffortTrendChart
                    data={chartData}
                    unit={singleUnit}
                    habitColor={habitColor}
                    targetTransitions={targetTransitions}
                    selectedRangeLabel={selectedRangeLabel}
                    onSelectBucket={(datum) =>
                        setSelectedRangeLabel(datum.rangeLabel)
                    }
                />
            ) : (
                <PerformanceTrendChart
                    data={chartData}
                    metricFilter={metricFilter}
                    selectedRangeLabel={selectedRangeLabel}
                    onSelectBucket={(datum) =>
                        setSelectedRangeLabel(datum.rangeLabel)
                    }
                />
            )}

            {showTable ? (
                <div className="mt-4 overflow-x-auto rounded-xl border border-border">
                    <table className="w-full border-collapse text-left text-xs">
                        <thead className="border-b border-border bg-surface-muted/50 text-muted-foreground">
                            <tr>
                                <th className="px-3 py-2.5 font-medium">
                                    Bucket
                                </th>
                                <th className="px-3 py-2.5 text-right font-medium">
                                    Participation
                                </th>
                                <th className="px-3 py-2.5 text-right font-medium">
                                    Completion
                                </th>
                                <th className="px-3 py-2.5 text-right font-medium">
                                    Avg progress
                                </th>
                                <th className="px-3 py-2.5 text-right font-medium">
                                    Entries
                                </th>
                                {singleUnit !== null ? (
                                    <th className="px-3 py-2.5 text-right font-medium">
                                        Amount ({singleUnit})
                                    </th>
                                ) : null}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                            {chartData.map((row) => (
                                <tr
                                    key={row.rangeLabel}
                                    onClick={() =>
                                        setSelectedRangeLabel(row.rangeLabel)
                                    }
                                    className={cn(
                                        'cursor-pointer hover:bg-surface-hover/60',
                                        selectedRangeLabel === row.rangeLabel &&
                                            'bg-selected/50',
                                    )}
                                >
                                    <td className="px-3 py-2 font-medium text-foreground">
                                        {row.rangeLabel}
                                        {row.isOngoing ? ' (ongoing)' : ''}
                                    </td>
                                    <td className="px-3 py-2 text-right tabular-nums text-foreground">
                                        {formatAnalyticsRate(
                                            row.participation_rate,
                                        )}
                                    </td>
                                    <td className="px-3 py-2 text-right tabular-nums text-foreground">
                                        {formatAnalyticsRate(
                                            row.completion_rate,
                                        )}
                                    </td>
                                    <td className="px-3 py-2 text-right tabular-nums text-foreground">
                                        {formatAnalyticsRate(
                                            row.average_normalized_progress,
                                        )}
                                    </td>
                                    <td className="px-3 py-2 text-right tabular-nums text-foreground">
                                        {row.total_entries}
                                    </td>
                                    {singleUnit !== null ? (
                                        <td className="px-3 py-2 text-right tabular-nums text-foreground">
                                            {row.total_amount_raw !== null
                                                ? formatDecimalString(
                                                      row.total_amount_raw,
                                                  )
                                                : '—'}
                                        </td>
                                    ) : null}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            ) : null}
        </ChartContainer>
    );
}
