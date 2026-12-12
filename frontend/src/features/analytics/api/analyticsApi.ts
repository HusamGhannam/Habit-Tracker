import type {
    AnalyticsBehaviorResponse,
    AnalyticsComparisonResponse,
    AnalyticsDevScenario,
    AnalyticsFilterParams,
    AnalyticsHabitResponse,
    AnalyticsHabitsResponse,
    AnalyticsHeatmapParams,
    AnalyticsHeatmapResponse,
    AnalyticsOverviewResponse,
    AnalyticsTrendsParams,
    AnalyticsTrendsResponse,
} from '@/features/analytics/types/analytics.types';
import { readEnvironment } from '@/config/environment';
import { createApiClient } from '@/lib/api/client';

const api = createApiClient({
    ...readEnvironment(import.meta.env),
    apiTimeoutMs: 30_000,
});

export interface AnalyticsRequestOptions {
    signal?: AbortSignal;
    previewScenario?: AnalyticsDevScenario;
}

function buildFilterQuery(params: AnalyticsFilterParams) {
    return {
        range: params.range ?? 'last_30_days',
        ...(params.range === 'custom' && params.from
            ? { from: params.from }
            : {}),
        ...(params.range === 'custom' && params.to ? { to: params.to } : {}),
        include_archived: params.include_archived ?? true,
        ...(params.habit_id ? { habit_id: params.habit_id } : {}),
    };
}

export async function fetchAnalyticsOverview(
    params: AnalyticsFilterParams,
    { signal, previewScenario = 'default' }: AnalyticsRequestOptions = {},
): Promise<AnalyticsOverviewResponse> {
    if (import.meta.env.DEV) {
        const { fetchMockAnalyticsOverview } =
            await import('@/mocks/analyticsMock');
        return fetchMockAnalyticsOverview(params, previewScenario);
    }

    const response = await api.get<AnalyticsOverviewResponse>(
        '/analytics/overview',
        { params: buildFilterQuery(params), signal },
    );
    return response.data;
}

export async function fetchAnalyticsComparison(
    params: AnalyticsFilterParams,
    { signal, previewScenario = 'default' }: AnalyticsRequestOptions = {},
): Promise<AnalyticsComparisonResponse> {
    if (import.meta.env.DEV) {
        const { fetchMockAnalyticsComparison } =
            await import('@/mocks/analyticsMock');
        return fetchMockAnalyticsComparison(params, previewScenario);
    }

    const response = await api.get<AnalyticsComparisonResponse>(
        '/analytics/comparison',
        { params: buildFilterQuery(params), signal },
    );
    return response.data;
}

export async function fetchAnalyticsHabits(
    params: AnalyticsFilterParams,
    { signal, previewScenario = 'default' }: AnalyticsRequestOptions = {},
): Promise<AnalyticsHabitsResponse> {
    if (import.meta.env.DEV) {
        const { fetchMockAnalyticsHabits } =
            await import('@/mocks/analyticsMock');
        return fetchMockAnalyticsHabits(params, previewScenario);
    }

    const response = await api.get<AnalyticsHabitsResponse>(
        '/analytics/habits',
        { params: buildFilterQuery(params), signal },
    );
    return response.data;
}

export async function fetchAnalyticsHabit(
    habitId: number,
    params: Omit<AnalyticsFilterParams, 'habit_id'>,
    { signal, previewScenario = 'default' }: AnalyticsRequestOptions = {},
): Promise<AnalyticsHabitResponse> {
    if (import.meta.env.DEV) {
        const { fetchMockAnalyticsSingleHabit } =
            await import('@/mocks/analyticsMock');
        return fetchMockAnalyticsSingleHabit(habitId, params, previewScenario);
    }

    const query = {
        range: params.range ?? 'all_time',
        ...(params.range === 'custom' && params.from
            ? { from: params.from }
            : {}),
        ...(params.range === 'custom' && params.to ? { to: params.to } : {}),
        include_archived: params.include_archived ?? true,
    };

    const response = await api.get<AnalyticsHabitResponse>(
        `/analytics/habits/${habitId}`,
        { params: query, signal },
    );
    return response.data;
}

export async function fetchAnalyticsTrends(
    params: AnalyticsTrendsParams,
    { signal, previewScenario = 'default' }: AnalyticsRequestOptions = {},
): Promise<AnalyticsTrendsResponse> {
    if (import.meta.env.DEV) {
        const { fetchMockAnalyticsTrends } =
            await import('@/mocks/analyticsMock');
        return fetchMockAnalyticsTrends(params, previewScenario);
    }

    const response = await api.get<AnalyticsTrendsResponse>(
        '/analytics/trends',
        {
            params: {
                ...buildFilterQuery(params),
                bucket: params.bucket ?? 'day',
            },
            signal,
        },
    );
    return response.data;
}

export async function fetchAnalyticsHeatmap(
    params: AnalyticsHeatmapParams,
    { signal, previewScenario = 'default' }: AnalyticsRequestOptions = {},
): Promise<AnalyticsHeatmapResponse> {
    if (import.meta.env.DEV) {
        const { fetchMockAnalyticsHeatmap } =
            await import('@/mocks/analyticsMock');
        return fetchMockAnalyticsHeatmap(params, previewScenario);
    }

    const response = await api.get<AnalyticsHeatmapResponse>(
        '/analytics/heatmap',
        {
            params: {
                ...buildFilterQuery(params),
                mode: params.mode ?? 'activity',
            },
            signal,
        },
    );
    return response.data;
}

export async function fetchAnalyticsBehavior(
    params: AnalyticsFilterParams,
    { signal, previewScenario = 'default' }: AnalyticsRequestOptions = {},
): Promise<AnalyticsBehaviorResponse> {
    if (import.meta.env.DEV) {
        const { fetchMockAnalyticsBehavior } =
            await import('@/mocks/analyticsMock');
        return fetchMockAnalyticsBehavior(params, previewScenario);
    }

    const response = await api.get<AnalyticsBehaviorResponse>(
        '/analytics/behavior',
        { params: buildFilterQuery(params), signal },
    );
    return response.data;
}
