import { useInfiniteQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import type { EntryHistoryItem } from '@/features/habits/types/habit.types';
import { fetchEntryHistory } from '@/features/history/api/entriesApi';
import { getReferenceNowIso } from '@/features/history/hooks/useHistoryFilters';
import type {
    HistoryDevScenario,
    HistorySortOrder,
    TimelineDateGroup,
} from '@/features/history/types/history.types';
import {
    formatTimelineDateHeading,
    getTrackingDateKey,
} from '@/lib/format/dates';

export interface UseActivityHistoryOptions {
    habitId: number | null;
    from?: string;
    to?: string;
    includeArchived: boolean;
    sort: HistorySortOrder;
    timezone: string;
    limit?: number;
    enabled?: boolean;
    devScenario?: HistoryDevScenario;
}

export function useActivityHistory({
    habitId,
    from,
    to,
    includeArchived,
    sort,
    timezone,
    limit = 20,
    enabled = true,
    devScenario = 'default',
}: UseActivityHistoryOptions) {
    const isSimulatedLoading = import.meta.env.DEV && devScenario === 'loading';

    const queryKey = import.meta.env.DEV
        ? [
              'dev-preview',
              'entries',
              {
                  habitId,
                  from: from ?? null,
                  to: to ?? null,
                  includeArchived,
                  sort,
                  limit,
              },
              devScenario,
          ]
        : [
              'private',
              'current',
              'entries',
              {
                  habitId,
                  from: from ?? null,
                  to: to ?? null,
                  includeArchived,
                  sort,
                  limit,
              },
          ];

    const query = useInfiniteQuery({
        queryKey,
        initialPageParam: null as string | null,
        queryFn: ({ pageParam, signal }) =>
            fetchEntryHistory({
                habitId,
                from,
                to,
                cursor: pageParam,
                limit,
                includeArchived,
                sort,
                signal,
                devScenario: import.meta.env.DEV ? devScenario : undefined,
            }),
        getNextPageParam: (lastPage) =>
            lastPage.meta?.has_more && lastPage.meta.next_cursor
                ? lastPage.meta.next_cursor
                : undefined,
        enabled: enabled && !isSimulatedLoading,
        staleTime: 20_000,
    });

    const entries = useMemo<EntryHistoryItem[]>(() => {
        if (!query.data) return [];
        const seenIds = new Set<number>();
        const deduped: EntryHistoryItem[] = [];
        for (const page of query.data.pages) {
            for (const entry of page.data) {
                // Deduplicate strictly by unique entry.id so identical entries remain intact.
                if (seenIds.has(entry.id)) continue;
                seenIds.add(entry.id);
                deduped.push(entry);
            }
        }
        return deduped;
    }, [query.data]);

    const resolvedTimezone = useMemo(() => {
        const pageTz = query.data?.pages[0]?.meta?.timezone;
        return pageTz || timezone;
    }, [query.data, timezone]);

    const dateGroups = useMemo<TimelineDateGroup[]>(() => {
        if (entries.length === 0) return [];
        const nowIso = getReferenceNowIso();
        const groups: TimelineDateGroup[] = [];
        const indexByKey = new Map<string, number>();

        for (const entry of entries) {
            const dateKey = getTrackingDateKey(
                entry.performed_at,
                resolvedTimezone,
            );
            const existingIdx = indexByKey.get(dateKey);
            if (existingIdx !== undefined) {
                groups[existingIdx]!.entries.push(entry);
            } else {
                const { title, subtitle } = formatTimelineDateHeading(
                    dateKey,
                    nowIso,
                    resolvedTimezone,
                );
                indexByKey.set(dateKey, groups.length);
                groups.push({
                    dateKey,
                    heading: title,
                    subheading: subtitle,
                    entries: [entry],
                });
            }
        }

        return groups;
    }, [entries, resolvedTimezone]);

    return {
        entries,
        dateGroups,
        resolvedTimezone,
        isLoading: isSimulatedLoading || query.isLoading,
        isFetching: query.isFetching,
        isFetchingNextPage: query.isFetchingNextPage,
        isError: !isSimulatedLoading && query.isError,
        isFetchNextPageError: query.isFetchNextPageError,
        error: isSimulatedLoading ? null : query.error,
        hasNextPage: Boolean(query.hasNextPage),
        fetchNextPage: query.fetchNextPage,
        refetch: query.refetch,
    };
}
