import { describe, expect, it } from 'vitest';
import { readEnvironment } from '@/config/environment';

describe('public environment settings', () => {
    it('uses the relative V1 base and the default timeout', () => {
        expect(readEnvironment({})).toEqual({
            apiBaseUrl: '/api/v1',
            apiTimeoutMs: 15_000,
        });
        expect(
            readEnvironment({ VITE_API_TIMEOUT_MS: '24000' }).apiTimeoutMs,
        ).toBe(24_000);
    });

    it.each([
        'https://example.test/api/v1',
        '//example.test/api/v1',
        '/api/v2',
    ])('rejects unsupported API base %s', (base) => {
        expect(() => readEnvironment({ VITE_API_BASE_URL: base })).toThrow(
            /VITE_API_BASE_URL/,
        );
    });

    it.each(['0', '1.5', '60001', 'fast'])(
        'rejects invalid timeout %s',
        (timeout) => {
            expect(() =>
                readEnvironment({ VITE_API_TIMEOUT_MS: timeout }),
            ).toThrow(/VITE_API_TIMEOUT_MS/);
        },
    );
});
