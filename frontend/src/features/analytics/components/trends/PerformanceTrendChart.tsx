import {
    Bar,
    CartesianGrid,
    ComposedChart,
    Line,
    ReferenceArea,
    ResponsiveContainer,
    Tooltip as RechartsTooltip,
    XAxis,
    YAxis,
} from 'recharts';
import { ChartLegend, type ChartLegendItem } from '@/components/charts';
import type { PerformanceTrendMetricFilter } from '@/features/analytics/components/trends/TrendMetricSelector';
import { formatAnalyticsRate } from '@/features/analytics/lib/analyticsFormatting';
import { formatDateKeyLabel } from '@/lib/format/dates';

export interface TrendChartDatum {
    from: string;
    to: string;
    label: string;
    rangeLabel: string;
    isOngoing: boolean;
    participation_rate: number | null;
    completion_rate: number | null;
    average_normalized_progress: number | null;
    total_entries: number;
    total_amount_numeric: number | null;
    total_amount_raw: string | null;
}

export interface PerformanceTrendChartProps {
    data: readonly TrendChartDatum[];
    metricFilter: PerformanceTrendMetricFilter;
    selectedRangeLabel: string | null;
    onSelectBucket: (datum: TrendChartDatum) => void;
}

export function PerformanceTrendChart({
    data,
    metricFilter,
    selectedRangeLabel,
    onSelectBucket,
}: PerformanceTrendChartProps) {
    const showParticipation =
        metricFilter === 'all' || metricFilter === 'participation_rate';
    const showCompletion =
        metricFilter === 'all' || metricFilter === 'completion_rate';
    const showAverage =
        metricFilter === 'all' ||
        metricFilter === 'average_normalized_progress';

    const ongoingBuckets = data.filter((item) => item.isOngoing);
    const hasAnyRates = data.some(
        (item) =>
            item.participation_rate !== null ||
            item.completion_rate !== null ||
            item.average_normalized_progress !== null,
    );

    const legendItems: ChartLegendItem[] = [
        ...(showParticipation
            ? [
                  {
                      key: 'participation',
                      label: 'Participation',
                      variant: 'line' as const,
                      swatchStyle: { borderColor: 'var(--primary)' },
                  },
              ]
            : []),
        ...(showCompletion
            ? [
                  {
                      key: 'completion',
                      label: 'Completion',
                      variant: 'line' as const,
                      swatchStyle: { borderColor: 'var(--success)' },
                  },
              ]
            : []),
        ...(showAverage
            ? [
                  {
                      key: 'avg-progress',
                      label: 'Avg progress',
                      description: 'Mean period progress capped at 100%',
                      variant: 'dashed-line' as const,
                      swatchStyle: { borderColor: 'var(--warning)' },
                  },
              ]
            : []),
        {
            key: 'entries',
            label: 'Logged entries',
            variant: 'square' as const,
            swatchStyle: {
                backgroundColor: 'var(--border-strong)',
                borderColor: 'var(--border-strong)',
            },
        },
        ...(ongoingBuckets.length > 0
            ? [
                  {
                      key: 'ongoing',
                      label: 'Includes ongoing period',
                      variant: 'square' as const,
                      swatchClassName:
                          'border-dashed border-primary/70 bg-primary/10',
                  },
              ]
            : []),
    ];

    const selectedDatum =
        (selectedRangeLabel
            ? data.find((item) => item.rangeLabel === selectedRangeLabel)
            : null) ?? null;

    return (
        <div className="space-y-3">
            {!hasAnyRates ? (
                <p className="rounded-lg bg-surface-muted/50 px-3 py-2 text-xs text-muted-foreground">
                    No eligible finished periods closed inside this window yet,
                    so rate lines remain blank while logged entries are shown.
                </p>
            ) : null}

            <div
                className="h-72 w-full"
                role="img"
                aria-label={`Consistency and activity trend chart across ${data.length} buckets`}
            >
                <ResponsiveContainer
                    width="100%"
                    height="100%"
                    initialDimension={{ width: 640, height: 280 }}
                >
                    <ComposedChart
                        data={[...data]}
                        margin={{
                            top: 10,
                            right: 12,
                            left: 0,
                            bottom: 4,
                        }}
                        onClick={(state) => {
                            const activeLabel = state?.activeLabel;
                            if (typeof activeLabel === 'string') {
                                const match = data.find(
                                    (item) => item.label === activeLabel,
                                );
                                if (match) {
                                    onSelectBucket(match);
                                }
                            }
                        }}
                    >
                        <CartesianGrid
                            strokeDasharray="3 3"
                            stroke="var(--border)"
                            vertical={false}
                        />
                        {ongoingBuckets.map((bucketItem) => (
                            <ReferenceArea
                                key={`ongoing-${bucketItem.rangeLabel}`}
                                x1={bucketItem.label}
                                x2={bucketItem.label}
                                yAxisId="rate"
                                fill="var(--primary)"
                                fillOpacity={0.08}
                                stroke="var(--primary)"
                                strokeOpacity={0.3}
                                strokeDasharray="3 3"
                            />
                        ))}
                        <XAxis
                            dataKey="label"
                            tick={{
                                fontSize: 11,
                                fill: 'var(--muted-foreground)',
                            }}
                            tickLine={false}
                            axisLine={{ stroke: 'var(--border)' }}
                            minTickGap={18}
                        />
                        <YAxis
                            yAxisId="rate"
                            domain={[0, 100]}
                            tickFormatter={(v) => `${v}%`}
                            tick={{
                                fontSize: 11,
                                fill: 'var(--muted-foreground)',
                            }}
                            tickLine={false}
                            axisLine={false}
                            width={42}
                        />
                        <YAxis
                            yAxisId="count"
                            orientation="right"
                            allowDecimals={false}
                            domain={[0, 'auto']}
                            tick={{
                                fontSize: 11,
                                fill: 'var(--muted-foreground)',
                            }}
                            tickLine={false}
                            axisLine={false}
                            width={36}
                        />
                        <RechartsTooltip
                            contentStyle={{
                                backgroundColor: 'var(--surface)',
                                borderColor: 'var(--border)',
                                borderRadius: '0.75rem',
                                fontSize: '12px',
                            }}
                            formatter={(value, name) => {
                                if (name === 'Entries') {
                                    return [`${value ?? 0}`, 'Entries'];
                                }
                                if (value === null || value === undefined) {
                                    return ['Not enough data', String(name)];
                                }
                                return [
                                    formatAnalyticsRate(Number(value)),
                                    String(name),
                                ];
                            }}
                            labelFormatter={(_, payload) => {
                                const datum = payload?.[0]?.payload as
                                    TrendChartDatum | undefined;
                                if (!datum) return '';
                                return datum.isOngoing
                                    ? `${datum.rangeLabel} (includes ongoing period)`
                                    : datum.rangeLabel;
                            }}
                        />
                        <Bar
                            yAxisId="count"
                            dataKey="total_entries"
                            name="Entries"
                            fill="var(--border-strong)"
                            radius={[4, 4, 0, 0]}
                            maxBarSize={24}
                        />
                        {showParticipation ? (
                            <Line
                                yAxisId="rate"
                                type="monotone"
                                dataKey="participation_rate"
                                name="Participation"
                                stroke="var(--primary)"
                                strokeWidth={2}
                                dot={{ r: 3 }}
                                activeDot={{ r: 5 }}
                                connectNulls={false}
                            />
                        ) : null}
                        {showCompletion ? (
                            <Line
                                yAxisId="rate"
                                type="monotone"
                                dataKey="completion_rate"
                                name="Completion"
                                stroke="var(--success)"
                                strokeWidth={2}
                                dot={{ r: 3 }}
                                activeDot={{ r: 5 }}
                                connectNulls={false}
                            />
                        ) : null}
                        {showAverage ? (
                            <Line
                                yAxisId="rate"
                                type="monotone"
                                dataKey="average_normalized_progress"
                                name="Avg progress"
                                stroke="var(--warning)"
                                strokeWidth={2}
                                strokeDasharray="4 3"
                                dot={{ r: 2.5 }}
                                activeDot={{ r: 4.5 }}
                                connectNulls={false}
                            />
                        ) : null}
                    </ComposedChart>
                </ResponsiveContainer>
            </div>

            <ChartLegend
                ariaLabel="Performance trend legend"
                items={legendItems}
            />

            <div
                aria-live="polite"
                className="rounded-xl border border-border bg-surface-muted/35 px-4 py-3 text-xs text-muted-foreground"
            >
                {selectedDatum ? (
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold text-foreground">
                            {selectedDatum.from === selectedDatum.to
                                ? formatDateKeyLabel(selectedDatum.from)
                                : `${formatDateKeyLabel(selectedDatum.from)} – ${formatDateKeyLabel(selectedDatum.to)}`}
                            {selectedDatum.isOngoing
                                ? ' · Includes ongoing period'
                                : ''}
                        </span>
                        <span className="tabular-nums">
                            Participation:{' '}
                            <strong className="font-semibold text-foreground">
                                {formatAnalyticsRate(
                                    selectedDatum.participation_rate,
                                )}
                            </strong>{' '}
                            · Completion:{' '}
                            <strong className="font-semibold text-foreground">
                                {formatAnalyticsRate(
                                    selectedDatum.completion_rate,
                                )}
                            </strong>{' '}
                            · Avg progress:{' '}
                            <strong className="font-semibold text-foreground">
                                {formatAnalyticsRate(
                                    selectedDatum.average_normalized_progress,
                                )}
                            </strong>{' '}
                            · {selectedDatum.total_entries}{' '}
                            {selectedDatum.total_entries === 1
                                ? 'entry'
                                : 'entries'}
                        </span>
                    </div>
                ) : (
                    <span>
                        Tap or click any chart bucket or data table row to
                        inspect exact period rates and entry counts.
                    </span>
                )}
            </div>
        </div>
    );
}
