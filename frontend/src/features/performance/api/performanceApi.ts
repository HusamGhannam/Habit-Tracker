import type {
    HabitAnalyticsResponse,
    HabitDetailsDevScenario,
    HabitPeriodsResponse,
    HabitProgressResponse,
    HabitStreaksResponse,
} from '@/features/habits/types/habit.types';
import { createApiClient } from '@/lib/api/client';

const api = createApiClient();

export interface FetchHabitPerformanceOptions {
    habitId: number;
    signal?: AbortSignal;
    previewScenario?: HabitDetailsDevScenario;
}

export async function fetchHabitProgress({
    habitId,
    signal,
    previewScenario = 'default',
}: FetchHabitPerformanceOptions): Promise<HabitProgressResponse> {
    if (import.meta.env.DEV) {
        const { fetchMockHabitProgress } = await import('@/mocks/habitsMock');
        return fetchMockHabitProgress(habitId, previewScenario);
    }

    const response = await api.get<HabitProgressResponse>(
        `/habits/${habitId}/progress`,
        { signal },
    );
    return response.data;
}

export async function fetchHabitStreaks({
    habitId,
    signal,
    previewScenario = 'default',
}: FetchHabitPerformanceOptions): Promise<HabitStreaksResponse> {
    if (import.meta.env.DEV) {
        const { fetchMockHabitStreaks } = await import('@/mocks/habitsMock');
        return fetchMockHabitStreaks(habitId, previewScenario);
    }

    const response = await api.get<HabitStreaksResponse>(
        `/habits/${habitId}/streaks`,
        { signal },
    );
    return response.data;
}

export interface FetchHabitPeriodsOptions extends FetchHabitPerformanceOptions {
    from: string;
    to: string;
}

export async function fetchHabitPeriods({
    habitId,
    from,
    to,
    signal,
    previewScenario = 'default',
}: FetchHabitPeriodsOptions): Promise<HabitPeriodsResponse> {
    if (import.meta.env.DEV) {
        const { fetchMockHabitPeriods } = await import('@/mocks/habitsMock');
        return fetchMockHabitPeriods(habitId, previewScenario, from, to);
    }

    const response = await api.get<HabitPeriodsResponse>(
        `/habits/${habitId}/periods`,
        { params: { from, to }, signal },
    );
    return response.data;
}

export async function fetchHabitAnalytics({
    habitId,
    signal,
    previewScenario = 'default',
}: FetchHabitPerformanceOptions): Promise<HabitAnalyticsResponse> {
    if (import.meta.env.DEV) {
        const { fetchMockHabitAnalytics } = await import('@/mocks/habitsMock');
        return fetchMockHabitAnalytics(habitId, previewScenario);
    }

    const response = await api.get<HabitAnalyticsResponse>(
        `/analytics/habits/${habitId}`,
        { params: { range: 'all_time', include_archived: true }, signal },
    );
    return response.data;
}
