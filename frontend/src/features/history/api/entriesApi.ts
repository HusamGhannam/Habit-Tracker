import type {
    HabitDetailsDevScenario,
    HabitEntriesResponse,
} from '@/features/habits/types/habit.types';
import type {
    EntryHistoryQueryParams,
    EntryHistoryResponse,
    HistoryDevScenario,
} from '@/features/history/types/history.types';
import { createApiClient } from '@/lib/api/client';

const api = createApiClient();

export interface FetchHabitRecentEntriesOptions {
    habitId: number;
    limit?: number;
    signal?: AbortSignal;
    previewScenario?: HabitDetailsDevScenario;
}

export async function fetchHabitRecentEntries({
    habitId,
    limit = 5,
    signal,
    previewScenario = 'default',
}: FetchHabitRecentEntriesOptions): Promise<HabitEntriesResponse> {
    if (import.meta.env.DEV) {
        const { fetchMockHabitEntries } = await import('@/mocks/habitsMock');
        return fetchMockHabitEntries(habitId, limit, previewScenario);
    }

    const response = await api.get<HabitEntriesResponse>(
        `/habits/${habitId}/entries`,
        {
            params: { limit, sort: 'newest', include_archived: true },
            signal,
        },
    );
    return response.data;
}

export interface FetchEntryHistoryOptions extends EntryHistoryQueryParams {
    signal?: AbortSignal;
    devScenario?: HistoryDevScenario;
}

export async function fetchEntryHistory({
    habitId,
    from,
    to,
    cursor,
    limit = 20,
    includeArchived = true,
    sort = 'newest',
    signal,
    devScenario = 'default',
}: FetchEntryHistoryOptions): Promise<EntryHistoryResponse> {
    if (import.meta.env.DEV) {
        const { fetchMockGlobalEntries } = await import('@/mocks/habitsMock');
        return fetchMockGlobalEntries(
            {
                habitId,
                from,
                to,
                cursor,
                limit,
                includeArchived,
                sort,
            },
            devScenario,
        );
    }

    const queryParams: Record<string, string | number | boolean> = {
        limit,
        sort,
        include_archived: includeArchived,
    };
    if (from) queryParams.from = from;
    if (to) queryParams.to = to;
    if (cursor) queryParams.cursor = cursor;

    if (habitId !== null && habitId !== undefined) {
        const response = await api.get<EntryHistoryResponse>(
            `/habits/${habitId}/entries`,
            {
                params: queryParams,
                signal,
            },
        );
        return response.data;
    }

    const response = await api.get<EntryHistoryResponse>('/entries', {
        params: queryParams,
        signal,
    });
    return response.data;
}
