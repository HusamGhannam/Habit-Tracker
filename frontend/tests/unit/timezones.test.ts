import { describe, expect, it } from 'vitest';
import { deriveTimezoneIntervals } from '@/features/settings/hooks/useTimezoneSettings';
import {
    formatTimezoneDisplayName,
    getAvailableTimezones,
    isValidIanaTimezone,
} from '@/lib/timezones/timezones';

describe('Timezone utilities and history interval classification', () => {
    it('validates real IANA timezone names and rejects invalid zones', () => {
        expect(isValidIanaTimezone('UTC')).toBe(true);
        expect(isValidIanaTimezone('America/New_York')).toBe(true);
        expect(isValidIanaTimezone('Asia/Tokyo')).toBe(true);
        expect(isValidIanaTimezone('')).toBe(false);
        expect(isValidIanaTimezone('Invalid/Zone')).toBe(false);
    });

    it('builds searchable timezone options including UTC and major regions', () => {
        const options = getAvailableTimezones();
        expect(options.length).toBeGreaterThan(20);
        expect(options.some((item) => item.id === 'UTC')).toBe(true);
        expect(options.some((item) => item.id === 'America/New_York')).toBe(
            true,
        );
        expect(formatTimezoneDisplayName('America/New_York')).toBe(
            'New York (America/New_York)',
        );
    });

    it('derives past, active, and scheduled pending intervals from one backend reference timestamp', () => {
        const result = deriveTimezoneIntervals(
            [
                {
                    timezone: 'Europe/London',
                    effective_from: '2026-08-01T00:00:00Z',
                    effective_until: '2026-10-01T04:00:00Z',
                },
                {
                    timezone: 'America/New_York',
                    effective_from: '2026-10-01T04:00:00Z',
                    effective_until: '2026-12-10T05:00:00Z',
                },
                {
                    timezone: 'Asia/Tokyo',
                    effective_from: '2026-12-10T05:00:00Z',
                    effective_until: null,
                },
            ],
            '2026-12-09T14:30:00Z',
        );

        expect(result.pastEntries.map((item) => item.timezone)).toEqual([
            'Europe/London',
        ]);
        expect(result.activeEntry?.timezone).toBe('America/New_York');
        expect(result.pendingEntry?.timezone).toBe('Asia/Tokyo');
    });
});
