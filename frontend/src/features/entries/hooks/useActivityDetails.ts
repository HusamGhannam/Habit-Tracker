import { useQuery } from '@tanstack/react-query';
import { fetchEntryDetails } from '@/features/entries/api/entriesApi';

export interface UseActivityDetailsOptions {
    enabled?: boolean;
}

export function getEntryDetailsQueryKey(entryId: number) {
    return import.meta.env.DEV
        ? (['dev-preview', 'entry', entryId] as const)
        : (['private', 'current', 'entry', entryId] as const);
}

export function useActivityDetails(
    entryId: number | null,
    { enabled = true }: UseActivityDetailsOptions = {},
) {
    const validId = entryId !== null && entryId > 0;

    return useQuery({
        queryKey: getEntryDetailsQueryKey(entryId ?? 0),
        queryFn: ({ signal }) =>
            fetchEntryDetails({
                entryId: entryId!,
                signal,
            }),
        enabled: enabled && validId,
        staleTime: 10_000,
    });
}
