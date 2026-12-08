import { expect, it } from 'vitest';
import { createApiClient } from '@/lib/api/client';
import { readEnvironment } from '@/config/environment';

it('uses the cookie and CSRF configuration expected by Laravel', () => {
    const client = createApiClient(readEnvironment({}));

    expect(client.getUri({ url: '/me' })).toBe('/api/v1/me');
    expect(client.defaults).toMatchObject({
        allowAbsoluteUrls: false,
        withCredentials: true,
        withXSRFToken: true,
        xsrfCookieName: 'XSRF-TOKEN',
        xsrfHeaderName: 'X-XSRF-TOKEN',
        timeout: 15_000,
    });
});
