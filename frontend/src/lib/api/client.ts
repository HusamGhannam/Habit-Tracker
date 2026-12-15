import axios from 'axios';
import { readEnvironment } from '@/config/environment';

export function createApiClient(settings = readEnvironment(import.meta.env)) {
    return axios.create({
        // Sanctum checks the first-party origin even on GET. Keep private paths out of Referer.
        adapter: 'fetch',
        fetchOptions: { mode: 'same-origin', referrerPolicy: 'strict-origin' },
        baseURL: settings.apiBaseUrl,
        timeout: settings.apiTimeoutMs,
        allowAbsoluteUrls: false,
        headers: { Accept: 'application/json' },
        withCredentials: true,
        withXSRFToken: true,
        xsrfCookieName: 'XSRF-TOKEN',
        xsrfHeaderName: 'X-XSRF-TOKEN',
    });
}
