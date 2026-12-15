import { describe, expect, it } from 'vitest';
import {
    buildActivityHeatmapColumns,
    buildBehaviorSummary,
    buildHistoryDrilldownUrl,
    buildTargetTransitionNotes,
    detectOngoingTrendBucket,
    enrichPerformanceCells,
    groupPerformanceCellsByFrequency,
    summarizeActivityHeatmap,
} from '@/features/analytics/lib/analyticsPresentation';
import type {
    Behavior,
    PerformanceCell,
} from '@/features/analytics/types/analytics.types';
import type { Period, Target } from '@/features/habits/types/habit.types';

describe('analyticsPresentation', () => {
    it('builds activity heatmap week columns with month headers including year rollover', () => {
        const columns = buildActivityHeatmapColumns([
            { date: '2026-12-28', entry_count: 1 }, // Mon Dec 28
            { date: '2026-12-31', entry_count: 4 }, // Thu Dec 31
            { date: '2027-01-04', entry_count: 8 }, // Mon Jan 4
        ]);

        expect(columns).toHaveLength(2);
        expect(columns[0]?.monthLabel).toBe('Dec');
        expect(columns[1]?.monthLabel).toBe("Jan '27");
        // Missing Fri..Sun in week 0 stay outside range (null cell)
        expect(columns[0]?.days[4]?.cell).toBeNull();
        expect(columns[1]?.days[0]?.cell?.entry_count).toBe(8);
    });

    it('anchors month labels on Mon–Thu 1st-of-month weeks and avoids col 0/1 collisions in >14-week ranges', () => {
        // 2026-12-01 is a Tuesday: Dec label should align on the week containing Dec 1
        const novDecCols = buildActivityHeatmapColumns(
            [
                { date: '2026-11-23', entry_count: 1 },
                { date: '2026-12-01', entry_count: 3 },
                { date: '2026-12-08', entry_count: 6 },
            ],
            {
                fromDateKey: '2026-11-23',
                toDateKey: '2026-12-08',
                todayDateKey: '2026-12-08',
            },
        );
        expect(novDecCols[0]?.monthLabel).toBe('Nov');
        expect(novDecCols[1]?.monthLabel).toBe('Dec');

        // >14 weeks starting on Sunday 2026-05-31 followed by Mon 2026-06-01 suppresses col 0 sliver label
        const cells = Array.from({ length: 110 }, (_, idx) => {
            const d = new Date(Date.UTC(2026, 4, 31 + idx));
            const date = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
            return { date, entry_count: idx % 8 };
        });
        const longCols = buildActivityHeatmapColumns(cells);
        expect(longCols.length).toBeGreaterThan(14);
        expect(longCols[0]?.monthLabel).toBeNull();
        expect(longCols[1]?.monthLabel).toBe('Jun');
    });

    it('summarizes complete vs partial activity heatmaps without counting unavailable days as zero', () => {
        const completeCols = buildActivityHeatmapColumns(
            [
                { date: '2026-12-07', entry_count: 0 },
                { date: '2026-12-08', entry_count: 25 },
                { date: '2026-12-09', entry_count: 3 },
            ],
            {
                fromDateKey: '2026-12-07',
                toDateKey: '2026-12-10',
                todayDateKey: '2026-12-09',
            },
        );
        const completeSummary = summarizeActivityHeatmap(completeCols);
        expect(completeSummary.isComplete).toBe(true);
        expect(completeSummary.totalActivities).toBe(28);
        expect(completeSummary.activeDays).toBe(2);
        expect(completeSummary.observedDays).toBe(3);
        expect(completeSummary.futureDays).toBe(1);
        expect(completeSummary.missingDays).toBe(0);
        expect(completeSummary.maxDailyCount).toBe(25);

        const partialCols = buildActivityHeatmapColumns(
            [
                { date: '2026-12-07', entry_count: 2 },
                // 2026-12-08 omitted while today is 2026-12-09
                { date: '2026-12-09', entry_count: 4 },
            ],
            {
                fromDateKey: '2026-12-07',
                toDateKey: '2026-12-09',
                todayDateKey: '2026-12-09',
            },
        );
        const partialSummary = summarizeActivityHeatmap(partialCols);
        expect(partialSummary.isComplete).toBe(false);
        expect(partialSummary.observedDays).toBe(2);
        expect(partialSummary.missingDays).toBe(1);
        expect(partialSummary.expectedHistoricalDays).toBe(3);
    });

    it('builds safe /history drill-down URLs for activity days and period intervals', () => {
        expect(
            buildHistoryDrilldownUrl({
                from: '2026-12-08',
                to: '2026-12-08',
            }),
        ).toBe('/history?preset=custom&from=2026-12-08&to=2026-12-08');

        expect(
            buildHistoryDrilldownUrl({
                from: '2026-11-30',
                to: '2026-12-06',
                habitId: 3,
                view: 'periods',
            }),
        ).toBe(
            '/history?view=periods&habit_id=3&preset=custom&from=2026-11-30&to=2026-12-06',
        );
    });

    it('enriches performance cells with uncapped period percentages, amounts, and ineligibility reasons', () => {
        const cells: PerformanceCell[] = [
            {
                period: 'weekly',
                starts_at: '2026-11-30T05:00:00Z',
                ends_at: '2026-12-07T05:00:00Z',
                percentage: 100, // backend capped at 100 in heatmap response
                eligible: true,
                state: 'finished',
            },
            {
                period: 'weekly',
                starts_at: '2026-11-02T05:00:00Z',
                ends_at: '2026-11-09T05:00:00Z',
                percentage: 85,
                eligible: false,
                state: 'finished',
            },
        ];

        const periods: Period[] = [
            {
                period: 'weekly',
                starts_at: '2026-11-30T05:00:00Z',
                ends_at: '2026-12-07T05:00:00Z',
                eligible: true,
                state: 'finished',
                ineligibility_reasons: [],
                amount: '15.00',
                target: '10.00',
                percentage: 150,
            },
            {
                period: 'weekly',
                starts_at: '2026-11-02T05:00:00Z',
                ends_at: '2026-11-09T05:00:00Z',
                eligible: false,
                state: 'finished',
                ineligibility_reasons: ['target_transition_partial'],
                amount: '8.50',
                target: '10.00',
                percentage: 85,
            },
        ];

        const enriched = enrichPerformanceCells(cells, periods, 'hours');
        expect(enriched[0]?.displayPercentage).toBe(150);
        expect(enriched[0]?.paintPercentage).toBe(100);
        expect(enriched[0]?.detailedState).toBe('overachieved');
        expect(enriched[0]?.amount).toBe('15.00');
        expect(enriched[0]?.target).toBe('10.00');

        expect(enriched[1]?.detailedState).toBe('ineligible');
        expect(enriched[1]?.ineligibilityReasons).toEqual([
            'target_transition_partial',
        ]);
    });

    it('groups performance cells by contiguous frequency transitions cleanly', () => {
        const enriched = enrichPerformanceCells([
            {
                period: 'daily',
                starts_at: '2026-10-31T04:00:00Z',
                ends_at: '2026-11-01T04:00:00Z',
                percentage: 100,
                eligible: true,
                state: 'finished',
            },
            {
                period: 'weekly',
                starts_at: '2026-11-30T05:00:00Z',
                ends_at: '2026-12-07T05:00:00Z',
                percentage: 100,
                eligible: true,
                state: 'finished',
            },
            {
                period: 'weekly',
                starts_at: '2026-12-07T05:00:00Z',
                ends_at: '2026-12-14T05:00:00Z',
                percentage: 70,
                eligible: true,
                state: 'ongoing',
            },
        ]);

        const segments = groupPerformanceCellsByFrequency(
            enriched,
            'America/New_York',
        );
        expect(segments).toHaveLength(2);
        expect(segments[0]?.frequency).toBe('daily');
        expect(segments[0]?.cells).toHaveLength(1);
        expect(segments[1]?.frequency).toBe('weekly');
        expect(segments[1]?.cells).toHaveLength(2);
    });

    it('detects ongoing trend buckets and builds chronological target transition notes', () => {
        expect(
            detectOngoingTrendBucket(
                { from: '2026-12-07', to: '2026-12-13' },
                '2026-12-09',
            ),
        ).toBe(true);
        expect(
            detectOngoingTrendBucket(
                { from: '2026-11-30', to: '2026-12-06' },
                '2026-12-09',
            ),
        ).toBe(false);

        const historical: Target[] = [
            {
                id: 11,
                amount: '5',
                period: 'daily',
                effective_from: '2026-10-01T04:00:00Z',
                effective_until: '2026-11-01T05:00:00Z',
            },
        ];
        const current: Target = {
            id: 101,
            amount: '10',
            period: 'daily',
            effective_from: '2026-11-01T05:00:00Z',
            effective_until: null,
        };

        const notes = buildTargetTransitionNotes(
            historical,
            current,
            'pages',
            'America/New_York',
        );
        expect(notes).toHaveLength(2);
        expect(notes[0]?.amountLabel).toBe('5 pages');
        expect(notes[1]?.amountLabel).toBe('10 pages');
    });

    it('computes factual BehaviorSummary with explicit tie and all-zero handling', () => {
        const zeroBehavior: Behavior = {
            unit: null,
            day_of_week: [
                { label: 'Monday', entry_count: 0, amount: null },
                { label: 'Tuesday', entry_count: 0, amount: null },
            ],
            time_of_day: [{ label: '09:00', entry_count: 0, amount: null }],
        };

        const zeroSummary = buildBehaviorSummary(
            zeroBehavior,
            'America/New_York',
        );
        expect(zeroSummary.totalEntries).toBe(0);
        expect(zeroSummary.headlineWeekdayText).toMatch(/No entries logged/i);

        const tiedBehavior: Behavior = {
            unit: 'pages',
            day_of_week: [
                { label: 'Monday', entry_count: 8, amount: '80' },
                { label: 'Tuesday', entry_count: 3, amount: '30' },
                { label: 'Wednesday', entry_count: 8, amount: '80' },
            ],
            time_of_day: [
                { label: '09:00', entry_count: 6, amount: '60' },
                { label: '14:00', entry_count: 2, amount: '20' },
                { label: '20:00', entry_count: 6, amount: '60' },
            ],
        };

        const tiedSummary = buildBehaviorSummary(
            tiedBehavior,
            'America/New_York',
        );
        expect(tiedSummary.peakWeekdays).toEqual(['Monday', 'Wednesday']);
        expect(tiedSummary.headlineWeekdayText).toBe(
            'Tied most active days: Monday, Wednesday (8 entries each)',
        );
        expect(tiedSummary.peakHours).toEqual(['09:00', '20:00']);
        expect(tiedSummary.headlineHourText).toBe(
            'Tied peak hours: 09:00–09:59, 20:00–20:59 (6 entries each)',
        );
    });
});
