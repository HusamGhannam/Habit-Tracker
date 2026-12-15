import type {
    ForgotPasswordPayload,
    LoginPayload,
    MessageResponse,
    RegisterPayload,
    ResetPasswordPayload,
    UserResponse,
} from '@/features/auth/types/auth.types';
import { createApiClient } from '@/lib/api/client';
import { executeWithCsrfRecovery } from '@/lib/api/csrf';
import type { AuthDevScenario, SettingsDevScenario } from '@/mocks/authMock';

const api = createApiClient();

export async function fetchAuthenticatedUser(
    signal?: AbortSignal,
    devScenario: AuthDevScenario = 'default',
): Promise<UserResponse> {
    if (import.meta.env.DEV) {
        const { fetchMockAuthMe } = await import('@/mocks/authMock');
        return fetchMockAuthMe(devScenario);
    }

    const response = await api.get<UserResponse>('/me', { signal });
    return response.data;
}

export async function loginWithCredentials(
    payload: LoginPayload,
    devScenario: AuthDevScenario = 'default',
): Promise<UserResponse> {
    if (import.meta.env.DEV) {
        const { loginMockUser } = await import('@/mocks/authMock');
        return loginMockUser(payload, devScenario);
    }

    return executeWithCsrfRecovery(async () => {
        const response = await api.post<UserResponse>('/auth/login', payload);
        return response.data;
    });
}

export async function registerAccount(
    payload: RegisterPayload,
    devScenario: AuthDevScenario = 'default',
): Promise<UserResponse> {
    if (import.meta.env.DEV) {
        const { registerMockUser } = await import('@/mocks/authMock');
        return registerMockUser(payload, devScenario);
    }

    return executeWithCsrfRecovery(async () => {
        const response = await api.post<UserResponse>(
            '/auth/register',
            payload,
        );
        return response.data;
    });
}

export async function requestPasswordRecovery(
    payload: ForgotPasswordPayload,
    devScenario: AuthDevScenario = 'default',
): Promise<MessageResponse> {
    if (import.meta.env.DEV) {
        const { requestMockPasswordReset } = await import('@/mocks/authMock');
        return requestMockPasswordReset(payload, devScenario);
    }

    return executeWithCsrfRecovery(async () => {
        const response = await api.post<MessageResponse>(
            '/auth/forgot-password',
            payload,
        );
        return response.data;
    });
}

export async function submitPasswordReset(
    payload: ResetPasswordPayload,
    devScenario: AuthDevScenario = 'default',
): Promise<MessageResponse> {
    if (import.meta.env.DEV) {
        const { resetMockPassword } = await import('@/mocks/authMock');
        return resetMockPassword(payload, devScenario);
    }

    return executeWithCsrfRecovery(async () => {
        const response = await api.post<MessageResponse>(
            '/auth/reset-password',
            payload,
        );
        return response.data;
    });
}

export async function logoutAuthenticatedSession(
    devScenario?: SettingsDevScenario,
): Promise<void> {
    if (import.meta.env.DEV) {
        const { logoutMockUser } = await import('@/mocks/authMock');
        return logoutMockUser(devScenario);
    }

    return executeWithCsrfRecovery(async () => {
        await api.post('/auth/logout');
    });
}
