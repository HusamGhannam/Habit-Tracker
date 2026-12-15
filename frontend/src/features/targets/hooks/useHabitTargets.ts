import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
    ActionDevOutcome,
    HabitDetailsDevScenario,
    PendingTargetPayload,
} from '@/features/habits/types/habit.types';
import {
    fetchHabitTargets,
    schedulePendingTarget,
} from '@/features/targets/api/targetsApi';

export interface UseHabitTargetsOptions {
    enabled?: boolean;
    previewScenario?: HabitDetailsDevScenario;
}

export function useHabitTargets(
    habitId: number,
    {
        enabled = true,
        previewScenario = 'default',
    }: UseHabitTargetsOptions = {},
) {
    return useQuery({
        queryKey: import.meta.env.DEV
            ? ['dev-preview', 'habit', habitId, 'targets', previewScenario]
            : ['private', 'current', 'habit', habitId, 'targets'],
        queryFn: ({ signal }) =>
            fetchHabitTargets({
                habitId,
                signal,
                previewScenario: import.meta.env.DEV
                    ? previewScenario
                    : undefined,
            }),
        enabled: enabled && habitId > 0,
        staleTime: 20_000,
    });
}

export interface SchedulePendingTargetMutationVariables {
    habitId: number;
    payload: PendingTargetPayload;
    simulateOutcome?: ActionDevOutcome;
}

export function useSchedulePendingTargetMutation() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({
            habitId,
            payload,
            simulateOutcome,
        }: SchedulePendingTargetMutationVariables) =>
            schedulePendingTarget({
                habitId,
                payload,
                simulateOutcome,
            }),
        onSuccess: async (_response, variables) => {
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
                    queryKey: ['private', 'current', 'analytics'],
                }),
                queryClient.invalidateQueries({
                    queryKey: ['dev-preview', 'analytics'],
                }),
            ]);
        },
    });
}
