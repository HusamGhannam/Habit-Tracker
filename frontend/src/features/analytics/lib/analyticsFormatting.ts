import type {
    ActivityCell,
    AnalyticsRangePreset,
    AnalyticsTrendBucket,
    PerformanceCell,
} from '@/features/analytics/types/analytics.types';
import {
    addDaysToDateKey,
    formatDateKeyLabel,
    formatHalfOpenPeriodRange,
} from '@/lib/format/dates';
import { formatPercentage } from '@/lib/format/numbers';

export type ActivityHeatmapBin = '0' | '1-2' | '3-4' | '5-6' | '7+';

export interface ActivityHeatmapBinInfo {
    bin: ActivityHeatmapBin;
    label: string;
    description: string;
}

export const ACTIVITY_HEATMAP_BINS: readonly ActivityHeatmapBinInfo[] = [
    { bin: '0', label: '0', description: 'Confirmed day with 0 activities' },
    { bin: '1-2', label: '1–2', description: '1 to 2 activities performed' },
    { bin: '3-4', label: '3–4', description: '3 to 4 activities performed' },
    { bin: '5-6', label: '5–6', description: '5 to 6 activities performed' },
    { bin: '7+', label: '7+', description: '7 or more activities performed' },
] as const;

export const ANALYTICS_RANGE_OPTIONS: readonly {
    value: AnalyticsRangePreset;
    label: string;
}[] = [
    { value: 'last_7_days', label: 'Last 7 days' },
    { value: 'last_30_days', label: 'Last 30 days' },
    { value: 'last_90_days', label: 'Last 90 days' },
    { value: 'this_month', label: 'This month' },
    { value: 'this_year', label: 'This year' },
    { value: 'all_time', label: 'All time' },
    { value: 'custom', label: 'Custom range' },
] as const;

export const ANALYTICS_BUCKET_OPTIONS: readonly {
    value: AnalyticsTrendBucket;
    label: string;
}[] = [
    { value: 'day', label: 'Daily' },
    { value: 'week', label: 'Weekly' },
    { value: 'month', label: 'Monthly' },
] as const;

export function getAnalyticsRangeLabel(range: AnalyticsRangePreset): string {
    return (
        ANALYTICS_RANGE_OPTIONS.find((item) => item.value === range)?.label ??
        'Last 30 days'
    );
}

export function getDefaultTrendBucketForRange(
    range: AnalyticsRangePreset,
): AnalyticsTrendBucket {
    switch (range) {
        case 'last_7_days':
        case 'last_30_days':
        case 'this_month':
            return 'day';
        case 'last_90_days':
        case 'this_year':
            return 'week';
        case 'all_time':
            return 'month';
        case 'custom':
            return 'day';
    }
}

export function formatAnalyticsRate(rate: number | null | undefined): string {
    if (rate === null || rate === undefined || !Number.isFinite(rate)) {
        return 'Not enough data';
    }
    return formatPercentage(rate);
}

export function formatPercentagePointDelta(
    delta: number | null | undefined,
): string {
    if (delta === null || delta === undefined || !Number.isFinite(delta)) {
        return '—';
    }
    const rounded = Math.round(delta * 10) / 10;
    const normalizedZero = Math.abs(rounded) < 0.05 ? 0 : rounded;
    const prefix = normalizedZero > 0 ? '+' : '';
    return `${prefix}${normalizedZero.toFixed(1)} pp`;
}

export function formatCountDelta(delta: number | null | undefined): string {
    if (delta === null || delta === undefined || !Number.isFinite(delta)) {
        return '—';
    }
    const rounded = Math.round(delta);
    const prefix = rounded > 0 ? '+' : '';
    return `${prefix}${rounded}`;
}

export function getDeltaTone(
    delta: number | null | undefined,
): 'positive' | 'negative' | 'neutral' {
    if (delta === null || delta === undefined || !Number.isFinite(delta)) {
        return 'neutral';
    }
    if (delta > 0.05) return 'positive';
    if (delta < -0.05) return 'negative';
    return 'neutral';
}

export function getActivityHeatmapBin(entryCount: number): ActivityHeatmapBin {
    if (entryCount <= 0) return '0';
    if (entryCount <= 2) return '1-2';
    if (entryCount <= 4) return '3-4';
    if (entryCount <= 6) return '5-6';
    return '7+';
}

export type ActivityHeatmapDayStatus =
    'recorded' | 'zero' | 'unavailable' | 'future' | 'outside_range';

export interface ActivityHeatmapGridDay {
    date: string | null;
    calendarDate: string;
    weekdayIndex: number;
    cell: ActivityCell | null;
    bin: ActivityHeatmapBin | null;
    status: ActivityHeatmapDayStatus;
    label: string;
}

export interface BuildActivityHeatmapOptions {
    fromDateKey?: string | null;
    toDateKey?: string | null;
    todayDateKey?: string | null;
}

function formatActivityNoun(count: number): string {
    return count === 1 ? '1 activity' : `${count} activities`;
}

/**
 * Aligns ActivityCell records onto Monday–Sunday calendar week columns using
 * exact YYYY-MM-DD UTC calendar arithmetic. Preserves backend date keys and
 * distinguishes confirmed zero, recorded activity, future dates, missing/
 * unavailable dates, and outside-range alignment cells.
 */
export function buildActivityHeatmapWeeks(
    cells: readonly ActivityCell[],
    options?: BuildActivityHeatmapOptions,
): ActivityHeatmapGridDay[][] {
    const sorted = [...cells].sort((a, b) => a.date.localeCompare(b.date));
    const cellMap = new Map(sorted.map((item) => [item.date, item]));

    const explicitFrom = options?.fromDateKey?.trim() || null;
    const explicitTo = options?.toDateKey?.trim() || null;
    const todayDateKey = options?.todayDateKey?.trim() || null;

    const minCellDate = sorted[0]?.date ?? null;
    const maxCellDate = sorted[sorted.length - 1]?.date ?? null;

    let fromDate = explicitFrom ?? minCellDate;
    let toDate = explicitTo ?? maxCellDate;

    if (!fromDate || !toDate) return [];
    if (minCellDate && minCellDate < fromDate) fromDate = minCellDate;
    if (maxCellDate && maxCellDate > toDate) toDate = maxCellDate;
    if (fromDate > toDate) return [];

    const parseDateUtc = (dateKey: string): Date => {
        const [y = '2026', m = '1', d = '1'] = dateKey.split('-');
        return new Date(
            Date.UTC(
                Number.parseInt(y, 10),
                Number.parseInt(m, 10) - 1,
                Number.parseInt(d, 10),
            ),
        );
    };

    const mondayIndex = (dateKey: string): number => {
        const day = parseDateUtc(dateKey).getUTCDay(); // 0=Sun..6=Sat
        return day === 0 ? 6 : day - 1; // 0=Mon..6=Sun
    };

    const startOffset = mondayIndex(fromDate);
    const endOffset = 6 - mondayIndex(toDate);
    const gridStart = addDaysToDateKey(fromDate, -startOffset);
    const gridEnd = addDaysToDateKey(toDate, endOffset);

    const weeks: ActivityHeatmapGridDay[][] = [];
    let currentWeek: ActivityHeatmapGridDay[] = [];
    let cursor = gridStart;
    let guard = 0;

    while (cursor <= gridEnd && guard < 420) {
        guard += 1;
        const weekdayIndex = currentWeek.length;
        const isInRange = cursor >= fromDate && cursor <= toDate;
        const observed = isInRange ? (cellMap.get(cursor) ?? null) : null;
        const longDateLabel = formatDateKeyLabel(cursor, {
            includeWeekday: true,
            monthStyle: 'long',
        });

        if (!isInRange) {
            currentWeek.push({
                date: null,
                calendarDate: cursor,
                weekdayIndex,
                cell: null,
                bin: null,
                status: 'outside_range',
                label: `${longDateLabel}: Outside selected range`,
            });
        } else if (observed) {
            const count = Math.max(0, observed.entry_count);
            currentWeek.push({
                date: cursor,
                calendarDate: cursor,
                weekdayIndex,
                cell: observed,
                bin: getActivityHeatmapBin(count),
                status: count > 0 ? 'recorded' : 'zero',
                label: `${longDateLabel}: ${formatActivityNoun(count)} performed`,
            });
        } else if (todayDateKey && cursor > todayDateKey) {
            currentWeek.push({
                date: cursor,
                calendarDate: cursor,
                weekdayIndex,
                cell: null,
                bin: null,
                status: 'future',
                label: `${longDateLabel}: Upcoming date`,
            });
        } else {
            currentWeek.push({
                date: cursor,
                calendarDate: cursor,
                weekdayIndex,
                cell: null,
                bin: null,
                status: 'unavailable',
                label: `${longDateLabel}: Activity data unavailable`,
            });
        }

        if (currentWeek.length === 7) {
            weeks.push(currentWeek);
            currentWeek = [];
        }
        cursor = addDaysToDateKey(cursor, 1);
    }

    if (currentWeek.length > 0) {
        weeks.push(currentWeek);
    }

    return weeks;
}

export type PerformanceCellVisualState =
    'ineligible' | 'ongoing' | 'achieved' | 'in_progress' | 'missed';

export function resolvePerformanceCellState(
    cell: PerformanceCell,
): PerformanceCellVisualState {
    if (!cell.eligible) {
        return 'ineligible';
    }
    if (cell.state === 'ongoing') {
        return 'ongoing';
    }
    if (cell.percentage >= 100) {
        return 'achieved';
    }
    if (cell.percentage > 0) {
        return 'in_progress';
    }
    return 'missed';
}

export function formatPerformanceCellStatusLabel(
    cell: PerformanceCell,
): string {
    const state = resolvePerformanceCellState(cell);
    switch (state) {
        case 'ineligible':
            return 'Not counted (partial or interrupted)';
        case 'ongoing':
            return 'Ongoing period';
        case 'achieved':
            return 'Target achieved';
        case 'in_progress':
            return 'Partial progress';
        case 'missed':
            return 'Missed (0%)';
    }
}

export function formatPerformanceCellRangeLabel(
    cell: PerformanceCell,
    timezone: string,
): string {
    return formatHalfOpenPeriodRange(
        cell.starts_at,
        cell.ends_at,
        cell.period,
        timezone,
    );
}

export function formatBucketDateLabel(
    from: string,
    to: string,
    bucket: AnalyticsTrendBucket,
): string {
    if (bucket === 'day' || from === to) {
        const [, month = '01', day = '01'] = from.split('-');
        const monthNames = [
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
        ];
        const mLabel = monthNames[Number.parseInt(month, 10) - 1] ?? month;
        return `${mLabel} ${Number.parseInt(day, 10)}`;
    }

    if (bucket === 'month') {
        const [year = '2026', month = '01'] = from.split('-');
        const monthNames = [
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
        ];
        const mLabel = monthNames[Number.parseInt(month, 10) - 1] ?? month;
        return `${mLabel} ${year}`;
    }

    return `${formatBucketDateLabel(from, from, 'day')}–${formatBucketDateLabel(to, to, 'day')}`;
}

export function isActivityCell(
    cell: ActivityCell | PerformanceCell,
): cell is ActivityCell {
    return 'date' in cell && 'entry_count' in cell;
}

export function isActivityCellArray(
    data: readonly ActivityCell[] | readonly PerformanceCell[],
): data is ActivityCell[] {
    if (data.length === 0) return true;
    const first = data[0];
    return Boolean(first && isActivityCell(first));
}
