import { useQuery } from '@tanstack/react-query';
import type { HabitDetailsDevScenario } from '@/features/habits/types/habit.types';
import {
    fetchHabitAnalytics,
    fetchHabitPeriods,
    fetchHabitProgress,
    fetchHabitStreaks,
} from '@/features/performance/api/performanceApi';

export interface UseHabitPerformanceOptions {
    enabled?: boolean;
    previewScenario?: HabitDetailsDevScenario;
}

export function useHabitProgress(
    habitId: number,
    {
        enabled = true,
        previewScenario = 'default',
    }: UseHabitPerformanceOptions = {},
) {
    return useQuery({
        queryKey: import.meta.env.DEV
            ? ['dev-preview', 'habit', habitId, 'progress', previewScenario]
            : ['private', 'current', 'habit', habitId, 'progress'],
        queryFn: ({ signal }) =>
            fetchHabitProgress({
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

export function useHabitStreaks(
    habitId: number,
    {
        enabled = true,
        previewScenario = 'default',
    }: UseHabitPerformanceOptions = {},
) {
    return useQuery({
        queryKey: import.meta.env.DEV
            ? ['dev-preview', 'habit', habitId, 'streaks', previewScenario]
            : ['private', 'current', 'habit', habitId, 'streaks'],
        queryFn: ({ signal }) =>
            fetchHabitStreaks({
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

export function useHabitPeriods(
    habitId: number,
    from: string,
    to: string,
    {
        enabled = true,
        previewScenario = 'default',
    }: UseHabitPerformanceOptions = {},
) {
    return useQuery({
        queryKey: import.meta.env.DEV
            ? [
                  'dev-preview',
                  'habit',
                  habitId,
                  'periods',
                  from,
                  to,
                  previewScenario,
              ]
            : ['private', 'current', 'habit', habitId, 'periods', from, to],
        queryFn: ({ signal }) =>
            fetchHabitPeriods({
                habitId,
                from,
                to,
                signal,
                previewScenario: import.meta.env.DEV
                    ? previewScenario
                    : undefined,
            }),
        enabled: enabled && habitId > 0 && Boolean(from) && Boolean(to),
        staleTime: 30_000,
    });
}

export function useHabitLifetimeMetrics(
    habitId: number,
    {
        enabled = true,
        previewScenario = 'default',
    }: UseHabitPerformanceOptions = {},
) {
    return useQuery({
        queryKey: import.meta.env.DEV
            ? ['dev-preview', 'habit', habitId, 'analytics', previewScenario]
            : ['private', 'current', 'habit', habitId, 'analytics'],
        queryFn: ({ signal }) =>
            fetchHabitAnalytics({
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
