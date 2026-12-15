import { ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router';
import { buttonVariants } from '@/components/ui/Button';
import {
    type ActivityHeatmapGridDay,
    formatPerformanceCellRangeLabel,
    formatPerformanceCellStatusLabel,
} from '@/features/analytics/lib/analyticsFormatting';
import {
    buildHistoryDrilldownUrl,
    type EnrichedPerformanceCell,
    formatDetailedPerformanceStatusLabel,
} from '@/features/analytics/lib/analyticsPresentation';
import {
    formatDateKeyLabel,
    formatHalfOpenPeriodQueryRange,
    formatIneligibilityReason,
} from '@/lib/format/dates';
import {
    formatDecimalString,
    formatFrequencyLabel,
    formatPercentage,
} from '@/lib/format/numbers';
import { ICON_STROKE } from '@/lib/icons/habit-icons';
import { cn } from '@/lib/utils/cn';

export interface ActivityHeatmapCellDetailsProps {
    slot: ActivityHeatmapGridDay | null;
    timezone: string;
    habitId?: number | null;
    includeArchived?: boolean;
    filterContextLabel: string;
}

export function ActivityHeatmapCellDetails({
    slot,
    timezone,
    habitId,
    includeArchived = true,
    filterContextLabel,
}: ActivityHeatmapCellDetailsProps) {
    if (!slot || slot.status === 'outside_range') {
        return (
            <div
                aria-live="polite"
                className="rounded-xl border border-dashed border-border bg-surface-muted/30 px-4 py-3 text-xs text-muted-foreground"
            >
                Select or tap any calendar date to inspect its exact activity
                count and open matching records.
            </div>
        );
    }

    const fullDateLabel = formatDateKeyLabel(slot.calendarDate, {
        includeWeekday: true,
        monthStyle: 'long',
    });

    if (slot.status === 'future') {
        return (
            <div
                aria-live="polite"
                className="flex flex-col gap-1.5 rounded-xl border border-border bg-surface-muted/35 p-4"
            >
                <p className="text-sm font-semibold text-foreground">
                    {fullDateLabel}
                </p>
                <p className="text-xs text-muted-foreground">
                    Upcoming date · No tracking activity recorded yet ·{' '}
                    {filterContextLabel} · Timezone: {timezone}
                </p>
            </div>
        );
    }

    if (slot.status === 'unavailable' || !slot.cell) {
        return (
            <div
                aria-live="polite"
                className="flex flex-col gap-1.5 rounded-xl border border-border bg-surface-muted/35 p-4"
            >
                <p className="text-sm font-semibold text-foreground">
                    {fullDateLabel}
                </p>
                <p className="text-xs text-muted-foreground">
                    Activity data unavailable for this date (omitted from the
                    heatmap response, not zero) · {filterContextLabel} ·
                    Timezone: {timezone}
                </p>
            </div>
        );
    }

    const count = slot.cell.entry_count;
    const countLabel =
        count === 1 ? '1 activity performed' : `${count} activities performed`;

    const historyUrl = buildHistoryDrilldownUrl({
        from: slot.calendarDate,
        to: slot.calendarDate,
        habitId,
        includeArchived,
        view: 'activities',
    });

    return (
        <div
            aria-live="polite"
            className="flex flex-col gap-3 rounded-xl border border-border bg-surface-muted/35 p-4 sm:flex-row sm:items-center sm:justify-between"
        >
            <div className="space-y-1">
                <p className="text-sm font-semibold text-foreground">
                    {fullDateLabel}
                </p>
                <p className="text-xs tabular-nums text-muted-foreground">
                    <span className="font-semibold text-foreground">
                        {countLabel}
                    </span>{' '}
                    · {filterContextLabel} · Tracking timezone: {timezone}
                </p>
            </div>

            <Link
                to={historyUrl}
                className={cn(
                    buttonVariants({ variant: 'outline', size: 'sm' }),
                    'shrink-0 no-underline',
                )}
            >
                <span>View activities</span>
                <ArrowUpRight
                    className="h-3.5 w-3.5 shrink-0"
                    strokeWidth={ICON_STROKE}
                    aria-hidden="true"
                />
            </Link>
        </div>
    );
}

export interface PerformanceHeatmapCellDetailsProps {
    enrichedCell: EnrichedPerformanceCell | null;
    timezone: string;
    habitId?: number | null;
}

export function PerformanceHeatmapCellDetails({
    enrichedCell,
    timezone,
    habitId,
}: PerformanceHeatmapCellDetailsProps) {
    if (!enrichedCell) {
        return (
            <div
                aria-live="polite"
                className="rounded-xl border border-dashed border-border bg-surface-muted/30 px-4 py-3 text-xs text-muted-foreground"
            >
                Select or focus any tracking period tile to inspect target vs.
                recorded effort, uncapped percentage, and eligibility details.
            </div>
        );
    }

    const { cell, displayPercentage, detailedState, amount, target, unit } =
        enrichedCell;
    const rangeLabel = formatPerformanceCellRangeLabel(cell, timezone);
    const detailedStatus = formatDetailedPerformanceStatusLabel(detailedState);
    const fullStatus = formatPerformanceCellStatusLabel(cell);
    const queryRange = formatHalfOpenPeriodQueryRange(
        cell.starts_at,
        cell.ends_at,
        timezone,
    );

    const activitiesHref = queryRange
        ? buildHistoryDrilldownUrl({
              from: queryRange.from,
              to: queryRange.to,
              habitId,
              view: 'activities',
          })
        : null;

    const periodsHref = queryRange
        ? buildHistoryDrilldownUrl({
              from: queryRange.from,
              to: queryRange.to,
              habitId,
              view: 'periods',
          })
        : null;

    return (
        <div
            aria-live="polite"
            className="space-y-3 rounded-xl border border-border bg-surface-muted/35 p-4"
        >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-semibold text-foreground">
                            {rangeLabel}
                        </p>
                        <span className="text-xs font-medium text-muted-foreground">
                            · {formatFrequencyLabel(cell.period)} ·{' '}
                            {detailedStatus}
                        </span>
                    </div>

                    <p className="text-xs tabular-nums text-muted-foreground">
                        {amount !== null && target !== null && unit ? (
                            <>
                                Recorded{' '}
                                <span className="font-semibold text-foreground">
                                    {formatDecimalString(amount)} /{' '}
                                    {formatDecimalString(target)} {unit}
                                </span>{' '}
                                · Achievement:{' '}
                                <span className="font-semibold text-foreground">
                                    {formatPercentage(displayPercentage)}
                                </span>
                                {displayPercentage > 100
                                    ? ' (exceeded target)'
                                    : ''}
                            </>
                        ) : (
                            <>
                                Progress:{' '}
                                <span className="font-semibold text-foreground">
                                    {formatPercentage(displayPercentage)}
                                </span>{' '}
                                · {fullStatus}
                            </>
                        )}
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    {activitiesHref ? (
                        <Link
                            to={activitiesHref}
                            className={cn(
                                buttonVariants({
                                    variant: 'outline',
                                    size: 'sm',
                                }),
                                'no-underline',
                            )}
                        >
                            <span>View activities</span>
                            <ArrowUpRight
                                className="h-3.5 w-3.5 shrink-0"
                                strokeWidth={ICON_STROKE}
                                aria-hidden="true"
                            />
                        </Link>
                    ) : null}
                    {periodsHref ? (
                        <Link
                            to={periodsHref}
                            className={cn(
                                buttonVariants({
                                    variant: 'ghost',
                                    size: 'sm',
                                }),
                                'no-underline',
                            )}
                        >
                            <span>Period history</span>
                        </Link>
                    ) : null}
                </div>
            </div>

            {!cell.eligible ? (
                <div className="border-t border-border/70 pt-2.5 text-xs text-muted-foreground">
                    <span className="font-medium text-foreground">
                        Excluded from consistency metrics:
                    </span>{' '}
                    {enrichedCell.ineligibilityReasons.length > 0
                        ? enrichedCell.ineligibilityReasons
                              .map((reason) =>
                                  formatIneligibilityReason(reason),
                              )
                              .join(' ')
                        : 'This period was interrupted or only partially active, so it does not count toward streaks or completion rates.'}
                </div>
            ) : null}
        </div>
    );
}
