import type { components } from '@/lib/api/generated/schema';
import type { NormalizedApiError } from '@/lib/api/errors';
import { isValidIanaTimezone } from '@/lib/timezones/timezones';

export type MockUser = components['schemas']['User'];
export type MockTimezone = components['schemas']['Timezone'];

export type AuthDevScenario =
    | 'default'
    | 'invalid_credentials'
    | 'login_throttled'
    | 'csrf_recovered'
    | 'register_duplicate_email'
    | 'register_invalid_timezone'
    | 'forgot_throttled'
    | 'forgot_unavailable'
    | 'reset_expired_token'
    | 'reset_network_error'
    | 'session_expired'
    | 'session_bootstrap_error';

export type SettingsDevScenario =
    | 'default'
    | 'no_pending'
    | 'with_pending'
    | 'multi_history'
    | 'profile_duplicate_email'
    | 'wrong_current_password'
    | 'version_conflict'
    | 'invalid_timezone'
    | 'network_error'
    | 'logout_network_error'
    | 'session_expired';

export class MockAuthApiError extends Error implements NormalizedApiError {
    status: number | null;
    code: string;
    fields?: Record<string, string[]>;
    isUncertain: boolean;

    constructor(
        message: string,
        options: {
            status: number | null;
            code: string;
            fields?: Record<string, string[]>;
            isUncertain: boolean;
        },
    ) {
        super(message);
        this.name = 'MockAuthApiError';
        this.status = options.status;
        this.code = options.code;
        this.fields = options.fields;
        this.isUncertain = options.isUncertain;
    }
}

interface MockAccountState {
    sessionStatus: 'authenticated' | 'unauthenticated' | 'expired';
    user: MockUser;
    currentTimezoneEntry: MockTimezone;
    pendingTimezoneEntry: MockTimezone | null;
    timezoneHistory: MockTimezone[];
    settingsPreviewScenario: SettingsDevScenario;
    lastCsrfRecovered: boolean;
}

const DEFAULT_USER: MockUser = {
    id: 1,
    name: 'Alex Morgan',
    email: 'alex@smallsteps.app',
    timezone: 'America/New_York',
    version: 7,
};

const DEFAULT_CURRENT_TZ: MockTimezone = {
    timezone: 'America/New_York',
    effective_from: '2026-10-01T04:00:00Z',
    effective_until: null,
};

const MULTI_HISTORY_PRESET: MockTimezone[] = [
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
];

function createInitialMockState(): MockAccountState {
    return {
        sessionStatus: 'authenticated',
        user: { ...DEFAULT_USER },
        currentTimezoneEntry: { ...DEFAULT_CURRENT_TZ },
        pendingTimezoneEntry: null,
        timezoneHistory: [{ ...DEFAULT_CURRENT_TZ }],
        settingsPreviewScenario: 'default',
        lastCsrfRecovered: false,
    };
}

let accountState: MockAccountState = createInitialMockState();

export function resetMockAuthStore(): void {
    accountState = createInitialMockState();
}

export function getMockCurrentSessionState(): {
    status: 'authenticated' | 'unauthenticated' | 'expired';
    user: MockUser | null;
} {
    if (accountState.sessionStatus !== 'authenticated') {
        return { status: accountState.sessionStatus, user: null };
    }
    return { status: 'authenticated', user: { ...accountState.user } };
}

export function setMockAuthSessionStatus(
    nextStatus: 'authenticated' | 'unauthenticated' | 'expired',
): void {
    accountState.sessionStatus = nextStatus;
}

export function setMockSettingsScenario(scenario: SettingsDevScenario): void {
    accountState.settingsPreviewScenario = scenario;
    if (scenario === 'no_pending') {
        accountState.currentTimezoneEntry = {
            ...DEFAULT_CURRENT_TZ,
            effective_until: null,
        };
        accountState.pendingTimezoneEntry = null;
        accountState.timezoneHistory = [
            { ...accountState.currentTimezoneEntry },
        ];
    } else if (scenario === 'with_pending') {
        accountState.currentTimezoneEntry = {
            timezone: accountState.user.timezone,
            effective_from: '2026-10-01T04:00:00Z',
            effective_until: '2026-12-10T05:00:00Z',
        };
        accountState.pendingTimezoneEntry = {
            timezone: 'Europe/Paris',
            effective_from: '2026-12-10T05:00:00Z',
            effective_until: null,
        };
        accountState.timezoneHistory = [
            { ...accountState.currentTimezoneEntry },
            { ...accountState.pendingTimezoneEntry },
        ];
    } else if (scenario === 'multi_history') {
        accountState.currentTimezoneEntry = { ...MULTI_HISTORY_PRESET[1]! };
        accountState.pendingTimezoneEntry = { ...MULTI_HISTORY_PRESET[2]! };
        accountState.timezoneHistory = MULTI_HISTORY_PRESET.map((item) => ({
            ...item,
        }));
    }
}

export function getMockAccountProfile(): MockUser {
    return { ...accountState.user };
}

export function getMockAccountTimezone(): string {
    return accountState.user.timezone;
}

export function getMockUserVersion(): number {
    return accountState.user.version;
}

export function setMockUserVersion(version: number): void {
    accountState.user.version = version;
}

export function incrementMockUserVersion(): number {
    accountState.user.version += 1;
    return accountState.user.version;
}

export function getMockWasCsrfRecovered(): boolean {
    return accountState.lastCsrfRecovered;
}

export async function fetchMockAuthMe(
    scenario: AuthDevScenario = 'default',
): Promise<{
    data: MockUser;
    meta: { calculated_at: string; timezone: string };
}> {
    if (
        scenario === 'session_expired' ||
        accountState.sessionStatus === 'expired'
    ) {
        accountState.sessionStatus = 'expired';
        throw new MockAuthApiError(
            'Your session has expired. Sign in again to continue.',
            {
                status: 401,
                code: 'UNAUTHENTICATED',
                isUncertain: false,
            },
        );
    }

    if (accountState.sessionStatus === 'unauthenticated') {
        throw new MockAuthApiError('Unauthenticated.', {
            status: 401,
            code: 'UNAUTHENTICATED',
            isUncertain: false,
        });
    }

    if (scenario === 'session_bootstrap_error') {
        throw new MockAuthApiError(
            'Unable to reach the server to verify your session.',
            {
                status: 503,
                code: 'SERVICE_UNAVAILABLE',
                isUncertain: true,
            },
        );
    }

    return {
        data: { ...accountState.user },
        meta: {
            calculated_at: '2026-12-09T14:30:00Z',
            timezone: accountState.user.timezone,
        },
    };
}

export async function loginMockUser(
    payload: { email: string; password: string },
    scenario: AuthDevScenario = 'default',
): Promise<{
    data: MockUser;
    meta: { calculated_at: string; timezone: string };
}> {
    accountState.lastCsrfRecovered = false;

    if (scenario === 'invalid_credentials') {
        throw new MockAuthApiError('Invalid email or password.', {
            status: 401,
            code: 'UNAUTHENTICATED',
            isUncertain: false,
        });
    }

    if (scenario === 'login_throttled') {
        throw new MockAuthApiError(
            'Too many sign-in attempts. Please wait a minute and try again.',
            {
                status: 429,
                code: 'RATE_LIMIT_EXCEEDED',
                isUncertain: false,
            },
        );
    }

    if (scenario === 'session_bootstrap_error') {
        throw new MockAuthApiError(
            'We couldn’t reach the server. Check your connection and try again.',
            {
                status: null,
                code: 'NETWORK_ERROR',
                isUncertain: true,
            },
        );
    }

    if (scenario === 'csrf_recovered') {
        accountState.lastCsrfRecovered = true;
    }

    const normalizedEmail = payload.email.trim().toLowerCase();
    accountState.user = {
        ...accountState.user,
        email: normalizedEmail,
    };
    accountState.sessionStatus = 'authenticated';

    return {
        data: { ...accountState.user },
        meta: {
            calculated_at: '2026-12-09T14:30:00Z',
            timezone: accountState.user.timezone,
        },
    };
}

export async function registerMockUser(
    payload: {
        name: string;
        email: string;
        password: string;
        password_confirmation: string;
        timezone: string;
    },
    scenario: AuthDevScenario = 'default',
): Promise<{
    data: MockUser;
    meta: { calculated_at: string; timezone: string };
}> {
    accountState.lastCsrfRecovered = false;

    if (scenario === 'register_duplicate_email') {
        throw new MockAuthApiError('The email is already in use.', {
            status: 422,
            code: 'VALIDATION_FAILED',
            fields: {
                email: ['The email is already in use.'],
            },
            isUncertain: false,
        });
    }

    if (
        scenario === 'register_invalid_timezone' ||
        !isValidIanaTimezone(payload.timezone)
    ) {
        throw new MockAuthApiError('Select a valid IANA timezone.', {
            status: 422,
            code: 'VALIDATION_FAILED',
            fields: {
                timezone: ['Select a valid IANA timezone.'],
            },
            isUncertain: false,
        });
    }

    if (scenario === 'login_throttled') {
        throw new MockAuthApiError(
            'Too many registration attempts. Please wait a minute before trying again.',
            {
                status: 429,
                code: 'RATE_LIMIT_EXCEEDED',
                isUncertain: false,
            },
        );
    }

    if (scenario === 'csrf_recovered') {
        accountState.lastCsrfRecovered = true;
    }

    const normalizedEmail = payload.email.trim().toLowerCase();
    accountState.user = {
        id: 2,
        name: payload.name.trim(),
        email: normalizedEmail,
        timezone: payload.timezone,
        version: 1,
    };
    accountState.currentTimezoneEntry = {
        timezone: payload.timezone,
        effective_from: '2026-12-09T14:30:00Z',
        effective_until: null,
    };
    accountState.pendingTimezoneEntry = null;
    accountState.timezoneHistory = [{ ...accountState.currentTimezoneEntry }];
    accountState.sessionStatus = 'authenticated';

    return {
        data: { ...accountState.user },
        meta: {
            calculated_at: '2026-12-09T14:30:00Z',
            timezone: accountState.user.timezone,
        },
    };
}

export async function logoutMockUser(
    scenario: SettingsDevScenario = accountState.settingsPreviewScenario,
): Promise<void> {
    if (scenario === 'logout_network_error' || scenario === 'network_error') {
        throw new MockAuthApiError(
            'We couldn’t confirm whether your server session ended. Check your connection and try again.',
            {
                status: null,
                code: 'NETWORK_ERROR',
                isUncertain: true,
            },
        );
    }

    if (scenario === 'session_expired') {
        accountState.sessionStatus = 'expired';
        throw new MockAuthApiError('Your session has already ended.', {
            status: 401,
            code: 'UNAUTHENTICATED',
            isUncertain: false,
        });
    }

    accountState.sessionStatus = 'unauthenticated';
}

export async function requestMockPasswordReset(
    _payload: { email: string },
    scenario: AuthDevScenario = 'default',
): Promise<{ data: { message: string } }> {
    if (scenario === 'forgot_throttled') {
        throw new MockAuthApiError(
            'Too many recovery requests. Please wait a minute before trying again.',
            {
                status: 429,
                code: 'RATE_LIMIT_EXCEEDED',
                isUncertain: false,
            },
        );
    }

    if (scenario === 'forgot_unavailable') {
        throw new MockAuthApiError(
            'Password recovery is temporarily unavailable.',
            {
                status: 503,
                code: 'SERVICE_UNAVAILABLE',
                isUncertain: true,
            },
        );
    }

    return {
        data: {
            message:
                'If the account exists, password reset instructions will be sent.',
        },
    };
}

export async function resetMockPassword(
    _payload: {
        email: string;
        token: string;
        password: string;
        password_confirmation: string;
    },
    scenario: AuthDevScenario = 'default',
): Promise<{ data: { message: string } }> {
    if (scenario === 'reset_expired_token') {
        throw new MockAuthApiError(
            'The recovery token is invalid or expired.',
            {
                status: 422,
                code: 'VALIDATION_FAILED',
                fields: {
                    token: ['The recovery token is invalid or expired.'],
                },
                isUncertain: false,
            },
        );
    }

    if (scenario === 'reset_network_error') {
        throw new MockAuthApiError(
            'We couldn’t reach the server to complete the password reset.',
            {
                status: null,
                code: 'NETWORK_ERROR',
                isUncertain: true,
            },
        );
    }

    accountState.user = {
        ...accountState.user,
        version: accountState.user.version + 1,
    };

    return {
        data: {
            message: 'Password reset.',
        },
    };
}

export async function updateMockProfile(
    payload: { name?: string; email?: string; version: number },
    scenario: SettingsDevScenario = accountState.settingsPreviewScenario,
): Promise<{
    data: MockUser;
    meta: { calculated_at: string; timezone: string };
}> {
    if (scenario === 'session_expired') {
        throw new MockAuthApiError(
            'Your session has expired. Sign in again to continue.',
            { status: 401, code: 'UNAUTHENTICATED', isUncertain: false },
        );
    }

    if (scenario === 'network_error') {
        throw new MockAuthApiError(
            'Unable to reach the server. Check your connection and try again.',
            { status: null, code: 'NETWORK_ERROR', isUncertain: true },
        );
    }

    if (
        scenario === 'version_conflict' ||
        payload.version !== accountState.user.version
    ) {
        throw new MockAuthApiError(
            'The account changed. Reload it and try again.',
            { status: 409, code: 'VERSION_CONFLICT', isUncertain: false },
        );
    }

    if (scenario === 'profile_duplicate_email') {
        throw new MockAuthApiError('The email is already in use.', {
            status: 422,
            code: 'VALIDATION_FAILED',
            fields: {
                email: ['The email is already in use.'],
            },
            isUncertain: false,
        });
    }

    const nextName =
        payload.name !== undefined
            ? payload.name.trim()
            : accountState.user.name;
    const nextEmail =
        payload.email !== undefined
            ? payload.email.trim().toLowerCase()
            : accountState.user.email;

    const changed =
        nextName !== accountState.user.name ||
        nextEmail !== accountState.user.email;

    if (changed) {
        accountState.user = {
            ...accountState.user,
            name: nextName,
            email: nextEmail,
            version: accountState.user.version + 1,
        };
    }

    return {
        data: { ...accountState.user },
        meta: {
            calculated_at: '2026-12-09T14:30:00Z',
            timezone: accountState.user.timezone,
        },
    };
}

export async function changeMockPassword(
    payload: {
        current_password: string;
        password: string;
        password_confirmation: string;
        version: number;
    },
    scenario: SettingsDevScenario = accountState.settingsPreviewScenario,
): Promise<{ data: { message: string } }> {
    if (scenario === 'session_expired') {
        throw new MockAuthApiError(
            'Your session has expired. Sign in again to continue.',
            { status: 401, code: 'UNAUTHENTICATED', isUncertain: false },
        );
    }

    if (scenario === 'network_error') {
        throw new MockAuthApiError(
            'Unable to reach the server. Check your connection and try again.',
            { status: null, code: 'NETWORK_ERROR', isUncertain: true },
        );
    }

    if (
        scenario === 'version_conflict' ||
        payload.version !== accountState.user.version
    ) {
        throw new MockAuthApiError(
            'The account changed. Reload it and try again.',
            { status: 409, code: 'VERSION_CONFLICT', isUncertain: false },
        );
    }

    if (
        scenario === 'wrong_current_password' ||
        payload.current_password === 'wrong-password'
    ) {
        throw new MockAuthApiError('The current password is incorrect.', {
            status: 422,
            code: 'VALIDATION_FAILED',
            fields: {
                current_password: ['The current password is incorrect.'],
            },
            isUncertain: false,
        });
    }

    accountState.user = {
        ...accountState.user,
        version: accountState.user.version + 1,
    };

    return {
        data: {
            message: 'Password changed.',
        },
    };
}

export async function fetchMockTimezoneHistory(
    scenario: SettingsDevScenario = accountState.settingsPreviewScenario,
): Promise<{
    data: MockTimezone[];
    meta: { calculated_at: string; timezone: string };
}> {
    if (scenario === 'session_expired') {
        throw new MockAuthApiError(
            'Your session has expired. Sign in again to continue.',
            { status: 401, code: 'UNAUTHENTICATED', isUncertain: false },
        );
    }

    if (scenario === 'network_error') {
        throw new MockAuthApiError(
            'Unable to load timezone history right now.',
            { status: null, code: 'NETWORK_ERROR', isUncertain: true },
        );
    }

    return {
        data: accountState.timezoneHistory.map((item) => ({ ...item })),
        meta: {
            calculated_at: '2026-12-09T14:30:00Z',
            timezone: accountState.user.timezone,
        },
    };
}

export async function scheduleMockTimezone(
    payload: { timezone: string; version: number },
    scenario: SettingsDevScenario = accountState.settingsPreviewScenario,
): Promise<{
    data: {
        current: MockTimezone;
        pending: MockTimezone | null;
        version: number;
    };
    meta: { calculated_at: string; timezone: string };
}> {
    if (scenario === 'session_expired') {
        throw new MockAuthApiError(
            'Your session has expired. Sign in again to continue.',
            { status: 401, code: 'UNAUTHENTICATED', isUncertain: false },
        );
    }

    if (scenario === 'network_error') {
        throw new MockAuthApiError(
            'Unable to schedule your timezone change. Please try again.',
            { status: null, code: 'NETWORK_ERROR', isUncertain: true },
        );
    }

    if (
        scenario === 'version_conflict' ||
        payload.version !== accountState.user.version
    ) {
        throw new MockAuthApiError(
            'The account changed. Reload it and try again.',
            { status: 409, code: 'VERSION_CONFLICT', isUncertain: false },
        );
    }

    if (
        scenario === 'invalid_timezone' ||
        !isValidIanaTimezone(payload.timezone)
    ) {
        throw new MockAuthApiError('Select a valid IANA timezone.', {
            status: 422,
            code: 'VALIDATION_FAILED',
            fields: {
                timezone: ['Select a valid IANA timezone.'],
            },
            isUncertain: false,
        });
    }

    const nextZone = payload.timezone.trim();
    if (
        nextZone === accountState.currentTimezoneEntry.timezone ||
        nextZone === accountState.pendingTimezoneEntry?.timezone
    ) {
        return {
            data: {
                current: { ...accountState.currentTimezoneEntry },
                pending: accountState.pendingTimezoneEntry
                    ? { ...accountState.pendingTimezoneEntry }
                    : null,
                version: accountState.user.version,
            },
            meta: {
                calculated_at: '2026-12-09T14:30:00Z',
                timezone: accountState.user.timezone,
            },
        };
    }

    const boundaryIso =
        accountState.pendingTimezoneEntry?.effective_from ??
        '2026-12-10T05:00:00Z';

    accountState.currentTimezoneEntry = {
        ...accountState.currentTimezoneEntry,
        effective_until: boundaryIso,
    };
    accountState.pendingTimezoneEntry = {
        timezone: nextZone,
        effective_from: boundaryIso,
        effective_until: null,
    };

    const completedPast = accountState.timezoneHistory.filter(
        (entry) =>
            entry.effective_from <
            accountState.currentTimezoneEntry.effective_from,
    );
    accountState.timezoneHistory = [
        ...completedPast,
        { ...accountState.currentTimezoneEntry },
        { ...accountState.pendingTimezoneEntry },
    ];

    accountState.user = {
        ...accountState.user,
        version: accountState.user.version + 1,
    };

    return {
        data: {
            current: { ...accountState.currentTimezoneEntry },
            pending: { ...accountState.pendingTimezoneEntry },
            version: accountState.user.version,
        },
        meta: {
            calculated_at: '2026-12-09T14:30:00Z',
            timezone: accountState.user.timezone,
        },
    };
}
