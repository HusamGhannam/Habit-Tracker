import axios from 'axios';
import { readEnvironment } from '@/config/environment';

export function createApiClient(settings = readEnvironment(import.meta.env)) {
    return axios.create({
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
