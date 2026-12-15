import { useQueryClient } from '@tanstack/react-query';
import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useRef,
    useState,
    type PropsWithChildren,
} from 'react';
import { createApiClient } from '@/lib/api/client';
import { normalizeApiError, type NormalizedApiError } from '@/lib/api/errors';
import type { components } from '@/lib/api/generated/schema';

export type AuthUser = components['schemas']['User'];

export type AuthSessionStatus =
    | 'unknown'
    | 'checking'
    | 'authenticated'
    | 'unauthenticated'
    | 'expired'
    | 'error';

export type AuthSessionOrigin = 'backend' | 'dev-preview' | 'explicit';

export interface AuthSessionContextValue {
    status: AuthSessionStatus;
    user: AuthUser | null;
    error: NormalizedApiError | null;
    origin: AuthSessionOrigin;
    sessionGeneration: number;
    expiredNotice: string | null;
    bootstrapSession: () => Promise<AuthUser | null>;
    establishAuthenticatedSession: (
        user: AuthUser,
        options?: { origin?: AuthSessionOrigin },
    ) => void;
    updateSessionUser: (user: AuthUser) => void;
    markSessionExpired: (message?: string) => void;
    clearSession: (options?: {
        broadcast?: boolean;
        reason?: 'logout' | 'expired';
    }) => void;
    clearExpiredNotice: () => void;
    reconcileSessionAfterUncertainLogout: () => Promise<
        'signed_out' | 'still_signed_in' | 'uncertain'
    >;
}

const DEFAULT_EXPIRED_MESSAGE =
    'Your session has expired. Sign in again to continue.';

const AUTH_BROADCAST_CHANNEL = 'small-steps:auth-sync';

const AuthSessionContext = createContext<AuthSessionContextValue | null>(null);

const apiClient = createApiClient();

export const AUTH_ME_QUERY_KEY = ['auth', 'me'] as const;

export interface AuthSessionProviderProps extends PropsWithChildren {
    /** Allows tests to override initial session resolution when needed. */
    initialState?: {
        status: AuthSessionStatus;
        user: AuthUser | null;
        origin?: AuthSessionOrigin;
        expiredNotice?: string | null;
    };
}

export function AuthSessionProvider({
    children,
    initialState,
}: AuthSessionProviderProps) {
    const queryClient = useQueryClient();
    const isDevMode = import.meta.env.DEV;

    const [status, setStatus] = useState<AuthSessionStatus>(() => {
        if (initialState) return initialState.status;
        return isDevMode ? 'authenticated' : 'checking';
    });

    const [user, setUser] = useState<AuthUser | null>(() => {
        if (initialState) return initialState.user;
        return null;
    });

    const [origin, setOrigin] = useState<AuthSessionOrigin>(() => {
        if (initialState?.origin) return initialState.origin;
        return isDevMode ? 'dev-preview' : 'backend';
    });

    const [error, setError] = useState<NormalizedApiError | null>(null);
    const [expiredNotice, setExpiredNotice] = useState<string | null>(
        initialState?.expiredNotice ?? null,
    );
    const [sessionGeneration, setSessionGeneration] = useState(1);

    const statusRef = useRef(status);
    const userRef = useRef(user);
    const generationRef = useRef(sessionGeneration);
    const inFlightBootstrapRef = useRef<Promise<AuthUser | null> | null>(null);
    const channelRef = useRef<BroadcastChannel | null>(null);

    statusRef.current = status;
    userRef.current = user;
    generationRef.current = sessionGeneration;

    const purgePrivateCache = useCallback(() => {
        void queryClient.cancelQueries({ queryKey: ['private'] });
        queryClient.removeQueries({ queryKey: ['private'] });
        queryClient.removeQueries({ queryKey: AUTH_ME_QUERY_KEY });
        queryClient.removeQueries({ queryKey: ['habits'] });
        queryClient.removeQueries({ queryKey: ['dashboard'] });
        queryClient.removeQueries({ queryKey: ['entries'] });
        queryClient.removeQueries({ queryKey: ['history'] });
        queryClient.removeQueries({ queryKey: ['analytics'] });
        queryClient.removeQueries({ queryKey: ['account'] });
    }, [queryClient]);

    const broadcastAuthEvent = useCallback(
        (type: 'logout' | 'session_changed') => {
            if (typeof BroadcastChannel === 'undefined') return;
            try {
                if (!channelRef.current) {
                    channelRef.current = new BroadcastChannel(
                        AUTH_BROADCAST_CHANNEL,
                    );
                }
                channelRef.current.postMessage({ type });
            } catch {
                // Ignore BroadcastChannel restriction errors
            }
        },
        [],
    );

    const establishAuthenticatedSession = useCallback(
        (nextUser: AuthUser, options?: { origin?: AuthSessionOrigin }) => {
            const previousUserId = userRef.current?.id;
            if (
                previousUserId !== undefined &&
                previousUserId !== nextUser.id
            ) {
                purgePrivateCache();
                setSessionGeneration((prev) => prev + 1);
            }
            userRef.current = nextUser;
            setUser(nextUser);
            setStatus('authenticated');
            setOrigin(options?.origin ?? (isDevMode ? 'explicit' : 'backend'));
            setError(null);
            setExpiredNotice(null);
            queryClient.setQueryData(AUTH_ME_QUERY_KEY, { data: nextUser });
        },
        [isDevMode, purgePrivateCache, queryClient],
    );

    const updateSessionUser = useCallback(
        (nextUser: AuthUser) => {
            userRef.current = nextUser;
            setUser(nextUser);
            queryClient.setQueryData(AUTH_ME_QUERY_KEY, { data: nextUser });
        },
        [queryClient],
    );

    const markSessionExpired = useCallback(
        (message?: string) => {
            if (statusRef.current === 'expired' && !userRef.current) {
                return;
            }
            purgePrivateCache();
            userRef.current = null;
            setUser(null);
            setStatus('expired');
            setError(null);
            setExpiredNotice(message || DEFAULT_EXPIRED_MESSAGE);
            setSessionGeneration((prev) => prev + 1);
        },
        [purgePrivateCache],
    );

    const clearSession = useCallback(
        (options?: { broadcast?: boolean; reason?: 'logout' | 'expired' }) => {
            purgePrivateCache();
            userRef.current = null;
            setUser(null);
            setError(null);
            setStatus(
                options?.reason === 'expired' ? 'expired' : 'unauthenticated',
            );
            setExpiredNotice(
                options?.reason === 'expired' ? DEFAULT_EXPIRED_MESSAGE : null,
            );
            setOrigin(isDevMode ? 'explicit' : 'backend');
            setSessionGeneration((prev) => prev + 1);

            if (options?.broadcast) {
                broadcastAuthEvent('logout');
            }
        },
        [broadcastAuthEvent, isDevMode, purgePrivateCache],
    );

    const clearExpiredNotice = useCallback(() => {
        setExpiredNotice(null);
    }, []);

    const fetchSessionIdentity = useCallback(async (): Promise<AuthUser> => {
        if (import.meta.env.DEV) {
            const { fetchMockAuthMe } = await import('@/mocks/authMock');
            const response = await fetchMockAuthMe();
            return response.data;
        }
        const response = await apiClient.get<{ data: AuthUser }>('/me');
        return response.data.data;
    }, []);

    const bootstrapSession = useCallback(async (): Promise<AuthUser | null> => {
        if (inFlightBootstrapRef.current) {
            return inFlightBootstrapRef.current;
        }

        const startGeneration = generationRef.current;
        setStatus('checking');
        setError(null);

        const promise = (async () => {
            try {
                const resolvedUser = await fetchSessionIdentity();
                if (generationRef.current !== startGeneration) {
                    return null;
                }
                establishAuthenticatedSession(resolvedUser, {
                    origin: isDevMode ? origin : 'backend',
                });
                return resolvedUser;
            } catch (err) {
                if (generationRef.current !== startGeneration) {
                    return null;
                }
                const normalized = normalizeApiError(err);
                if (normalized.status === 401 || normalized.status === 419) {
                    const wasAuthenticated =
                        statusRef.current === 'authenticated' ||
                        userRef.current !== null;
                    purgePrivateCache();
                    userRef.current = null;
                    setUser(null);
                    setError(null);
                    if (wasAuthenticated) {
                        setStatus('expired');
                        setExpiredNotice(DEFAULT_EXPIRED_MESSAGE);
                    } else {
                        setStatus('unauthenticated');
                    }
                    return null;
                }

                userRef.current = null;
                setUser(null);
                setError(normalized);
                setStatus('error');
                return null;
            } finally {
                inFlightBootstrapRef.current = null;
            }
        })();

        inFlightBootstrapRef.current = promise;
        return promise;
    }, [
        establishAuthenticatedSession,
        fetchSessionIdentity,
        isDevMode,
        origin,
        purgePrivateCache,
    ]);

    const reconcileSessionAfterUncertainLogout = useCallback(async () => {
        try {
            const currentUser = await fetchSessionIdentity();
            updateSessionUser(currentUser);
            return 'still_signed_in' as const;
        } catch (err) {
            const normalized = normalizeApiError(err);
            if (normalized.status === 401 || normalized.status === 419) {
                clearSession({ broadcast: true, reason: 'logout' });
                return 'signed_out' as const;
            }
            return 'uncertain' as const;
        }
    }, [clearSession, fetchSessionIdentity, updateSessionUser]);

    // Bootstrap /me on initial mount unless initialState already determined or dev mock populated
    useEffect(() => {
        if (initialState) {
            return;
        }

        if (isDevMode) {
            let active = true;
            void import('@/mocks/authMock').then(
                ({ getMockCurrentSessionState }) => {
                    if (!active) return;
                    const mockState = getMockCurrentSessionState();
                    if (
                        mockState.status === 'authenticated' &&
                        mockState.user
                    ) {
                        userRef.current = mockState.user;
                        setUser(mockState.user);
                        setStatus('authenticated');
                    } else if (mockState.status === 'unauthenticated') {
                        userRef.current = null;
                        setUser(null);
                        setStatus('unauthenticated');
                        setOrigin('explicit');
                    } else if (mockState.status === 'expired') {
                        userRef.current = null;
                        setUser(null);
                        setStatus('expired');
                        setExpiredNotice(DEFAULT_EXPIRED_MESSAGE);
                        setOrigin('explicit');
                    }
                },
            );
            return () => {
                active = false;
            };
        }

        void bootstrapSession();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // Cross-tab logout synchronization & bfcache revalidation
    useEffect(() => {
        let channel: BroadcastChannel | null = null;
        if (typeof BroadcastChannel !== 'undefined') {
            try {
                channel = new BroadcastChannel(AUTH_BROADCAST_CHANNEL);
                channelRef.current = channel;
                channel.onmessage = (
                    event: MessageEvent<{ type?: string }>,
                ) => {
                    if (event.data?.type === 'logout') {
                        purgePrivateCache();
                        userRef.current = null;
                        setUser(null);
                        setStatus('unauthenticated');
                        setExpiredNotice(null);
                        setSessionGeneration((prev) => prev + 1);
                    } else if (event.data?.type === 'session_changed') {
                        void bootstrapSession();
                    }
                };
            } catch {
                // Ignore unsupported BroadcastChannel contexts
            }
        }

        const handlePageShow = (event: PageTransitionEvent) => {
            if (event.persisted && !isDevMode) {
                void bootstrapSession();
            }
        };
        window.addEventListener('pageshow', handlePageShow);

        return () => {
            window.removeEventListener('pageshow', handlePageShow);
            channel?.close();
            if (channelRef.current === channel) {
                channelRef.current = null;
            }
        };
    }, [bootstrapSession, isDevMode, purgePrivateCache]);

    const value = useMemo<AuthSessionContextValue>(
        () => ({
            status,
            user,
            error,
            origin,
            sessionGeneration,
            expiredNotice,
            bootstrapSession,
            establishAuthenticatedSession,
            updateSessionUser,
            markSessionExpired,
            clearSession,
            clearExpiredNotice,
            reconcileSessionAfterUncertainLogout,
        }),
        [
            status,
            user,
            error,
            origin,
            sessionGeneration,
            expiredNotice,
            bootstrapSession,
            establishAuthenticatedSession,
            updateSessionUser,
            markSessionExpired,
            clearSession,
            clearExpiredNotice,
            reconcileSessionAfterUncertainLogout,
        ],
    );

    return (
        <AuthSessionContext.Provider value={value}>
            {children}
        </AuthSessionContext.Provider>
    );
}

export function useAuthSession(): AuthSessionContextValue {
    const context = useContext(AuthSessionContext);
    if (!context) {
        throw new Error(
            'useAuthSession must be used inside an AuthSessionProvider.',
        );
    }
    return context;
}

export function useOptionalAuthSession(): AuthSessionContextValue | null {
    return useContext(AuthSessionContext);
}
