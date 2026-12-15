import { useQuery } from '@tanstack/react-query';
import { fetchHabitsList } from '@/features/habits/api/habitsApi';
import type { ArchivedHabitsDevScenario } from '@/features/habits/types/habit.types';

export function useArchivedHabits(
    previewScenario: ArchivedHabitsDevScenario = 'populated',
) {
    const isSimulatedLoading =
        import.meta.env.DEV && previewScenario === 'loading';

    const query = useQuery({
        queryKey: import.meta.env.DEV
            ? ['dev-preview', 'habits', 'archived', previewScenario]
            : ['private', 'current', 'habits', 'archived'],
        queryFn: ({ signal }) =>
            fetchHabitsList({
                params: { status: 'archived' },
                signal,
                archivedScenario: import.meta.env.DEV
                    ? previewScenario
                    : undefined,
            }),
        enabled: !isSimulatedLoading,
        staleTime: 20_000,
    });

    return {
        habits: query.data?.data ?? [],
        meta: query.data?.meta ?? null,
        isLoading: isSimulatedLoading || query.isLoading,
        isFetching: query.isFetching,
        isError: !isSimulatedLoading && query.isError,
        error: isSimulatedLoading ? null : query.error,
        refetch: query.refetch,
    };
}
