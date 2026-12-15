import axios from 'axios';
import { readEnvironment } from '@/config/environment';

export interface CsrfHttpClient {
    get: (url: string) => Promise<unknown>;
}

let inFlightCsrfPromise: Promise<void> | null = null;

function createSanctumRootClient(
    settings = readEnvironment(import.meta.env),
): CsrfHttpClient {
    return axios.create({
        // Sanctum checks the first-party origin even on GET. Keep private paths out of Referer.
        adapter: 'fetch',
        fetchOptions: { mode: 'same-origin', referrerPolicy: 'strict-origin' },
        baseURL: '/',
        timeout: settings.apiTimeoutMs,
        allowAbsoluteUrls: false,
        withCredentials: true,
        headers: {
            Accept: 'application/json',
        },
    });
}

export function hasXsrfCookie(): boolean {
    if (typeof document === 'undefined') {
        return false;
    }
    return document.cookie
        .split(';')
        .some((item) => item.trim().startsWith('XSRF-TOKEN='));
}

/**
 * Fetches `/sanctum/csrf-cookie` once and shares any active request across concurrent callers.
 */
export async function ensureCsrfCookie(
    forceRefresh = false,
    csrfClient: CsrfHttpClient = createSanctumRootClient(),
): Promise<void> {
    if (!forceRefresh && hasXsrfCookie()) {
        return;
    }

    if (inFlightCsrfPromise) {
        return inFlightCsrfPromise;
    }

    inFlightCsrfPromise = csrfClient
        .get('/sanctum/csrf-cookie')
        .then(() => undefined)
        .finally(() => {
            inFlightCsrfPromise = null;
        });

    return inFlightCsrfPromise;
}

/**
 * Executes an authentication or recoverable pre-commit request with Sanctum CSRF
 * initialization and at most one 419 CSRF recovery retry. Never use for non-idempotent
 * post-auth writes unless pre-mutation rejection is guaranteed.
 */
export async function executeWithCsrfRecovery<T>(
    operation: () => Promise<T>,
    csrfClient?: CsrfHttpClient,
): Promise<T> {
    await ensureCsrfCookie(false, csrfClient);
    try {
        return await operation();
    } catch (error) {
        if (axios.isAxiosError(error) && error.response?.status === 419) {
            await ensureCsrfCookie(true, csrfClient);
            return operation();
        }
        throw error;
    }
}

export function resetCsrfCoordinatorForTests(): void {
    inFlightCsrfPromise = null;
}
