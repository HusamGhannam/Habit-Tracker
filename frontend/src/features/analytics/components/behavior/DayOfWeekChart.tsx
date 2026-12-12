import {
    Bar,
    BarChart,
    CartesianGrid,
    ResponsiveContainer,
    Tooltip as RechartsTooltip,
    XAxis,
    YAxis,
} from 'recharts';
import { formatDecimalString } from '@/lib/format/numbers';

export interface DayOfWeekDatum {
    label: string;
    shortLabel: string;
    entry_count: number;
    amount_numeric: number;
    amount_raw: string | null;
}

export interface DayOfWeekChartProps {
    data: readonly DayOfWeekDatum[];
    metric: 'count' | 'amount';
    singleUnit: string | null;
    selectedWeekday: string | null;
    onSelectWeekday: (datum: DayOfWeekDatum) => void;
}

export function DayOfWeekChart({
    data,
    metric,
    singleUnit,
    selectedWeekday,
    onSelectWeekday,
}: DayOfWeekChartProps) {
    const selected =
        (selectedWeekday
            ? data.find((item) => item.label === selectedWeekday)
            : null) ?? null;

    return (
        <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-medium text-foreground">
                    By day of week
                </h3>
                <span className="text-[11px] text-muted-foreground">
                    Monday – Sunday
                </span>
            </div>

            <div
                className="h-56 w-full"
                role="img"
                aria-label="Weekday activity distribution from Monday to Sunday"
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
                                    onSelectWeekday(match);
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
                            labelFormatter={(_, payload) =>
                                (
                                    payload?.[0]?.payload as
                                        DayOfWeekDatum | undefined
                                )?.label ?? ''
                            }
                            formatter={(_value, _name, item) => {
                                const datum = item?.payload as
                                    DayOfWeekDatum | undefined;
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
                            fill="var(--primary)"
                            radius={[4, 4, 0, 0]}
                            maxBarSize={32}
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
                            {selected.label}:
                        </span>{' '}
                        {selected.entry_count}{' '}
                        {selected.entry_count === 1 ? 'entry' : 'entries'}
                        {singleUnit !== null && selected.amount_raw !== null
                            ? ` (${formatDecimalString(selected.amount_raw)} ${singleUnit})`
                            : ''}
                    </>
                ) : (
                    'Tap a weekday bar or table row to inspect exact counts.'
                )}
            </p>
        </div>
    );
}
