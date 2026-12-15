import { useQuery } from '@tanstack/react-query';
import type { HabitDetailsDevScenario } from '@/features/habits/types/habit.types';
import { fetchHabitRecentEntries } from '@/features/history/api/entriesApi';

export interface UseRecentHabitEntriesOptions {
    habitId: number;
    limit?: number;
    enabled?: boolean;
    previewScenario?: HabitDetailsDevScenario;
}

export function useRecentHabitEntries({
    habitId,
    limit = 5,
    enabled = true,
    previewScenario = 'default',
}: UseRecentHabitEntriesOptions) {
    return useQuery({
        queryKey: import.meta.env.DEV
            ? [
                  'dev-preview',
                  'habit',
                  habitId,
                  'entries',
                  limit,
                  previewScenario,
              ]
            : ['private', 'current', 'habit', habitId, 'entries', limit],
        queryFn: ({ signal }) =>
            fetchHabitRecentEntries({
                habitId,
                limit,
                signal,
                previewScenario: import.meta.env.DEV
                    ? previewScenario
                    : undefined,
            }),
        enabled: enabled && habitId > 0,
        staleTime: 20_000,
    });
}
