import { describe, expect, it } from 'vitest';
import {
    buildEntryCreatePayload,
    resolveApplicableTargetAtInstant,
} from '@/features/entries/schemas/activityForm.schema';
import {
    addDaysToDateKey,
    formatDateTime,
    formatHalfOpenPeriodQueryRange,
    formatHalfOpenPeriodRange,
    formatIneligibilityReason,
    formatLongDate,
    formatShortDate,
    formatTargetValidityRange,
    formatTimelineDateHeading,
    getMonthStartDateKey,
    getTrackingDateKey,
    resolveZonedDateTime,
    validateLocalDateRange,
} from '@/lib/format/dates';

describe('date and half-open period formatting helpers', () => {
    it('formats daily half-open [starts_at, ends_at) intervals inclusively in tracking timezone', () => {
        // America/New_York EST (-05:00): Dec 9 00:00 -> Dec 10 00:00
        const label = formatHalfOpenPeriodRange(
            '2026-12-09T05:00:00Z',
            '2026-12-10T05:00:00Z',
            'daily',
            'America/New_York',
        );
        expect(label).toBe('December 9, 2026');
    });

    it('formats weekly and monthly intervals within the same month, across months, and across years without leaking the exclusive end day', () => {
        expect(
            formatHalfOpenPeriodRange(
                '2026-12-07T05:00:00Z',
                '2026-12-14T05:00:00Z',
                'weekly',
                'America/New_York',
            ),
        ).toBe('December 7–13, 2026');

        expect(
            formatHalfOpenPeriodRange(
                '2026-11-30T05:00:00Z',
                '2026-12-07T05:00:00Z',
                'weekly',
                'America/New_York',
            ),
        ).toBe('Nov 30 – Dec 6, 2026');

        expect(
            formatHalfOpenPeriodRange(
                '2026-12-28T05:00:00Z',
                '2027-01-04T05:00:00Z',
                'weekly',
                'America/New_York',
            ),
        ).toBe('Dec 28, 2026 – Jan 3, 2027');

        expect(
            formatHalfOpenPeriodRange(
                '2026-12-01T05:00:00Z',
                '2027-01-01T05:00:00Z',
                'monthly',
                'America/New_York',
            ),
        ).toBe('December 1–31, 2026');
    });

    it('handles DST transition days cleanly in IANA timezones', () => {
        // Nov 1, 2026 fall-back day in America/New_York (EDT -> EST): 25 hours
        const fallBackDay = formatHalfOpenPeriodRange(
            '2026-11-01T04:00:00Z',
            '2026-11-02T05:00:00Z',
            'daily',
            'America/New_York',
        );
        expect(fallBackDay).toBe('November 1, 2026');
    });

    it('resolves valid, nonexistent spring-forward, and ambiguous fall-back DST local times with explicit offsets', () => {
        const normal = resolveZonedDateTime(
            '2026-10-15',
            '09:30',
            'America/New_York',
        );
        expect(normal.status).toBe('valid');
        if (normal.status === 'valid') {
            expect(normal.candidate.iso).toBe('2026-10-15T09:30:00-04:00');
        }

        const gap = resolveZonedDateTime(
            '2026-03-08',
            '02:30',
            'America/New_York',
        );
        expect(gap.status).toBe('nonexistent');

        const fold = resolveZonedDateTime(
            '2026-11-01',
            '01:30',
            'America/New_York',
        );
        expect(fold.status).toBe('ambiguous');
        if (fold.status === 'ambiguous') {
            expect(fold.options[0].iso).toBe('2026-11-01T01:30:00-04:00');
            expect(fold.options[1].iso).toBe('2026-11-01T01:30:00-05:00');
        }
    });

    it('omits performed_at for Just now and resolves historical target intervals accurately', () => {
        const immediatePayload = buildEntryCreatePayload(
            {
                amount: '1,25',
                timestampMode: 'now',
                performedDate: '2026-12-09',
                performedTime: '09:30',
                ambiguousOffsetChoice: 'first',
                note: '   ',
            },
            true,
            'America/New_York',
        );
        expect(immediatePayload).toEqual({ amount: '1.25' });
        expect('performed_at' in immediatePayload).toBe(false);
        expect('note' in immediatePayload).toBe(false);

        const historicalPayload = buildEntryCreatePayload(
            {
                amount: '8',
                timestampMode: 'earlier',
                performedDate: '2026-11-01',
                performedTime: '01:30',
                ambiguousOffsetChoice: 'second',
                note: 'Calm evening session',
            },
            false,
            'America/New_York',
        );
        expect(historicalPayload).toEqual({
            amount: '8',
            performed_at: '2026-11-01T01:30:00-05:00',
            note: 'Calm evening session',
        });

        const targetsData = {
            current: {
                id: 101,
                amount: '10',
                period: 'daily' as const,
                effective_from: '2026-11-01T05:00:00Z',
                effective_until: null,
            },
            pending: null,
            history: [
                {
                    id: 11,
                    amount: '5',
                    period: 'daily' as const,
                    effective_from: '2026-10-01T04:00:00Z',
                    effective_until: '2026-11-01T05:00:00Z',
                },
            ],
        };
        expect(
            resolveApplicableTargetAtInstant(
                '2026-10-15T12:00:00-04:00',
                targetsData,
                targetsData.current,
            )?.amount,
        ).toBe('5');
        expect(
            resolveApplicableTargetAtInstant(
                '2026-09-01T12:00:00-04:00',
                targetsData,
                targetsData.current,
            ),
        ).toBeNull();
    });

    it('formats target validity ranges cleanly for open-ended and closed historical targets', () => {
        expect(
            formatTargetValidityRange(
                '2026-11-01T04:00:00Z',
                null,
                'America/New_York',
            ),
        ).toBe('From Nov 1, 2026');

        expect(
            formatTargetValidityRange(
                '2026-09-01T04:00:00Z',
                '2026-11-01T04:00:00Z',
                'America/New_York',
            ),
        ).toBe('Sep 1, 2026 – Oct 31, 2026');
    });

    it('formats dates, datetimes, and known ineligibility reasons safely', () => {
        expect(
            formatShortDate('2026-12-09T05:00:00Z', 'America/New_York'),
        ).toBe('Dec 9, 2026');
        expect(formatLongDate('2026-12-09T05:00:00Z', 'America/New_York')).toBe(
            'December 9, 2026',
        );
        expect(
            formatDateTime('2026-12-09T14:30:00Z', 'America/New_York'),
        ).toContain('Dec 9, 2026');
        expect(formatIneligibilityReason('initial_partial_period')).toContain(
            'started partway',
        );
    });

    it('computes tracking-timezone calendar date keys, timeline headings, inclusive period query bounds, and validates custom ranges', () => {
        // 2026-12-09T03:30:00Z is Dec 8 22:30 in America/New_York, Dec 9 in UTC
        expect(
            getTrackingDateKey('2026-12-09T03:30:00Z', 'America/New_York'),
        ).toBe('2026-12-08');
        expect(getTrackingDateKey('2026-12-09T03:30:00Z', 'UTC')).toBe(
            '2026-12-09',
        );

        expect(addDaysToDateKey('2026-12-09', -6)).toBe('2026-12-03');
        expect(getMonthStartDateKey('2026-12-09')).toBe('2026-12-01');

        expect(
            formatTimelineDateHeading(
                '2026-12-09',
                '2026-12-09T14:30:00Z',
                'America/New_York',
            ),
        ).toEqual({ title: 'Today', subtitle: 'Dec 9, 2026' });
        expect(
            formatTimelineDateHeading(
                '2026-12-08',
                '2026-12-09T14:30:00Z',
                'America/New_York',
            ),
        ).toEqual({ title: 'Yesterday', subtitle: 'Dec 8, 2026' });

        expect(
            formatHalfOpenPeriodQueryRange(
                '2026-11-30T05:00:00Z',
                '2026-12-07T05:00:00Z',
                'America/New_York',
            ),
        ).toEqual({ from: '2026-11-30', to: '2026-12-06' });

        expect(validateLocalDateRange('2026-12-01', '2026-12-09')).toBeNull();
        expect(validateLocalDateRange('2026-12-09', '2026-12-01')).toBe(
            'The end date must be on or after the start date.',
        );
        expect(validateLocalDateRange('2026-02-30', '2026-03-01')).toContain(
            'valid',
        );
        expect(validateLocalDateRange('2026-12-01', '')).toBe(
            'Select both a start date and an end date.',
        );
    });
});
