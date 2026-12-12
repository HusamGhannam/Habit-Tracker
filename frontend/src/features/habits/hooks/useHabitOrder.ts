import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
    fetchHabitsList,
    fetchUserOrderVersion,
    reorderHabits,
} from '@/features/habits/api/habitsApi';
import type {
    ActionDevOutcome,
    Habit,
    ReorderHabitsPayload,
} from '@/features/habits/types/habit.types';

const EMPTY_HABITS: Habit[] = [];

export function useHabitOrderData(enabled: boolean) {
    const activeHabitsQuery = useQuery({
        queryKey: import.meta.env.DEV
            ? ['dev-preview', 'habits', 'active', 'order-list']
            : ['private', 'current', 'habits', 'active', 'order-list'],
        queryFn: ({ signal }) =>
            fetchHabitsList({
                params: { status: 'active' },
                signal,
            }),
        enabled,
        staleTime: 10_000,
    });

    const userVersionQuery = useQuery({
        queryKey: import.meta.env.DEV
            ? ['dev-preview', 'user-order-version']
            : ['private', 'current', 'user-order-version'],
        queryFn: ({ signal }) => fetchUserOrderVersion(signal),
        enabled,
        staleTime: 0,
    });

    return {
        habits: activeHabitsQuery.data?.data ?? EMPTY_HABITS,
        userVersion: userVersionQuery.data ?? null,
        isLoading: activeHabitsQuery.isLoading || userVersionQuery.isLoading,
        isFetching: activeHabitsQuery.isFetching || userVersionQuery.isFetching,
        isError: activeHabitsQuery.isError || userVersionQuery.isError,
        error: activeHabitsQuery.error ?? userVersionQuery.error,
        refetchAll: async () => {
            await Promise.all([
                activeHabitsQuery.refetch(),
                userVersionQuery.refetch(),
            ]);
        },
    };
}

export interface ReorderHabitsVariables {
    payload: ReorderHabitsPayload;
    simulateOutcome?: ActionDevOutcome;
}

export function useReorderHabitsMutation() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ payload, simulateOutcome }: ReorderHabitsVariables) =>
            reorderHabits({ payload, simulateOutcome }),
        onSuccess: async () => {
            await Promise.all([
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
                    queryKey: ['private', 'current', 'user-order-version'],
                }),
                queryClient.invalidateQueries({
                    queryKey: ['dev-preview', 'user-order-version'],
                }),
                queryClient.invalidateQueries({
                    queryKey: ['private', 'current', 'habit'],
                }),
                queryClient.invalidateQueries({
                    queryKey: ['dev-preview', 'habit'],
                }),
            ]);
        },
    });
}
