import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRef } from 'react';
import { useNavigate } from 'react-router';
import {
    fetchAuthenticatedUser,
    loginWithCredentials,
} from '@/features/auth/api/authApi';
import type { LoginPayload } from '@/features/auth/types/auth.types';
import { normalizeApiError, type NormalizedApiError } from '@/lib/api/errors';
import { validateSafeReturnPath } from '@/lib/auth/redirect';
import { useAuthSession } from '@/lib/auth/session';
import type { AuthDevScenario } from '@/mocks/authMock';

export interface UseLoginOptions {
    redirectTo?: string | null;
    devScenario?: AuthDevScenario;
    onError?: (error: NormalizedApiError) => void;
}

export function useLogin({
    redirectTo,
    devScenario = 'default',
    onError,
}: UseLoginOptions = {}) {
    const queryClient = useQueryClient();
    const navigate = useNavigate();
    const { establishAuthenticatedSession } = useAuthSession();
    const submittingRef = useRef(false);

    const mutation = useMutation({
        mutationFn: async (payload: LoginPayload) => {
            const normalizedPayload: LoginPayload = {
                email: payload.email.trim().toLowerCase(),
                password: payload.password,
            };
            const response = await loginWithCredentials(
                normalizedPayload,
                devScenario,
            );

            // In production, confirm the established cookie session via /me when needed
            if (!import.meta.env.DEV) {
                try {
                    return await fetchAuthenticatedUser(undefined, devScenario);
                } catch {
                    return response;
                }
            }
            return response;
        },
        onSuccess: (response) => {
            submittingRef.current = false;
            queryClient.removeQueries({ queryKey: ['private'] });
            establishAuthenticatedSession(response.data, {
                origin: import.meta.env.DEV ? 'explicit' : 'backend',
            });
            const destination = validateSafeReturnPath(redirectTo, '/habits');
            void navigate(destination, { replace: true });
        },
        onError: (err) => {
            submittingRef.current = false;
            onError?.(normalizeApiError(err));
        },
    });

    const submit = async (payload: LoginPayload) => {
        if (submittingRef.current || mutation.isPending) {
            return;
        }
        submittingRef.current = true;
        try {
            return await mutation.mutateAsync(payload);
        } catch {
            // Caller receives error through onError / mutation.error
            return undefined;
        }
    };

    return {
        ...mutation,
        submit,
        normalizedError: mutation.error
            ? normalizeApiError(mutation.error)
            : null,
    };
}
