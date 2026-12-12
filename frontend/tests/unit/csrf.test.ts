import { AxiosError, AxiosHeaders } from 'axios';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
    ensureCsrfCookie,
    executeWithCsrfRecovery,
    resetCsrfCoordinatorForTests,
} from '@/lib/api/csrf';

function makeAxiosStatusError(status: number): AxiosError {
    const headers = new AxiosHeaders();
    return new AxiosError(
        `Request failed with status ${status}`,
        'ERR_BAD_REQUEST',
        { headers },
        {},
        {
            status,
            statusText: String(status),
            headers: {},
            config: { headers },
            data: {},
        },
    );
}

describe('Sanctum CSRF cookie coordinator and 419 recovery', () => {
    beforeEach(() => {
        resetCsrfCoordinatorForTests();
        document.cookie =
            'XSRF-TOKEN=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
    });

    it('deduplicates concurrent CSRF cookie requests into a single network call', async () => {
        let calls = 0;
        const client = {
            get: vi.fn(async () => {
                calls += 1;
                document.cookie = 'XSRF-TOKEN=fresh-token; path=/';
                return { status: 204 };
            }),
        };

        await Promise.all([
            ensureCsrfCookie(false, client),
            ensureCsrfCookie(false, client),
            ensureCsrfCookie(false, client),
        ]);

        expect(calls).toBe(1);
    });

    it('retries at most once on HTTP 419 after refreshing CSRF cookie and passes through non-419 errors', async () => {
        const getMock = vi.fn(async () => {
            document.cookie = 'XSRF-TOKEN=refreshed; path=/';
            return { status: 204 };
        });
        const client = { get: getMock };

        let attempts = 0;
        const result = await executeWithCsrfRecovery(async () => {
            attempts += 1;
            if (attempts === 1) {
                throw makeAxiosStatusError(419);
            }
            return 'ok';
        }, client);

        expect(result).toBe('ok');
        expect(attempts).toBe(2);
        expect(getMock).toHaveBeenCalledTimes(2);

        // Non-419 errors fail without retrying
        let validationAttempts = 0;
        await expect(
            executeWithCsrfRecovery(async () => {
                validationAttempts += 1;
                throw makeAxiosStatusError(422);
            }, client),
        ).rejects.toThrow();
        expect(validationAttempts).toBe(1);
    });
});
