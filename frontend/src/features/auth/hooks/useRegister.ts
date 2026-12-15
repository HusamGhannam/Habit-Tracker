import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRef } from 'react';
import { useNavigate } from 'react-router';
import {
    fetchAuthenticatedUser,
    registerAccount,
} from '@/features/auth/api/authApi';
import type { RegisterPayload } from '@/features/auth/types/auth.types';
import { normalizeApiError, type NormalizedApiError } from '@/lib/api/errors';
import { validateSafeReturnPath } from '@/lib/auth/redirect';
import { useAuthSession } from '@/lib/auth/session';
import type { AuthDevScenario } from '@/mocks/authMock';

export interface UseRegisterOptions {
    redirectTo?: string | null;
    devScenario?: AuthDevScenario;
    onError?: (error: NormalizedApiError) => void;
}

export function useRegister({
    redirectTo,
    devScenario = 'default',
    onError,
}: UseRegisterOptions = {}) {
    const queryClient = useQueryClient();
    const navigate = useNavigate();
    const { establishAuthenticatedSession } = useAuthSession();
    const submittingRef = useRef(false);

    const mutation = useMutation({
        mutationFn: async (payload: RegisterPayload) => {
            const normalizedPayload: RegisterPayload = {
                name: payload.name.trim(),
                email: payload.email.trim().toLowerCase(),
                password: payload.password,
                password_confirmation: payload.password_confirmation,
                timezone: payload.timezone.trim(),
            };

            const response = await registerAccount(
                normalizedPayload,
                devScenario,
            );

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

    const submit = async (payload: RegisterPayload) => {
        if (submittingRef.current || mutation.isPending) {
            return;
        }
        submittingRef.current = true;
        try {
            return await mutation.mutateAsync(payload);
        } catch {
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
