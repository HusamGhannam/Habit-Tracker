import {
    Bar,
    BarChart,
    CartesianGrid,
    ResponsiveContainer,
    Tooltip as RechartsTooltip,
    XAxis,
    YAxis,
} from 'recharts';
import { formatHourIntervalLabel } from '@/features/analytics/lib/analyticsPresentation';
import { formatDecimalString } from '@/lib/format/numbers';

export interface TimeOfDayDatum {
    label: string;
    shortLabel: string;
    entry_count: number;
    amount_numeric: number;
    amount_raw: string | null;
}

export interface TimeOfDayChartProps {
    data: readonly TimeOfDayDatum[];
    metric: 'count' | 'amount';
    singleUnit: string | null;
    timezone: string;
    selectedHour: string | null;
    onSelectHour: (datum: TimeOfDayDatum) => void;
}

export function TimeOfDayChart({
    data,
    metric,
    singleUnit,
    timezone,
    selectedHour,
    onSelectHour,
}: TimeOfDayChartProps) {
    const selected =
        (selectedHour
            ? data.find((item) => item.label === selectedHour)
            : null) ?? null;

    return (
        <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-medium text-foreground">
                    By time of day
                </h3>
                <span className="text-[11px] text-muted-foreground">
                    00:00 – 23:00 ({timezone})
                </span>
            </div>

            <div
                className="h-56 w-full"
                role="img"
                aria-label="Hourly activity distribution from 00:00 to 23:00"
            >
                <ResponsiveContainer
                    width="100%"
                    height="100%"
                    initialDimension={{ width: 480, height: 224 }}
                >
                    <BarChart
                        data={[...data]}
                        margin={{
                            top: 6,
                            right: 8,
                            left: 0,
                            bottom: 0,
                        }}
                        onClick={(state) => {
                            const activeLabel = state?.activeLabel;
                            if (typeof activeLabel === 'string') {
                                const match = data.find(
                                    (item) => item.shortLabel === activeLabel,
                                );
                                if (match) {
                                    onSelectHour(match);
                                }
                            }
                        }}
                    >
                        <CartesianGrid
                            strokeDasharray="3 3"
                            stroke="var(--border)"
                            vertical={false}
                        />
                        <XAxis
                            dataKey="shortLabel"
                            tick={{
                                fontSize: 11,
                                fill: 'var(--muted-foreground)',
                            }}
                            tickLine={false}
                            axisLine={{ stroke: 'var(--border)' }}
                            interval={2}
                        />
                        <YAxis
                            domain={[0, 'auto']}
                            allowDecimals={metric === 'amount'}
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
                            labelFormatter={(_, payload) => {
                                const raw =
                                    (
                                        payload?.[0]?.payload as
                                            TimeOfDayDatum | undefined
                                    )?.label ?? '';
                                return raw ? formatHourIntervalLabel(raw) : '';
                            }}
                            formatter={(_value, _name, item) => {
                                const datum = item?.payload as
                                    TimeOfDayDatum | undefined;
                                if (
                                    metric === 'amount' &&
                                    singleUnit &&
                                    datum?.amount_raw !== null &&
                                    datum?.amount_raw !== undefined
                                ) {
                                    return [
                                        `${formatDecimalString(datum.amount_raw)} ${singleUnit}`,
                                        `Amount (${singleUnit})`,
                                    ];
                                }
                                const count = datum?.entry_count ?? 0;
                                return [
                                    `${count} ${count === 1 ? 'entry' : 'entries'}`,
                                    'Logged entries',
                                ];
                            }}
                        />
                        <Bar
                            dataKey={
                                metric === 'amount'
                                    ? 'amount_numeric'
                                    : 'entry_count'
                            }
                            fill="var(--success)"
                            radius={[4, 4, 0, 0]}
                            maxBarSize={18}
                        />
                    </BarChart>
                </ResponsiveContainer>
            </div>

            <p
                aria-live="polite"
                className="min-h-4 text-xs tabular-nums text-muted-foreground"
            >
                {selected ? (
                    <>
                        <span className="font-semibold text-foreground">
                            {formatHourIntervalLabel(selected.label)}:
                        </span>{' '}
                        {selected.entry_count}{' '}
                        {selected.entry_count === 1 ? 'entry' : 'entries'}
                        {singleUnit !== null && selected.amount_raw !== null
                            ? ` (${formatDecimalString(selected.amount_raw)} ${singleUnit})`
                            : ''}
                    </>
                ) : (
                    'Tap an hour bar or table row to inspect exact counts.'
                )}
            </p>
        </div>
    );
}
