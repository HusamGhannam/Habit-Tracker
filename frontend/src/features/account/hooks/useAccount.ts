import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import {
    changeAccountPassword,
    fetchAccountProfile,
    updateAccountProfile,
} from '@/features/account/api/accountApi';
import type {
    ChangePasswordPayload,
    UpdateProfilePayload,
} from '@/features/account/types/account.types';
import { normalizeApiError } from '@/lib/api/errors';
import { AUTH_ME_QUERY_KEY, useAuthSession } from '@/lib/auth/session';
import type { SettingsDevScenario } from '@/mocks/authMock';

export const ACCOUNT_PROFILE_QUERY_KEY = ['account', 'profile'] as const;

export function useAccountProfile(devScenario?: SettingsDevScenario) {
    const { updateSessionUser, markSessionExpired } = useAuthSession();
    const readScenario =
        devScenario === 'session_expired' ? 'session_expired' : 'default';

    const query = useQuery({
        queryKey: [...ACCOUNT_PROFILE_QUERY_KEY, readScenario],
        queryFn: ({ signal }) => fetchAccountProfile(signal, readScenario),
        placeholderData: (previousData) => previousData,
        retry: (failureCount, err) => {
            const normalized = normalizeApiError(err);
            if (normalized.status === 401 || normalized.status === 419) {
                return false;
            }
            return failureCount < 1;
        },
    });

    useEffect(() => {
        if (query.data?.data) {
            updateSessionUser(query.data.data);
        }
    }, [query.data, updateSessionUser]);

    useEffect(() => {
        if (query.error) {
            const normalized = normalizeApiError(query.error);
            if (normalized.status === 401 || normalized.status === 419) {
                markSessionExpired(normalized.message);
            }
        }
    }, [markSessionExpired, query.error]);

    return {
        ...query,
        profile: query.data?.data ?? null,
        normalizedError: query.error ? normalizeApiError(query.error) : null,
    };
}

export function useUpdateProfile(devScenario?: SettingsDevScenario) {
    const queryClient = useQueryClient();
    const { updateSessionUser, markSessionExpired } = useAuthSession();

    const mutation = useMutation({
        mutationFn: (payload: UpdateProfilePayload) =>
            updateAccountProfile(
                {
                    name: payload.name?.trim(),
                    email: payload.email?.trim().toLowerCase(),
                    version: payload.version,
                },
                devScenario,
            ),
        onSuccess: (response) => {
            updateSessionUser(response.data);
            queryClient.setQueryData(
                [...ACCOUNT_PROFILE_QUERY_KEY, devScenario ?? 'default'],
                response,
            );
            void queryClient.invalidateQueries({
                queryKey: ACCOUNT_PROFILE_QUERY_KEY,
            });
            void queryClient.invalidateQueries({ queryKey: AUTH_ME_QUERY_KEY });
            void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
        },
        onError: (err) => {
            const normalized = normalizeApiError(err);
            if (normalized.status === 401 || normalized.status === 419) {
                markSessionExpired(normalized.message);
            }
        },
    });

    const normalizedError = mutation.error
        ? normalizeApiError(mutation.error)
        : null;

    return {
        ...mutation,
        normalizedError,
        isVersionConflict: normalizedError?.status === 409,
    };
}

export function useChangePassword(devScenario?: SettingsDevScenario) {
    const queryClient = useQueryClient();
    const { bootstrapSession, markSessionExpired } = useAuthSession();

    const mutation = useMutation({
        mutationFn: (payload: ChangePasswordPayload) =>
            changeAccountPassword(payload, devScenario),
        onSuccess: async () => {
            // Backend returns { message } without incremented user version; re-fetch /me
            await queryClient.invalidateQueries({
                queryKey: ACCOUNT_PROFILE_QUERY_KEY,
            });
            await queryClient.invalidateQueries({
                queryKey: AUTH_ME_QUERY_KEY,
            });
            await bootstrapSession();
        },
        onError: (err) => {
            const normalized = normalizeApiError(err);
            if (normalized.status === 401 || normalized.status === 419) {
                markSessionExpired(normalized.message);
            }
        },
    });

    const normalizedError = mutation.error
        ? normalizeApiError(mutation.error)
        : null;

    return {
        ...mutation,
        normalizedError,
        isVersionConflict: normalizedError?.status === 409,
    };
}
