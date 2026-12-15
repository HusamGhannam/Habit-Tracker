import { describe, expect, it } from 'vitest';
import {
    buildActivityHeatmapWeeks,
    formatAnalyticsRate,
    formatCountDelta,
    formatPercentagePointDelta,
    getActivityHeatmapBin,
    getDefaultTrendBucketForRange,
    resolvePerformanceCellState,
} from '@/features/analytics/lib/analyticsFormatting';

describe('analyticsFormatting', () => {
    it('formats analytics rates distinguishing null from 0% and preserving precision', () => {
        expect(formatAnalyticsRate(null)).toBe('Not enough data');
        expect(formatAnalyticsRate(undefined)).toBe('Not enough data');
        expect(formatAnalyticsRate(Number.NaN)).toBe('Not enough data');
        expect(formatAnalyticsRate(0)).toBe('0%');
        expect(formatAnalyticsRate(99.95)).toBe('99.9%');
        expect(formatAnalyticsRate(100)).toBe('100%');
    });

    it('formats percentage point and count comparison deltas cleanly', () => {
        expect(formatPercentagePointDelta(null)).toBe('—');
        expect(formatPercentagePointDelta(0)).toBe('0.0 pp');
        expect(formatPercentagePointDelta(12.34)).toBe('+12.3 pp');
        expect(formatPercentagePointDelta(-4.56)).toBe('-4.6 pp');

        expect(formatCountDelta(null)).toBe('—');
        expect(formatCountDelta(0)).toBe('0');
        expect(formatCountDelta(5)).toBe('+5');
        expect(formatCountDelta(-3)).toBe('-3');
    });

    it('maps ranges to appropriate default trend buckets', () => {
        expect(getDefaultTrendBucketForRange('last_7_days')).toBe('day');
        expect(getDefaultTrendBucketForRange('last_30_days')).toBe('day');
        expect(getDefaultTrendBucketForRange('this_month')).toBe('day');
        expect(getDefaultTrendBucketForRange('last_90_days')).toBe('week');
        expect(getDefaultTrendBucketForRange('this_year')).toBe('week');
        expect(getDefaultTrendBucketForRange('all_time')).toBe('month');
    });

    it('bins activity heatmap daily counts using fixed visual bins', () => {
        expect(getActivityHeatmapBin(0)).toBe('0');
        expect(getActivityHeatmapBin(1)).toBe('1-2');
        expect(getActivityHeatmapBin(2)).toBe('1-2');
        expect(getActivityHeatmapBin(3)).toBe('3-4');
        expect(getActivityHeatmapBin(4)).toBe('3-4');
        expect(getActivityHeatmapBin(5)).toBe('5-6');
        expect(getActivityHeatmapBin(6)).toBe('5-6');
        expect(getActivityHeatmapBin(7)).toBe('7+');
        expect(getActivityHeatmapBin(15)).toBe('7+');
    });

    it('aligns activity heatmap onto Monday-Sunday weeks without fabricating missing dates as zero', () => {
        // 2026-12-09 is a Wednesday; 2026-12-10 is Thursday
        const weeks = buildActivityHeatmapWeeks([
            { date: '2026-12-09', entry_count: 2 },
            { date: '2026-12-10', entry_count: 0 },
        ]);

        expect(weeks).toHaveLength(1);
        const week = weeks[0]!;
        expect(week).toHaveLength(7);

        // Mon (0) & Tue (1) are outside selected range -> cell is null, bin is null
        expect(week[0]?.cell).toBeNull();
        expect(week[0]?.bin).toBeNull();
        expect(week[1]?.cell).toBeNull();
        expect(week[1]?.bin).toBeNull();

        // Wed (2) & Thu (3) are observed with exact entry counts
        expect(week[2]?.date).toBe('2026-12-09');
        expect(week[2]?.cell?.entry_count).toBe(2);
        expect(week[2]?.bin).toBe('1-2');
        expect(week[3]?.date).toBe('2026-12-10');
        expect(week[3]?.cell?.entry_count).toBe(0);
        expect(week[3]?.bin).toBe('0');

        // Fri..Sun outside range
        expect(week[6]?.cell).toBeNull();
        expect(week[6]?.bin).toBeNull();
        expect(week[6]?.status).toBe('outside_range');
    });

    it('distinguishes confirmed zero, omitted historical unavailable dates, future dates, and leap-year boundaries', () => {
        // 2024 is a leap year: 2024-02-28 (Wed) -> 2024-02-29 (Thu) -> 2024-03-01 (Fri)
        // Simulate 2024-02-29 omitted from server response and 2024-03-02 in future (today = 2024-03-01)
        const weeks = buildActivityHeatmapWeeks(
            [
                { date: '2024-02-28', entry_count: 0 },
                { date: '2024-03-01', entry_count: 25 },
            ],
            {
                fromDateKey: '2024-02-28',
                toDateKey: '2024-03-02',
                todayDateKey: '2024-03-01',
            },
        );

        expect(weeks).toHaveLength(1);
        const week = weeks[0]!;

        // Mon (0), Tue (1) before fromDateKey -> outside_range
        expect(week[0]?.status).toBe('outside_range');
        expect(week[1]?.status).toBe('outside_range');

        // Wed 2024-02-28 -> confirmed zero
        expect(week[2]?.calendarDate).toBe('2024-02-28');
        expect(week[2]?.status).toBe('zero');
        expect(week[2]?.bin).toBe('0');

        // Thu 2024-02-29 -> omitted within historical range -> unavailable (never 0!)
        expect(week[3]?.calendarDate).toBe('2024-02-29');
        expect(week[3]?.status).toBe('unavailable');
        expect(week[3]?.cell).toBeNull();
        expect(week[3]?.bin).toBeNull();

        // Fri 2024-03-01 -> recorded 25 -> 7+
        expect(week[4]?.calendarDate).toBe('2024-03-01');
        expect(week[4]?.status).toBe('recorded');
        expect(week[4]?.cell?.entry_count).toBe(25);
        expect(week[4]?.bin).toBe('7+');

        // Sat 2024-03-02 -> future (> todayDateKey)
        expect(week[5]?.calendarDate).toBe('2024-03-02');
        expect(week[5]?.status).toBe('future');
        expect(week[5]?.cell).toBeNull();
        expect(week[5]?.bin).toBeNull();

        // Sun 2024-03-03 -> outside_range (> toDateKey)
        expect(week[6]?.status).toBe('outside_range');
    });

    it('resolves performance heatmap states for ineligible, ongoing, achieved, partial, and missed cells', () => {
        expect(
            resolvePerformanceCellState({
                period: 'weekly',
                starts_at: '2026-11-02T05:00:00Z',
                ends_at: '2026-11-09T05:00:00Z',
                percentage: 40,
                eligible: false,
                state: 'finished',
            }),
        ).toBe('ineligible');

        expect(
            resolvePerformanceCellState({
                period: 'daily',
                starts_at: '2026-12-09T05:00:00Z',
                ends_at: '2026-12-10T05:00:00Z',
                percentage: 50,
                eligible: true,
                state: 'ongoing',
            }),
        ).toBe('ongoing');

        expect(
            resolvePerformanceCellState({
                period: 'daily',
                starts_at: '2026-12-08T05:00:00Z',
                ends_at: '2026-12-09T05:00:00Z',
                percentage: 100,
                eligible: true,
                state: 'finished',
            }),
        ).toBe('achieved');

        expect(
            resolvePerformanceCellState({
                period: 'weekly',
                starts_at: '2026-11-23T05:00:00Z',
                ends_at: '2026-11-30T05:00:00Z',
                percentage: 60,
                eligible: true,
                state: 'finished',
            }),
        ).toBe('in_progress');

        expect(
            resolvePerformanceCellState({
                period: 'daily',
                starts_at: '2026-12-02T05:00:00Z',
                ends_at: '2026-12-03T05:00:00Z',
                percentage: 0,
                eligible: true,
                state: 'finished',
            }),
        ).toBe('missed');
    });
});
