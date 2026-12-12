import {
    Bar,
    BarChart,
    CartesianGrid,
    ReferenceArea,
    ResponsiveContainer,
    Tooltip as RechartsTooltip,
    XAxis,
    YAxis,
} from 'recharts';
import type { TrendChartDatum } from '@/features/analytics/components/trends/PerformanceTrendChart';
import type { TargetTransitionSummaryItem } from '@/features/analytics/lib/analyticsPresentation';
import { formatDateKeyLabel } from '@/lib/format/dates';
import { formatDecimalString } from '@/lib/format/numbers';

export interface EffortTrendChartProps {
    data: readonly TrendChartDatum[];
    unit: string;
    habitColor?: string;
    targetTransitions: readonly TargetTransitionSummaryItem[];
    selectedRangeLabel: string | null;
    onSelectBucket: (datum: TrendChartDatum) => void;
}

export function EffortTrendChart({
    data,
    unit,
    habitColor = 'var(--primary)',
    targetTransitions,
    selectedRangeLabel,
    onSelectBucket,
}: EffortTrendChartProps) {
    const ongoingBuckets = data.filter((item) => item.isOngoing);
    const selectedDatum =
        (selectedRangeLabel
            ? data.find((item) => item.rangeLabel === selectedRangeLabel)
            : null) ?? null;

    return (
        <div className="space-y-3">
            {targetTransitions.length > 0 ? (
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg bg-surface-muted/45 px-3 py-2 text-xs text-muted-foreground">
                    <span className="font-medium text-foreground">
                        {targetTransitions.length > 1
                            ? 'Target timeline:'
                            : 'Target:'}
                    </span>
                    {targetTransitions.map((item, idx) => (
                        <span key={item.id} className="tabular-nums">
                            {idx > 0 ? '→ ' : ''}
                            {item.validityLabel}:{' '}
                            <strong className="font-medium text-foreground">
                                {item.amountLabel}
                            </strong>{' '}
                            ({item.frequencyLabel})
                        </span>
                    ))}
                </div>
            ) : null}

            <div
                className="h-72 w-full"
                role="img"
                aria-label={`Effort trend chart in ${unit} across ${data.length} buckets`}
            >
                <ResponsiveContainer
                    width="100%"
                    height="100%"
                    initialDimension={{ width: 640, height: 280 }}
                >
                    <BarChart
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
                                key={`effort-ongoing-${bucketItem.rangeLabel}`}
                                x1={bucketItem.label}
                                x2={bucketItem.label}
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
                            domain={[0, 'auto']}
                            tick={{
                                fontSize: 11,
                                fill: 'var(--muted-foreground)',
                            }}
                            tickLine={false}
                            axisLine={false}
                            width={48}
                        />
                        <RechartsTooltip
                            contentStyle={{
                                backgroundColor: 'var(--surface)',
                                borderColor: 'var(--border)',
                                borderRadius: '0.75rem',
                                fontSize: '12px',
                            }}
                            formatter={(_value, _name, item) => {
                                const datum = item?.payload as
                                    TrendChartDatum | undefined;
                                const formatted = datum?.total_amount_raw
                                    ? formatDecimalString(
                                          datum.total_amount_raw,
                                      )
                                    : '0';
                                return [
                                    `${formatted} ${unit}`,
                                    `Recorded effort`,
                                ];
                            }}
                            labelFormatter={(_, payload) => {
                                const datum = payload?.[0]?.payload as
                                    TrendChartDatum | undefined;
                                if (!datum) return '';
                                return datum.isOngoing
                                    ? `${datum.rangeLabel} (ongoing)`
                                    : datum.rangeLabel;
                            }}
                        />
                        <Bar
                            dataKey="total_amount_numeric"
                            name={`Total (${unit})`}
                            fill={habitColor}
                            radius={[4, 4, 0, 0]}
                            maxBarSize={32}
                        />
                    </BarChart>
                </ResponsiveContainer>
            </div>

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
                            Recorded effort:{' '}
                            <strong className="font-semibold text-foreground">
                                {selectedDatum.total_amount_raw !== null
                                    ? `${formatDecimalString(selectedDatum.total_amount_raw)} ${unit}`
                                    : `0 ${unit}`}
                            </strong>{' '}
                            · {selectedDatum.total_entries}{' '}
                            {selectedDatum.total_entries === 1
                                ? 'entry'
                                : 'entries'}
                        </span>
                    </div>
                ) : (
                    <span>
                        Displays uncapped recorded effort in {unit}. Select any
                        bucket or table row to inspect exact values.
                    </span>
                )}
            </div>
        </div>
    );
}
