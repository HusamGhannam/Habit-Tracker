import type {
    ChangePasswordPayload,
    ChangeTimezonePayload,
    TimezoneHistoryResponse,
    TimezoneScheduleResponse,
    UpdateProfilePayload,
    UserProfile,
} from '@/features/account/types/account.types';
import type { MessageResponse } from '@/features/auth/types/auth.types';
import { createApiClient } from '@/lib/api/client';
import { executeWithCsrfRecovery } from '@/lib/api/csrf';
import type { SettingsDevScenario } from '@/mocks/authMock';

const api = createApiClient();

export interface UserProfileResponse {
    data: UserProfile;
    meta?: {
        calculated_at?: string;
        timezone?: string;
    };
}

export async function fetchAccountProfile(
    signal?: AbortSignal,
    devScenario?: SettingsDevScenario,
): Promise<UserProfileResponse> {
    if (import.meta.env.DEV) {
        const { fetchMockAuthMe } = await import('@/mocks/authMock');
        return fetchMockAuthMe(
            devScenario === 'session_expired' ? 'session_expired' : 'default',
        );
    }

    const response = await api.get<UserProfileResponse>('/me', { signal });
    return response.data;
}

export async function updateAccountProfile(
    payload: UpdateProfilePayload,
    devScenario?: SettingsDevScenario,
): Promise<UserProfileResponse> {
    if (import.meta.env.DEV) {
        const { updateMockProfile } = await import('@/mocks/authMock');
        return updateMockProfile(payload, devScenario);
    }

    return executeWithCsrfRecovery(async () => {
        const response = await api.patch<UserProfileResponse>('/me', payload);
        return response.data;
    });
}

export async function changeAccountPassword(
    payload: ChangePasswordPayload,
    devScenario?: SettingsDevScenario,
): Promise<MessageResponse> {
    if (import.meta.env.DEV) {
        const { changeMockPassword } = await import('@/mocks/authMock');
        return changeMockPassword(payload, devScenario);
    }

    return executeWithCsrfRecovery(async () => {
        const response = await api.put<MessageResponse>(
            '/me/password',
            payload,
        );
        return response.data;
    });
}

export async function fetchAccountTimezoneHistory(
    signal?: AbortSignal,
    devScenario?: SettingsDevScenario,
): Promise<TimezoneHistoryResponse> {
    if (import.meta.env.DEV) {
        const { fetchMockTimezoneHistory } = await import('@/mocks/authMock');
        return fetchMockTimezoneHistory(devScenario);
    }

    const response = await api.get<TimezoneHistoryResponse>(
        '/me/timezone-history',
        { signal },
    );
    return response.data;
}

export async function scheduleAccountTimezone(
    payload: ChangeTimezonePayload,
    devScenario?: SettingsDevScenario,
): Promise<TimezoneScheduleResponse> {
    if (import.meta.env.DEV) {
        const { scheduleMockTimezone } = await import('@/mocks/authMock');
        return scheduleMockTimezone(payload, devScenario);
    }

    return executeWithCsrfRecovery(async () => {
        const response = await api.put<TimezoneScheduleResponse>(
            '/me/timezone',
            payload,
        );
        return response.data;
    });
}
