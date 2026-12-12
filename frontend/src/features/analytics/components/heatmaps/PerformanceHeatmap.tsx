import {
    formatPerformanceCellRangeLabel,
    formatPerformanceCellStatusLabel,
} from '@/features/analytics/lib/analyticsFormatting';
import {
    type EnrichedPerformanceCell,
    formatDetailedPerformanceStatusLabel,
    groupPerformanceCellsByFrequency,
} from '@/features/analytics/lib/analyticsPresentation';
import { useTheme } from '@/hooks/useTheme';
import { getHabitCardTheme } from '@/lib/color/habit-color';
import {
    formatDecimalString,
    formatFrequencyLabel,
    formatPercentage,
} from '@/lib/format/numbers';
import { cn } from '@/lib/utils/cn';

export interface PerformanceHeatmapProps {
    enrichedCells: readonly EnrichedPerformanceCell[];
    selectedCellKey: string | null;
    onSelectCell: (key: string) => void;
    habitColor?: string;
    timezone: string;
    showTable: boolean;
}

export function PerformanceHeatmap({
    enrichedCells,
    selectedCellKey,
    onSelectCell,
    habitColor = '#2563EB',
    timezone,
    showTable,
}: PerformanceHeatmapProps) {
    const { isDark } = useTheme();
    const segments = groupPerformanceCellsByFrequency(enrichedCells, timezone);
    const hasFrequencyTransitions = segments.length > 1;

    return (
        <div className="space-y-4">
            <div
                className="space-y-4"
                role="list"
                aria-label="Tracking period performance cells"
            >
                {segments.map((segment) => (
                    <div key={segment.id} className="space-y-2.5">
                        {hasFrequencyTransitions ? (
                            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 pb-1.5 text-xs">
                                <span className="font-semibold text-foreground">
                                    {formatFrequencyLabel(segment.frequency)}{' '}
                                    tracking periods
                                </span>
                                <span className="tabular-nums text-muted-foreground">
                                    {segment.rangeLabel} ·{' '}
                                    {segment.cells.length}{' '}
                                    {segment.cells.length === 1
                                        ? 'period'
                                        : 'periods'}
                                </span>
                            </div>
                        ) : null}

                        <div className="grid gap-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                            {segment.cells.map((item) => {
                                const {
                                    key,
                                    cell,
                                    displayPercentage,
                                    paintPercentage,
                                    detailedState,
                                    amount,
                                    target,
                                    unit,
                                } = item;
                                const rangeLabel =
                                    formatPerformanceCellRangeLabel(
                                        cell,
                                        timezone,
                                    );
                                const shortStatus =
                                    formatDetailedPerformanceStatusLabel(
                                        detailedState,
                                    );
                                const fullStatus =
                                    formatPerformanceCellStatusLabel(cell);
                                const pctLabel =
                                    formatPercentage(displayPercentage);
                                const theme = getHabitCardTheme(
                                    habitColor,
                                    paintPercentage,
                                    isDark,
                                );

                                const useTintedSurface =
                                    detailedState === 'overachieved' ||
                                    detailedState === 'achieved' ||
                                    detailedState === 'in_progress' ||
                                    (detailedState === 'ongoing' &&
                                        paintPercentage > 0);

                                const active = selectedCellKey === key;

                                return (
                                    <div key={key} role="listitem">
                                        <button
                                            type="button"
                                            aria-pressed={active}
                                            onClick={() => onSelectCell(key)}
                                            onFocus={() => onSelectCell(key)}
                                            aria-label={`${rangeLabel}, ${formatFrequencyLabel(cell.period)}, ${fullStatus}, ${pctLabel}`}
                                            style={
                                                detailedState === 'ineligible'
                                                    ? {
                                                          backgroundImage:
                                                              'repeating-linear-gradient(-45deg, transparent, transparent 6px, var(--border) 6px, var(--border) 7px)',
                                                      }
                                                    : useTintedSurface
                                                      ? {
                                                            backgroundColor:
                                                                theme.surfaceBg,
                                                            borderColor:
                                                                theme.borderColor,
                                                            color: theme.foreground,
                                                        }
                                                      : undefined
                                            }
                                            className={cn(
                                                'flex min-h-16 w-full cursor-pointer flex-col justify-between gap-1 rounded-xl border p-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
                                                detailedState ===
                                                    'ineligible' &&
                                                    'border-border bg-surface-muted/40 text-foreground',
                                                detailedState === 'ongoing' &&
                                                    'border-dashed border-primary/70',
                                                detailedState === 'ongoing' &&
                                                    !useTintedSurface &&
                                                    'bg-surface text-foreground',
                                                detailedState === 'missed' &&
                                                    'border-border bg-surface-muted/50 text-muted-foreground',
                                                active &&
                                                    'ring-2 ring-ring ring-offset-1 ring-offset-surface',
                                            )}
                                        >
                                            <div className="flex items-start justify-between gap-2">
                                                <span className="text-xs font-semibold leading-snug">
                                                    {rangeLabel}
                                                </span>
                                                <span className="shrink-0 text-xs font-bold tabular-nums">
                                                    {pctLabel}
                                                </span>
                                            </div>

                                            <div className="flex items-center justify-between gap-2 text-[11px] opacity-90">
                                                <span className="truncate tabular-nums">
                                                    {amount !== null &&
                                                    target !== null &&
                                                    unit
                                                        ? `${formatDecimalString(amount)}/${formatDecimalString(target)} ${unit}`
                                                        : formatFrequencyLabel(
                                                              cell.period,
                                                          )}
                                                </span>
                                                <span className="shrink-0 font-medium">
                                                    {shortStatus}
                                                </span>
                                            </div>
                                        </button>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                ))}
            </div>

            {showTable ? (
                <div className="overflow-x-auto rounded-xl border border-border">
                    <table className="w-full border-collapse text-left text-xs">
                        <thead className="border-b border-border bg-surface-muted/60 text-muted-foreground">
                            <tr>
                                <th className="px-3 py-2 font-medium">
                                    Period
                                </th>
                                <th className="px-3 py-2 font-medium">
                                    Frequency
                                </th>
                                <th className="px-3 py-2 font-medium">
                                    Status
                                </th>
                                <th className="px-3 py-2 text-right font-medium">
                                    Amount / target
                                </th>
                                <th className="px-3 py-2 text-right font-medium">
                                    Progress
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                            {enrichedCells.map((item) => (
                                <tr key={item.key}>
                                    <td className="px-3 py-2 font-medium text-foreground">
                                        {formatPerformanceCellRangeLabel(
                                            item.cell,
                                            timezone,
                                        )}
                                    </td>
                                    <td className="px-3 py-2 text-muted-foreground">
                                        {formatFrequencyLabel(item.cell.period)}
                                    </td>
                                    <td className="px-3 py-2 text-foreground">
                                        {formatDetailedPerformanceStatusLabel(
                                            item.detailedState,
                                        )}
                                    </td>
                                    <td className="px-3 py-2 text-right tabular-nums text-muted-foreground">
                                        {item.amount !== null &&
                                        item.target !== null &&
                                        item.unit
                                            ? `${formatDecimalString(item.amount)} / ${formatDecimalString(item.target)} ${item.unit}`
                                            : '—'}
                                    </td>
                                    <td className="px-3 py-2 text-right tabular-nums text-foreground">
                                        {formatPercentage(
                                            item.displayPercentage,
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            ) : null}
        </div>
    );
}
