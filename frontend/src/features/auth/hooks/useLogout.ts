import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { logoutAuthenticatedSession } from '@/features/auth/api/authApi';
import { normalizeApiError, type NormalizedApiError } from '@/lib/api/errors';
import { useAuthSession } from '@/lib/auth/session';
import type { SettingsDevScenario } from '@/mocks/authMock';

export interface UseLogoutOptions {
    devScenario?: SettingsDevScenario;
}

export function useLogout({ devScenario }: UseLogoutOptions = {}) {
    const navigate = useNavigate();
    const { clearSession, reconcileSessionAfterUncertainLogout } =
        useAuthSession();
    const [logoutError, setLogoutError] = useState<NormalizedApiError | null>(
        null,
    );
    const [reconcileMessage, setReconcileMessage] = useState<string | null>(
        null,
    );

    const mutation = useMutation({
        mutationFn: async () => {
            await logoutAuthenticatedSession(devScenario);
        },
        onSuccess: () => {
            setLogoutError(null);
            setReconcileMessage(null);
            clearSession({ broadcast: true, reason: 'logout' });
            void navigate('/login', { replace: true });
        },
        onError: (err) => {
            const normalized = normalizeApiError(err);
            // If server confirms session already expired (401/419), session is ended
            if (normalized.status === 401 || normalized.status === 419) {
                setLogoutError(null);
                setReconcileMessage(null);
                clearSession({ broadcast: true, reason: 'logout' });
                void navigate('/login', { replace: true });
                return;
            }
            // Do NOT claim backend logout succeeded when transport/server outcome is uncertain
            setLogoutError(normalized);
            setReconcileMessage(null);
        },
    });

    const verifySessionStatus = async () => {
        const result = await reconcileSessionAfterUncertainLogout();
        if (result === 'signed_out') {
            setLogoutError(null);
            void navigate('/login', { replace: true });
            return;
        }
        if (result === 'still_signed_in') {
            setReconcileMessage(
                'Your server session is still active. Retry Sign out when your connection is steady.',
            );
            return;
        }
        setReconcileMessage(
            'Could not verify session status yet. Keep an active connection and retry Sign out.',
        );
    };

    const clearLocalViewOnly = () => {
        clearSession({ broadcast: false, reason: 'logout' });
        void navigate('/login', { replace: true });
    };

    return {
        logout: () => mutation.mutate(),
        isPending: mutation.isPending,
        logoutError,
        reconcileMessage,
        verifySessionStatus,
        clearLocalViewOnly,
        resetError: () => {
            setLogoutError(null);
            setReconcileMessage(null);
        },
    };
}
