import { useMemo, useState } from 'react';
import {
    ChartContainer,
    ChartEmptyState,
    ChartErrorState,
    ChartSkeleton,
} from '@/components/charts';
import { Button } from '@/components/ui/Button';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { BehaviorSummary } from '@/features/analytics/components/behavior/BehaviorSummary';
import {
    DayOfWeekChart,
    type DayOfWeekDatum,
} from '@/features/analytics/components/behavior/DayOfWeekChart';
import {
    TimeOfDayChart,
    type TimeOfDayDatum,
} from '@/features/analytics/components/behavior/TimeOfDayChart';
import type { Behavior } from '@/features/analytics/types/analytics.types';
import { normalizeApiError } from '@/lib/api/errors';
import { formatDecimalString } from '@/lib/format/numbers';
import { parseNonNegativeDecimalToScaled } from '@/lib/measurement/units';
import { cn } from '@/lib/utils/cn';

export interface BehaviorPatternsSectionProps {
    behavior?: Behavior | null;
    timezone: string;
    isLoading: boolean;
    isFetching?: boolean;
    isError: boolean;
    error: unknown;
    onRetry: () => void;
}

type BehaviorMetricView = 'count' | 'amount';

function toNumericAmount(raw: string | null): number {
    if (raw === null) return 0;
    const scaled = parseNonNegativeDecimalToScaled(raw);
    if (scaled === null) return 0;
    return Number(scaled) / 1000;
}

export function BehaviorPatternsSection({
    behavior,
    timezone,
    isLoading,
    isFetching = false,
    isError,
    error,
    onRetry,
}: BehaviorPatternsSectionProps) {
    const [metricView, setMetricView] = useState<BehaviorMetricView>('count');
    const [showTable, setShowTable] = useState(false);
    const [selectedWeekday, setSelectedWeekday] = useState<string | null>(null);
    const [selectedHour, setSelectedHour] = useState<string | null>(null);

    const singleUnit = behavior?.unit ?? null;
    const activeMetric: BehaviorMetricView =
        singleUnit !== null ? metricView : 'count';

    const weekdayData: DayOfWeekDatum[] = useMemo(
        () =>
            (behavior?.day_of_week ?? []).map((bin) => ({
                label: bin.label,
                shortLabel: bin.label.slice(0, 3),
                entry_count: bin.entry_count,
                amount_numeric: toNumericAmount(bin.amount),
                amount_raw: bin.amount,
            })),
        [behavior?.day_of_week],
    );

    const hourlyData: TimeOfDayDatum[] = useMemo(
        () =>
            (behavior?.time_of_day ?? []).map((bin) => ({
                label: bin.label,
                shortLabel: bin.label.slice(0, 2),
                entry_count: bin.entry_count,
                amount_numeric: toNumericAmount(bin.amount),
                amount_raw: bin.amount,
            })),
        [behavior?.time_of_day],
    );

    const totalBehaviorEntries = weekdayData.reduce(
        (sum, item) => sum + item.entry_count,
        0,
    );

    return (
        <ChartContainer
            title="Behavioral patterns"
            subtitle={
                singleUnit !== null
                    ? `Grouped by historical local weekday and hour in ${timezone}.`
                    : `Logging frequency, not effort — grouped by historical local weekday and hour in ${timezone}.`
            }
            isLoading={isLoading && !behavior}
            isFetching={isFetching}
            isError={isError}
            isEmpty={totalBehaviorEntries === 0}
            loadingFallback={
                <ChartSkeleton
                    variant="dual"
                    ariaLabel="Loading behavioral patterns"
                />
            }
            errorFallback={
                <ChartErrorState
                    title="Couldn’t load behavioral patterns"
                    description={normalizeApiError(error).message}
                    onRetry={onRetry}
                />
            }
            emptyFallback={
                <ChartEmptyState
                    title="No behavioral timing data in this range"
                    description="Activity logged during this range will appear here grouped by weekday and hour."
                />
            }
            controls={
                <>
                    {singleUnit !== null ? (
                        <SegmentedControl
                            ariaLabel="Behavior chart metric"
                            options={[
                                { value: 'count', label: 'Entries' },
                                {
                                    value: 'amount',
                                    label: `Amount (${singleUnit})`,
                                },
                            ]}
                            value={activeMetric}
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
        >
            <div className="space-y-5">
                <BehaviorSummary behavior={behavior} timezone={timezone} />

                <div className="grid gap-6 lg:grid-cols-2">
                    <DayOfWeekChart
                        data={weekdayData}
                        metric={activeMetric}
                        singleUnit={singleUnit}
                        selectedWeekday={selectedWeekday}
                        onSelectWeekday={(datum) =>
                            setSelectedWeekday(datum.label)
                        }
                    />

                    <TimeOfDayChart
                        data={hourlyData}
                        metric={activeMetric}
                        singleUnit={singleUnit}
                        timezone={timezone}
                        selectedHour={selectedHour}
                        onSelectHour={(datum) => setSelectedHour(datum.label)}
                    />
                </div>

                {showTable ? (
                    <div className="grid gap-4 lg:grid-cols-2">
                        <div className="overflow-x-auto rounded-xl border border-border">
                            <table className="w-full border-collapse text-left text-xs">
                                <thead className="border-b border-border bg-surface-muted/60 text-muted-foreground">
                                    <tr>
                                        <th className="px-3 py-2 font-medium">
                                            Weekday
                                        </th>
                                        <th className="px-3 py-2 text-right font-medium">
                                            Entries
                                        </th>
                                        {singleUnit !== null ? (
                                            <th className="px-3 py-2 text-right font-medium">
                                                Amount ({singleUnit})
                                            </th>
                                        ) : null}
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-border">
                                    {weekdayData.map((row) => (
                                        <tr
                                            key={row.label}
                                            onClick={() =>
                                                setSelectedWeekday(row.label)
                                            }
                                            className={cn(
                                                'cursor-pointer hover:bg-surface-hover/60',
                                                selectedWeekday === row.label &&
                                                    'bg-selected/50',
                                            )}
                                        >
                                            <td className="px-3 py-1.5 font-medium text-foreground">
                                                {row.label}
                                            </td>
                                            <td className="px-3 py-1.5 text-right tabular-nums text-foreground">
                                                {row.entry_count}
                                            </td>
                                            {singleUnit !== null ? (
                                                <td className="px-3 py-1.5 text-right tabular-nums text-foreground">
                                                    {row.amount_raw !== null
                                                        ? formatDecimalString(
                                                              row.amount_raw,
                                                          )
                                                        : '—'}
                                                </td>
                                            ) : null}
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        <div className="max-h-64 overflow-y-auto rounded-xl border border-border">
                            <table className="w-full border-collapse text-left text-xs">
                                <thead className="sticky top-0 border-b border-border bg-surface-muted text-muted-foreground">
                                    <tr>
                                        <th className="px-3 py-2 font-medium">
                                            Hour
                                        </th>
                                        <th className="px-3 py-2 text-right font-medium">
                                            Entries
                                        </th>
                                        {singleUnit !== null ? (
                                            <th className="px-3 py-2 text-right font-medium">
                                                Amount ({singleUnit})
                                            </th>
                                        ) : null}
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-border">
                                    {hourlyData.map((row) => (
                                        <tr
                                            key={row.label}
                                            onClick={() =>
                                                setSelectedHour(row.label)
                                            }
                                            className={cn(
                                                'cursor-pointer hover:bg-surface-hover/60',
                                                selectedHour === row.label &&
                                                    'bg-selected/50',
                                            )}
                                        >
                                            <td className="px-3 py-1.5 font-medium tabular-nums text-foreground">
                                                {row.label}
                                            </td>
                                            <td className="px-3 py-1.5 text-right tabular-nums text-foreground">
                                                {row.entry_count}
                                            </td>
                                            {singleUnit !== null ? (
                                                <td className="px-3 py-1.5 text-right tabular-nums text-foreground">
                                                    {row.amount_raw !== null
                                                        ? formatDecimalString(
                                                              row.amount_raw,
                                                          )
                                                        : '—'}
                                                </td>
                                            ) : null}
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                ) : null}
            </div>
        </ChartContainer>
    );
}
