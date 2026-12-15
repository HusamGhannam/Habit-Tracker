import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import {
    archiveHabit,
    fetchHabitDetails,
    fetchHabitStatusHistory,
    restoreHabit,
} from '@/features/habits/api/habitsApi';
import type {
    ActionDevOutcome,
    HabitDetails,
    HabitDetailsDevScenario,
} from '@/features/habits/types/habit.types';

export interface UseHabitDetailsOptions {
    enabled?: boolean;
    previewScenario?: HabitDetailsDevScenario;
}

export function useHabitDetails(
    habitId: number,
    {
        enabled = true,
        previewScenario = 'default',
    }: UseHabitDetailsOptions = {},
) {
    const isSimulatedLoading =
        import.meta.env.DEV && previewScenario === 'loading';

    const query = useQuery({
        queryKey: import.meta.env.DEV
            ? ['dev-preview', 'habit', habitId, 'details', previewScenario]
            : ['private', 'current', 'habit', habitId, 'details'],
        queryFn: ({ signal }) =>
            fetchHabitDetails({
                habitId,
                signal,
                previewScenario: import.meta.env.DEV
                    ? previewScenario
                    : undefined,
            }),
        enabled: enabled && habitId > 0 && !isSimulatedLoading,
        staleTime: 20_000,
    });

    return {
        ...query,
        isLoading: isSimulatedLoading || query.isLoading,
    };
}

export function useHabitStatusHistory(
    habitId: number,
    {
        enabled = true,
        previewScenario = 'default',
    }: UseHabitDetailsOptions = {},
) {
    return useQuery({
        queryKey: import.meta.env.DEV
            ? [
                  'dev-preview',
                  'habit',
                  habitId,
                  'status-history',
                  previewScenario,
              ]
            : ['private', 'current', 'habit', habitId, 'status-history'],
        queryFn: ({ signal }) =>
            fetchHabitStatusHistory({
                habitId,
                signal,
                previewScenario: import.meta.env.DEV
                    ? previewScenario
                    : undefined,
            }),
        enabled: enabled && habitId > 0,
        staleTime: 30_000,
    });
}

export interface HabitLifecycleVariables {
    habitId: number;
    version: number;
    simulateOutcome?: ActionDevOutcome;
}

export function useArchiveHabitMutation() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({
            habitId,
            version,
            simulateOutcome,
        }: HabitLifecycleVariables) =>
            archiveHabit({ habitId, version, simulateOutcome }),
        onSuccess: async (_data, variables) => {
            await Promise.all([
                queryClient.invalidateQueries({
                    queryKey: [
                        'private',
                        'current',
                        'habit',
                        variables.habitId,
                    ],
                }),
                queryClient.invalidateQueries({
                    queryKey: ['dev-preview', 'habit', variables.habitId],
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
                    queryKey: ['private', 'current', 'analytics'],
                }),
                queryClient.invalidateQueries({
                    queryKey: ['dev-preview', 'analytics'],
                }),
            ]);
        },
    });
}

export function useRestoreHabitMutation() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({
            habitId,
            version,
            simulateOutcome,
        }: HabitLifecycleVariables) =>
            restoreHabit({ habitId, version, simulateOutcome }),
        onSuccess: async (_data, variables) => {
            await Promise.all([
                queryClient.invalidateQueries({
                    queryKey: [
                        'private',
                        'current',
                        'habit',
                        variables.habitId,
                    ],
                }),
                queryClient.invalidateQueries({
                    queryKey: ['dev-preview', 'habit', variables.habitId],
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
                    queryKey: ['private', 'current', 'analytics'],
                }),
                queryClient.invalidateQueries({
                    queryKey: ['dev-preview', 'analytics'],
                }),
            ]);
        },
    });
}

const MAX_TIMEOUT_MS = 2_147_483_647;

/**
 * Refreshes authoritative backend evaluations when a tracking period boundary
 * or scheduled pending-target effective_from instant passes, or when the user
 * returns to the tab, without mutating targets or statuses on the client.
 */
export function useHabitBoundaryRefresh(
    habitId: number,
    details: HabitDetails | null | undefined,
) {
    const queryClient = useQueryClient();

    useEffect(() => {
        if (!details || details.habit.status === 'archived') return;

        const candidates = [
            details.summary.period?.ends_at,
            details.habit.pending_target?.effective_from,
        ]
            .filter((iso): iso is string => Boolean(iso))
            .map((iso) => new Date(iso).getTime())
            .filter((ms) => Number.isFinite(ms));

        const now = Date.now();
        const futureInstants = candidates.filter((ms) => ms > now);
        const earliest =
            futureInstants.length > 0 ? Math.min(...futureInstants) : null;

        let timerId: number | undefined;
        if (earliest !== null) {
            const delay = earliest - now + 1000;
            if (delay > 0 && delay <= MAX_TIMEOUT_MS) {
                timerId = window.setTimeout(() => {
                    void Promise.all([
                        queryClient.invalidateQueries({
                            queryKey: ['private', 'current', 'habit', habitId],
                        }),
                        queryClient.invalidateQueries({
                            queryKey: ['dev-preview', 'habit', habitId],
                        }),
                    ]);
                }, delay);
            }
        }

        const handleVisibilityChange = () => {
            if (document.visibilityState !== 'visible') return;
            const currentNow = Date.now();
            const crossedBoundary = candidates.some((ms) => ms <= currentNow);
            if (crossedBoundary) {
                void Promise.all([
                    queryClient.invalidateQueries({
                        queryKey: ['private', 'current', 'habit', habitId],
                    }),
                    queryClient.invalidateQueries({
                        queryKey: ['dev-preview', 'habit', habitId],
                    }),
                ]);
            }
        };

        document.addEventListener('visibilitychange', handleVisibilityChange);
        return () => {
            if (timerId !== undefined) {
                window.clearTimeout(timerId);
            }
            document.removeEventListener(
                'visibilitychange',
                handleVisibilityChange,
            );
        };
    }, [habitId, details, queryClient]);
}
