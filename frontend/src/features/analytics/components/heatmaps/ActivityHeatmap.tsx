import { useMemo, useState } from 'react';
import { HeatmapCalendar } from '@/features/analytics/components/heatmaps/HeatmapCalendar';
import type { ActivityHeatmapGridDay } from '@/features/analytics/lib/analyticsFormatting';
import {
    type ActivityHeatmapSummary,
    type ActivityHeatmapWeekColumn,
} from '@/features/analytics/lib/analyticsPresentation';
import type { ActivityCell } from '@/features/analytics/types/analytics.types';
import { formatDateKeyLabel } from '@/lib/format/dates';

export interface ActivityHeatmapProps {
    cells: readonly ActivityCell[];
    columns: readonly ActivityHeatmapWeekColumn[];
    summary: ActivityHeatmapSummary;
    selectedDate: string | null;
    onSelectSlot: (slot: ActivityHeatmapGridDay) => void;
    showTable: boolean;
}

export function ActivityHeatmap({
    cells,
    columns,
    summary,
    selectedDate,
    onSelectSlot,
    showTable,
}: ActivityHeatmapProps) {
    const [inspectedSlot, setInspectedSlot] =
        useState<ActivityHeatmapGridDay | null>(null);

    const inspectedReadout = useMemo(() => {
        if (!inspectedSlot || inspectedSlot.status === 'outside_range') {
            return null;
        }
        const dateLabel = formatDateKeyLabel(inspectedSlot.calendarDate, {
            includeWeekday: true,
            monthStyle: 'long',
        });
        if (inspectedSlot.status === 'future') {
            return `${dateLabel} · Upcoming date`;
        }
        if (inspectedSlot.status === 'unavailable' || !inspectedSlot.cell) {
            return `${dateLabel} · Data unavailable`;
        }
        const count = inspectedSlot.cell.entry_count;
        return `${dateLabel} · ${count} ${count === 1 ? 'activity' : 'activities'} performed`;
    }, [inspectedSlot]);

    return (
        <div className="space-y-3">
            {/* Compact authoritative summary */}
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs">
                {summary.isComplete ? (
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 tabular-nums text-muted-foreground">
                        <span>
                            <strong className="font-semibold text-foreground">
                                {summary.totalActivities}
                            </strong>{' '}
                            {summary.totalActivities === 1
                                ? 'activity'
                                : 'activities'}{' '}
                            recorded
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>
                            <strong className="font-semibold text-foreground">
                                {summary.activeDays}
                            </strong>{' '}
                            active {summary.activeDays === 1 ? 'day' : 'days'}{' '}
                            of {summary.observedDays} observed
                        </span>
                    </div>
                ) : (
                    <p className="tabular-nums text-muted-foreground">
                        Partial coverage: {summary.observedDays} of{' '}
                        {summary.expectedHistoricalDays} historical days
                        available ({summary.missingDays} unavailable)
                    </p>
                )}

                {inspectedReadout ? (
                    <p
                        aria-live="polite"
                        className="truncate font-medium tabular-nums text-foreground"
                    >
                        {inspectedReadout}
                    </p>
                ) : null}
            </div>

            <HeatmapCalendar
                columns={columns}
                selectedDate={selectedDate}
                onSelectSlot={onSelectSlot}
                onInspectSlot={setInspectedSlot}
            />

            {showTable ? (
                <div className="max-h-64 overflow-y-auto rounded-xl border border-border">
                    <table className="w-full border-collapse text-left text-xs">
                        <thead className="sticky top-0 border-b border-border bg-surface-muted text-muted-foreground">
                            <tr>
                                <th className="px-3 py-2 font-medium">Date</th>
                                <th className="px-3 py-2 text-right font-medium">
                                    Activities performed
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                            {[...cells].reverse().map((cell) => (
                                <tr key={cell.date}>
                                    <td className="px-3 py-1.5 text-foreground">
                                        {formatDateKeyLabel(cell.date, {
                                            includeWeekday: true,
                                            monthStyle: 'long',
                                        })}
                                    </td>
                                    <td className="px-3 py-1.5 text-right tabular-nums text-foreground">
                                        {cell.entry_count}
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
