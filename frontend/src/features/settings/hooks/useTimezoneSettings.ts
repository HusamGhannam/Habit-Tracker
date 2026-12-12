import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useMemo } from 'react';
import {
    fetchAccountTimezoneHistory,
    scheduleAccountTimezone,
} from '@/features/account/api/accountApi';
import { ACCOUNT_PROFILE_QUERY_KEY } from '@/features/account/hooks/useAccount';
import type {
    ChangeTimezonePayload,
    TimezoneEntry,
} from '@/features/account/types/account.types';
import { normalizeApiError } from '@/lib/api/errors';
import { AUTH_ME_QUERY_KEY, useAuthSession } from '@/lib/auth/session';
import type { SettingsDevScenario } from '@/mocks/authMock';

export const TIMEZONE_HISTORY_QUERY_KEY = [
    'account',
    'timezone-history',
] as const;

export interface DerivedTimezoneHistory {
    referenceIso: string;
    pastEntries: TimezoneEntry[];
    activeEntry: TimezoneEntry | null;
    pendingEntry: TimezoneEntry | null;
}

export function deriveTimezoneIntervals(
    entries: readonly TimezoneEntry[],
    referenceIso: string,
): DerivedTimezoneHistory {
    const refMs = Date.parse(referenceIso);
    const safeRefMs = Number.isNaN(refMs) ? Date.now() : refMs;

    const pastEntries: TimezoneEntry[] = [];
    let activeEntry: TimezoneEntry | null = null;
    let pendingEntry: TimezoneEntry | null = null;

    for (const entry of entries) {
        const fromMs = Date.parse(entry.effective_from);
        const untilMs = entry.effective_until
            ? Date.parse(entry.effective_until)
            : null;

        if (!Number.isNaN(fromMs) && fromMs > safeRefMs) {
            pendingEntry = entry;
        } else if (
            untilMs !== null &&
            !Number.isNaN(untilMs) &&
            untilMs <= safeRefMs
        ) {
            pastEntries.push(entry);
        } else {
            activeEntry = entry;
        }
    }

    return {
        referenceIso,
        pastEntries,
        activeEntry,
        pendingEntry,
    };
}

export function useTimezoneHistory(devScenario?: SettingsDevScenario) {
    const { markSessionExpired } = useAuthSession();

    const query = useQuery({
        queryKey: [...TIMEZONE_HISTORY_QUERY_KEY, devScenario ?? 'default'],
        queryFn: ({ signal }) =>
            fetchAccountTimezoneHistory(signal, devScenario),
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
        if (query.error) {
            const normalized = normalizeApiError(query.error);
            if (normalized.status === 401 || normalized.status === 419) {
                markSessionExpired(normalized.message);
            }
        }
    }, [markSessionExpired, query.error]);

    const derived = useMemo(() => {
        const entries = query.data?.data ?? [];
        const refIso =
            query.data?.meta?.calculated_at ?? new Date().toISOString();
        return deriveTimezoneIntervals(entries, refIso);
    }, [query.data]);

    return {
        ...query,
        entries: query.data?.data ?? [],
        ...derived,
        normalizedError: query.error ? normalizeApiError(query.error) : null,
    };
}

export function useScheduleTimezone(devScenario?: SettingsDevScenario) {
    const queryClient = useQueryClient();
    const { user, updateSessionUser, bootstrapSession, markSessionExpired } =
        useAuthSession();

    const mutation = useMutation({
        mutationFn: (payload: ChangeTimezonePayload) =>
            scheduleAccountTimezone(
                {
                    timezone: payload.timezone.trim(),
                    version: payload.version,
                },
                devScenario,
            ),
        onSuccess: async (response) => {
            if (user) {
                updateSessionUser({
                    ...user,
                    timezone: response.data.current.timezone,
                    version: response.data.version,
                });
            }

            await Promise.all([
                queryClient.invalidateQueries({
                    queryKey: TIMEZONE_HISTORY_QUERY_KEY,
                }),
                queryClient.invalidateQueries({
                    queryKey: ACCOUNT_PROFILE_QUERY_KEY,
                }),
                queryClient.invalidateQueries({
                    queryKey: AUTH_ME_QUERY_KEY,
                }),
                queryClient.invalidateQueries({
                    queryKey: ['private', 'current', 'dashboard'],
                }),
                queryClient.invalidateQueries({
                    queryKey: ['dev-preview', 'dashboard'],
                }),
                queryClient.invalidateQueries({
                    queryKey: ['private', 'current', 'habits'],
                }),
                queryClient.invalidateQueries({
                    queryKey: ['dev-preview', 'habits'],
                }),
                queryClient.invalidateQueries({
                    queryKey: ['private', 'current', 'habit'],
                }),
                queryClient.invalidateQueries({
                    queryKey: ['dev-preview', 'habit'],
                }),
                queryClient.invalidateQueries({
                    queryKey: ['private', 'current', 'entries'],
                }),
                queryClient.invalidateQueries({
                    queryKey: ['dev-preview', 'entries'],
                }),
                queryClient.invalidateQueries({
                    queryKey: ['private', 'current', 'analytics'],
                }),
                queryClient.invalidateQueries({
                    queryKey: ['dev-preview', 'analytics'],
                }),
            ]);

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
