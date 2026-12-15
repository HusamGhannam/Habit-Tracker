import {
    type ActivityHeatmapGridDay,
    buildActivityHeatmapWeeks,
    type BuildActivityHeatmapOptions,
} from '@/features/analytics/lib/analyticsFormatting';
import type {
    ActivityCell,
    Behavior,
    PerformanceCell,
    TrendPoint,
} from '@/features/analytics/types/analytics.types';
import type {
    Period,
    Target,
    TrackingFrequency,
} from '@/features/habits/types/habit.types';
import {
    formatHalfOpenPeriodRange,
    formatTargetValidityRange,
} from '@/lib/format/dates';
import {
    formatDecimalString,
    formatFrequencyLabel,
} from '@/lib/format/numbers';

export interface ActivityHeatmapWeekColumn {
    weekIndex: number;
    days: ActivityHeatmapGridDay[];
    monthLabel: string | null;
}

export interface ActivityHeatmapSummary {
    totalActivities: number;
    activeDays: number;
    observedDays: number;
    expectedHistoricalDays: number;
    missingDays: number;
    futureDays: number;
    maxDailyCount: number;
    isComplete: boolean;
}

const MONTH_ABBR = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
] as const;

function getCalendarMonthLabel(monthKey: string, includeYear: boolean): string {
    const [year = '2026', month = '01'] = monthKey.split('-');
    const monthIndex = Number.parseInt(month, 10) - 1;
    const abbr = MONTH_ABBR[monthIndex] ?? month;
    return includeYear ? `${abbr} '${year.slice(2)}` : abbr;
}

function resolveWeekAnchorMonthKey(
    days: readonly ActivityHeatmapGridDay[],
    weekIndex: number,
): string | null {
    const inRange = days.filter((slot) => slot.status !== 'outside_range');
    if (inRange.length === 0) return null;

    if (weekIndex === 0) {
        const counts = new Map<string, number>();
        for (const slot of inRange) {
            const mk = slot.calendarDate.slice(0, 7);
            counts.set(mk, (counts.get(mk) ?? 0) + 1);
        }
        let bestKey = inRange[0]!.calendarDate.slice(0, 7);
        let bestCount = 0;
        for (const [mk, count] of counts.entries()) {
            if (count > bestCount) {
                bestKey = mk;
                bestCount = count;
            }
        }
        return bestKey;
    }

    // If the 1st of a month falls on Mon–Thu (majority of week), anchor label here
    const firstOfMonth = inRange.find(
        (slot) => slot.calendarDate.endsWith('-01') && slot.weekdayIndex <= 3,
    );
    if (firstOfMonth) {
        return firstOfMonth.calendarDate.slice(0, 7);
    }

    // Otherwise use Thursday if in-range, else modal in-range month
    const thu = days[3];
    if (thu && thu.status !== 'outside_range') {
        return thu.calendarDate.slice(0, 7);
    }

    const counts = new Map<string, number>();
    for (const slot of inRange) {
        const mk = slot.calendarDate.slice(0, 7);
        counts.set(mk, (counts.get(mk) ?? 0) + 1);
    }
    let bestKey = inRange[inRange.length - 1]!.calendarDate.slice(0, 7);
    let bestCount = 0;
    for (const [mk, count] of counts.entries()) {
        if (count > bestCount) {
            bestKey = mk;
            bestCount = count;
        }
    }
    return bestKey;
}

/**
 * Wraps buildActivityHeatmapWeeks with Monday–Sunday week column month headers
 * aligned to calendar week boundaries across partial weeks, month transitions,
 * and year rollovers without overlapping adjacent labels.
 */
export function buildActivityHeatmapColumns(
    cells: readonly ActivityCell[],
    options?: BuildActivityHeatmapOptions,
): ActivityHeatmapWeekColumn[] {
    const weeks = buildActivityHeatmapWeeks(cells, options);
    if (weeks.length === 0) return [];

    let previousMonthKey: string | null = null;
    let previousYear: string | null = null;

    const columns = weeks.map((days, weekIndex) => {
        const anchorMonthKey = resolveWeekAnchorMonthKey(days, weekIndex);
        if (!anchorMonthKey) {
            return { weekIndex, days, monthLabel: null };
        }

        const [year = '2026'] = anchorMonthKey.split('-');
        const showLabel = previousMonthKey !== anchorMonthKey;
        const includeYear = previousYear !== null && previousYear !== year;

        previousMonthKey = anchorMonthKey;
        previousYear = year;

        return {
            weekIndex,
            days,
            monthLabel: showLabel
                ? getCalendarMonthLabel(anchorMonthKey, includeYear)
                : null,
        };
    });

    // Prevent label crowding in dense multi-month grids (> 14 weeks) when week 0
    // is a partial sliver immediately followed by a new month in week 1.
    if (
        columns.length > 14 &&
        columns[0]?.monthLabel &&
        columns[1]?.monthLabel
    ) {
        columns[0] = {
            ...columns[0],
            monthLabel: null,
        };
    }

    return columns;
}

export function summarizeActivityHeatmap(
    columns: readonly ActivityHeatmapWeekColumn[],
): ActivityHeatmapSummary {
    let totalActivities = 0;
    let activeDays = 0;
    let observedDays = 0;
    let missingDays = 0;
    let futureDays = 0;
    let maxDailyCount = 0;

    for (const column of columns) {
        for (const slot of column.days) {
            if (slot.status === 'outside_range') continue;
            if (slot.status === 'future') {
                futureDays += 1;
                continue;
            }
            if (slot.status === 'unavailable') {
                missingDays += 1;
                continue;
            }
            if (slot.cell) {
                observedDays += 1;
                const count = Math.max(0, slot.cell.entry_count);
                totalActivities += count;
                if (count > 0) activeDays += 1;
                if (count > maxDailyCount) maxDailyCount = count;
            }
        }
    }

    const expectedHistoricalDays = observedDays + missingDays;
    return {
        totalActivities,
        activeDays,
        observedDays,
        expectedHistoricalDays,
        missingDays,
        futureDays,
        maxDailyCount,
        isComplete: observedDays > 0 && missingDays === 0,
    };
}

export function buildHistoryDrilldownUrl(options: {
    from: string;
    to: string;
    habitId?: number | null;
    includeArchived?: boolean;
    view?: 'activities' | 'periods';
}): string {
    const params = new URLSearchParams();
    if (options.view === 'periods') {
        params.set('view', 'periods');
    }
    if (options.habitId && options.habitId > 0) {
        params.set('habit_id', String(options.habitId));
    }
    if (options.includeArchived === false) {
        params.set('archived', 'false');
    }
    params.set('preset', 'custom');
    params.set('from', options.from);
    params.set('to', options.to);
    return `/history?${params.toString()}`;
}

export type DetailedPerformanceCellState =
    | 'ineligible'
    | 'ongoing'
    | 'overachieved'
    | 'achieved'
    | 'in_progress'
    | 'missed';

export interface EnrichedPerformanceCell {
    key: string;
    cell: PerformanceCell;
    periodDetail: Period | null;
    displayPercentage: number;
    paintPercentage: number;
    detailedState: DetailedPerformanceCellState;
    amount: string | null;
    target: string | null;
    unit: string | null;
    ineligibilityReasons: string[];
}

export function resolveDetailedPerformanceCellState(
    cell: PerformanceCell,
    displayPercentage: number,
): DetailedPerformanceCellState {
    if (!cell.eligible) {
        return 'ineligible';
    }
    if (cell.state === 'ongoing') {
        return 'ongoing';
    }
    if (displayPercentage > 100) {
        return 'overachieved';
    }
    if (displayPercentage >= 100) {
        return 'achieved';
    }
    if (displayPercentage > 0) {
        return 'in_progress';
    }
    return 'missed';
}

export function formatDetailedPerformanceStatusLabel(
    state: DetailedPerformanceCellState,
): string {
    switch (state) {
        case 'ineligible':
            return 'Not counted';
        case 'ongoing':
            return 'Ongoing';
        case 'overachieved':
            return 'Exceeded';
        case 'achieved':
            return 'Achieved';
        case 'in_progress':
            return 'In progress';
        case 'missed':
            return 'Missed';
    }
}

export function buildPerformanceCellKey(cell: PerformanceCell): string {
    return `${cell.period}::${cell.starts_at}::${cell.ends_at}`;
}

export function enrichPerformanceCells(
    cells: readonly PerformanceCell[],
    periods?: readonly Period[] | null,
    habitUnit?: string | null,
): EnrichedPerformanceCell[] {
    const periodMap = new Map<string, Period>();
    if (periods) {
        for (const period of periods) {
            periodMap.set(
                `${period.period}::${period.starts_at}::${period.ends_at}`,
                period,
            );
        }
    }

    return cells.map((cell) => {
        const key = buildPerformanceCellKey(cell);
        const detail = periodMap.get(key) ?? null;
        const displayPercentage = detail ? detail.percentage : cell.percentage;
        const paintPercentage = Math.min(100, Math.max(0, displayPercentage));

        return {
            key,
            cell,
            periodDetail: detail,
            displayPercentage,
            paintPercentage,
            detailedState: resolveDetailedPerformanceCellState(
                cell,
                displayPercentage,
            ),
            amount: detail?.amount ?? null,
            target: detail?.target ?? null,
            unit: habitUnit ?? null,
            ineligibilityReasons: detail?.ineligibility_reasons ?? [],
        };
    });
}

export interface PerformanceFrequencySegment {
    id: string;
    frequency: TrackingFrequency;
    rangeLabel: string;
    cells: EnrichedPerformanceCell[];
}

/**
 * Groups contiguous tracking periods by their historical frequency so
 * transitions (e.g., daily -> weekly) stay cleanly separated without mixing
 * different period scales or fabricating sub-targets.
 */
export function groupPerformanceCellsByFrequency(
    cells: readonly EnrichedPerformanceCell[],
    timezone: string,
): PerformanceFrequencySegment[] {
    if (cells.length === 0) return [];

    const ordered = [...cells].sort(
        (a, b) => Date.parse(a.cell.starts_at) - Date.parse(b.cell.starts_at),
    );

    const segments: PerformanceFrequencySegment[] = [];

    for (const item of ordered) {
        const last = segments[segments.length - 1];
        if (!last || last.frequency !== item.cell.period) {
            segments.push({
                id: `${item.cell.period}-${segments.length}`,
                frequency: item.cell.period,
                rangeLabel: '',
                cells: [item],
            });
        } else {
            last.cells.push(item);
        }
    }

    return segments.map((segment) => {
        const first = segment.cells[0]!.cell;
        const last = segment.cells[segment.cells.length - 1]!.cell;
        const startLabel = formatHalfOpenPeriodRange(
            first.starts_at,
            first.ends_at,
            first.period,
            timezone,
        );
        const endLabel = formatHalfOpenPeriodRange(
            last.starts_at,
            last.ends_at,
            last.period,
            timezone,
        );
        return {
            ...segment,
            rangeLabel:
                segment.cells.length === 1
                    ? startLabel
                    : `${startLabel} – ${endLabel}`,
        };
    });
}

export function detectOngoingTrendBucket(
    point: Pick<TrendPoint, 'from' | 'to'>,
    referenceDateKey: string,
): boolean {
    if (!referenceDateKey) return false;
    return point.from <= referenceDateKey && point.to >= referenceDateKey;
}

export interface TargetTransitionSummaryItem {
    id: number;
    amountLabel: string;
    frequencyLabel: string;
    validityLabel: string;
    effectiveFromDateKey: string;
}

export function buildTargetTransitionNotes(
    targets: readonly Target[] | undefined,
    currentTarget: Target | null | undefined,
    unit: string | null | undefined,
    timezone: string,
): TargetTransitionSummaryItem[] {
    const byId = new Map<number, Target>();
    if (targets) {
        for (const item of targets) {
            byId.set(item.id, item);
        }
    }
    if (currentTarget) {
        byId.set(currentTarget.id, currentTarget);
    }

    const sorted = Array.from(byId.values()).sort(
        (a, b) => Date.parse(a.effective_from) - Date.parse(b.effective_from),
    );

    return sorted.map((target) => ({
        id: target.id,
        amountLabel: `${formatDecimalString(target.amount)}${unit ? ` ${unit}` : ''}`,
        frequencyLabel: formatFrequencyLabel(target.period).toLowerCase(),
        validityLabel: formatTargetValidityRange(
            target.effective_from,
            target.effective_until,
            timezone,
        ),
        effectiveFromDateKey: target.effective_from.slice(0, 10),
    }));
}

export function formatHourIntervalLabel(hourLabel: string): string {
    const hourNum = Number.parseInt(hourLabel.slice(0, 2), 10);
    if (!Number.isFinite(hourNum) || hourNum < 0 || hourNum > 23) {
        return hourLabel;
    }
    const hh = String(hourNum).padStart(2, '0');
    return `${hh}:00–${hh}:59`;
}

export interface BehaviorSummaryInsights {
    totalEntries: number;
    activeWeekdaysCount: number;
    peakWeekdays: string[];
    peakWeekdayCount: number;
    peakHours: string[];
    peakHourCount: number;
    headlineWeekdayText: string;
    headlineHourText: string;
    timezone: string;
}

function formatEntryCountNoun(count: number): string {
    return `${count} ${count === 1 ? 'entry' : 'entries'}`;
}

/**
 * Computes strictly factual peak weekday and peak local hour summaries,
 * handling ties and zero-entry datasets cleanly without unsupported advice.
 */
export function buildBehaviorSummary(
    behavior: Behavior | null | undefined,
    timezone: string,
): BehaviorSummaryInsights {
    if (!behavior) {
        return {
            totalEntries: 0,
            activeWeekdaysCount: 0,
            peakWeekdays: [],
            peakWeekdayCount: 0,
            peakHours: [],
            peakHourCount: 0,
            headlineWeekdayText: 'No behavioral timing data available.',
            headlineHourText: 'No hourly distribution recorded.',
            timezone,
        };
    }

    const totalEntries = behavior.day_of_week.reduce(
        (sum, bin) => sum + bin.entry_count,
        0,
    );
    const activeWeekdaysCount = behavior.day_of_week.filter(
        (bin) => bin.entry_count > 0,
    ).length;

    if (totalEntries === 0) {
        return {
            totalEntries: 0,
            activeWeekdaysCount: 0,
            peakWeekdays: [],
            peakWeekdayCount: 0,
            peakHours: [],
            peakHourCount: 0,
            headlineWeekdayText:
                'No entries logged across weekdays in this range.',
            headlineHourText:
                'No entries logged across local hours in this range.',
            timezone,
        };
    }

    const peakWeekdayCount = Math.max(
        0,
        ...behavior.day_of_week.map((bin) => bin.entry_count),
    );
    const peakWeekdays =
        peakWeekdayCount > 0
            ? behavior.day_of_week
                  .filter((bin) => bin.entry_count === peakWeekdayCount)
                  .map((bin) => bin.label)
            : [];

    const peakHourCount = Math.max(
        0,
        ...behavior.time_of_day.map((bin) => bin.entry_count),
    );
    const peakHours =
        peakHourCount > 0
            ? behavior.time_of_day
                  .filter((bin) => bin.entry_count === peakHourCount)
                  .map((bin) => bin.label)
            : [];

    const headlineWeekdayText =
        peakWeekdays.length === 1
            ? `Most active day: ${peakWeekdays[0]} (${formatEntryCountNoun(peakWeekdayCount)})`
            : `Tied most active days: ${peakWeekdays.join(', ')} (${formatEntryCountNoun(peakWeekdayCount)} each)`;

    const formattedHours = peakHours.map(formatHourIntervalLabel);
    const headlineHourText =
        formattedHours.length === 1
            ? `Peak hour: ${formattedHours[0]} (${formatEntryCountNoun(peakHourCount)})`
            : `Tied peak hours: ${formattedHours.join(', ')} (${formatEntryCountNoun(peakHourCount)} each)`;

    return {
        totalEntries,
        activeWeekdaysCount,
        peakWeekdays,
        peakWeekdayCount,
        peakHours,
        peakHourCount,
        headlineWeekdayText,
        headlineHourText,
        timezone,
    };
}
