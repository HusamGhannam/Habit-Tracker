import { keepPreviousData, useQuery } from '@tanstack/react-query';
import {
    fetchAnalyticsBehavior,
    fetchAnalyticsComparison,
    fetchAnalyticsHabit,
    fetchAnalyticsHabits,
    fetchAnalyticsHeatmap,
    fetchAnalyticsOverview,
    fetchAnalyticsTrends,
} from '@/features/analytics/api/analyticsApi';
import type {
    AnalyticsDevScenario,
    AnalyticsFilterParams,
    AnalyticsHeatmapMode,
    AnalyticsTrendBucket,
} from '@/features/analytics/types/analytics.types';
import { fetchHabitsList } from '@/features/habits/api/habitsApi';

const ANALYTICS_STALE_TIME_MS = 60_000;

function serializeFilterKey(params: AnalyticsFilterParams) {
    return {
        range: params.range ?? 'last_30_days',
        from: params.from ?? null,
        to: params.to ?? null,
        include_archived: params.include_archived ?? true,
        habit_id: params.habit_id ?? null,
    };
}

function buildAnalyticsKey(
    endpoint: string,
    payload: Record<string, unknown>,
    previewScenario: AnalyticsDevScenario,
) {
    return import.meta.env.DEV
        ? ['dev-preview', 'analytics', endpoint, payload, previewScenario]
        : ['private', 'current', 'analytics', endpoint, payload];
}

export interface UseAnalyticsQueryOptions {
    enabled?: boolean;
    previewScenario?: AnalyticsDevScenario;
}

export function useAnalyticsHabitDirectory({
    enabled = true,
}: { enabled?: boolean } = {}) {
    return useQuery({
        queryKey: import.meta.env.DEV
            ? ['dev-preview', 'habits', { status: 'all', scope: 'analytics' }]
            : [
                  'private',
                  'current',
                  'habits',
                  { status: 'all', scope: 'analytics' },
              ],
        queryFn: ({ signal }) =>
            fetchHabitsList({
                params: { status: 'all', sort: 'display_order' },
                signal,
            }),
        enabled,
        staleTime: ANALYTICS_STALE_TIME_MS,
    });
}

export function useAnalyticsOverview(
    params: AnalyticsFilterParams,
    {
        enabled = true,
        previewScenario = 'default',
    }: UseAnalyticsQueryOptions = {},
) {
    const isSimulatedLoading =
        import.meta.env.DEV && previewScenario === 'loading';
    const filterKey = serializeFilterKey(params);

    const query = useQuery({
        queryKey: buildAnalyticsKey('overview', filterKey, previewScenario),
        queryFn: ({ signal }) =>
            fetchAnalyticsOverview(params, {
                signal,
                previewScenario: import.meta.env.DEV
                    ? previewScenario
                    : undefined,
            }),
        enabled: enabled && !isSimulatedLoading,
        staleTime: ANALYTICS_STALE_TIME_MS,
    });

    return {
        ...query,
        isLoading: isSimulatedLoading || query.isLoading,
    };
}

export function useAnalyticsComparison(
    params: AnalyticsFilterParams,
    {
        enabled = true,
        previewScenario = 'default',
    }: UseAnalyticsQueryOptions = {},
) {
    const isSimulatedLoading =
        import.meta.env.DEV && previewScenario === 'loading';
    const filterKey = serializeFilterKey(params);

    const query = useQuery({
        queryKey: buildAnalyticsKey('comparison', filterKey, previewScenario),
        queryFn: ({ signal }) =>
            fetchAnalyticsComparison(params, {
                signal,
                previewScenario: import.meta.env.DEV
                    ? previewScenario
                    : undefined,
            }),
        enabled: enabled && !isSimulatedLoading,
        staleTime: ANALYTICS_STALE_TIME_MS,
    });

    return {
        ...query,
        isLoading: isSimulatedLoading || query.isLoading,
    };
}

export function useAnalyticsHabitsComparison(
    params: AnalyticsFilterParams,
    {
        enabled = true,
        previewScenario = 'default',
    }: UseAnalyticsQueryOptions = {},
) {
    const isSimulatedLoading =
        import.meta.env.DEV && previewScenario === 'loading';
    const filterKey = serializeFilterKey(params);

    const query = useQuery({
        queryKey: buildAnalyticsKey('habits', filterKey, previewScenario),
        queryFn: ({ signal }) =>
            fetchAnalyticsHabits(params, {
                signal,
                previewScenario: import.meta.env.DEV
                    ? previewScenario
                    : undefined,
            }),
        enabled: enabled && !isSimulatedLoading,
        staleTime: ANALYTICS_STALE_TIME_MS,
    });

    return {
        ...query,
        isLoading: isSimulatedLoading || query.isLoading,
    };
}

export function useAnalyticsSingleHabit(
    habitId: number,
    params: Omit<AnalyticsFilterParams, 'habit_id'>,
    {
        enabled = true,
        previewScenario = 'default',
    }: UseAnalyticsQueryOptions = {},
) {
    const isSimulatedLoading =
        import.meta.env.DEV && previewScenario === 'loading';
    const filterKey = {
        habitId,
        ...serializeFilterKey(params),
    };

    const query = useQuery({
        queryKey: buildAnalyticsKey('single-habit', filterKey, previewScenario),
        queryFn: ({ signal }) =>
            fetchAnalyticsHabit(habitId, params, {
                signal,
                previewScenario: import.meta.env.DEV
                    ? previewScenario
                    : undefined,
            }),
        enabled: enabled && habitId > 0 && !isSimulatedLoading,
        staleTime: ANALYTICS_STALE_TIME_MS,
    });

    return {
        ...query,
        isLoading: isSimulatedLoading || query.isLoading,
    };
}

export function useAnalyticsTrends(
    params: AnalyticsFilterParams,
    bucket: AnalyticsTrendBucket,
    {
        enabled = true,
        previewScenario = 'default',
    }: UseAnalyticsQueryOptions = {},
) {
    const isSimulatedLoading =
        import.meta.env.DEV && previewScenario === 'loading';
    const filterKey = {
        ...serializeFilterKey(params),
        bucket,
    };

    const query = useQuery({
        queryKey: buildAnalyticsKey('trends', filterKey, previewScenario),
        queryFn: ({ signal }) =>
            fetchAnalyticsTrends(
                { ...params, bucket },
                {
                    signal,
                    previewScenario: import.meta.env.DEV
                        ? previewScenario
                        : undefined,
                },
            ),
        enabled: enabled && !isSimulatedLoading,
        staleTime: ANALYTICS_STALE_TIME_MS,
        placeholderData: keepPreviousData,
    });

    return {
        ...query,
        isLoading: isSimulatedLoading || query.isLoading,
    };
}

export function useAnalyticsHeatmap(
    params: AnalyticsFilterParams,
    mode: AnalyticsHeatmapMode,
    {
        enabled = true,
        previewScenario = 'default',
    }: UseAnalyticsQueryOptions = {},
) {
    const isSimulatedLoading =
        import.meta.env.DEV && previewScenario === 'loading';
    const effectiveMode: AnalyticsHeatmapMode =
        mode === 'performance' && !params.habit_id ? 'activity' : mode;
    const filterKey = {
        ...serializeFilterKey(params),
        mode: effectiveMode,
    };

    const query = useQuery({
        queryKey: buildAnalyticsKey('heatmap', filterKey, previewScenario),
        queryFn: ({ signal }) =>
            fetchAnalyticsHeatmap(
                { ...params, mode: effectiveMode },
                {
                    signal,
                    previewScenario: import.meta.env.DEV
                        ? previewScenario
                        : undefined,
                },
            ),
        enabled: enabled && !isSimulatedLoading,
        staleTime: ANALYTICS_STALE_TIME_MS,
    });

    return {
        ...query,
        isLoading: isSimulatedLoading || query.isLoading,
    };
}

export function useAnalyticsBehavior(
    params: AnalyticsFilterParams,
    {
        enabled = true,
        previewScenario = 'default',
    }: UseAnalyticsQueryOptions = {},
) {
    const isSimulatedLoading =
        import.meta.env.DEV && previewScenario === 'loading';
    const filterKey = serializeFilterKey(params);

    const query = useQuery({
        queryKey: buildAnalyticsKey('behavior', filterKey, previewScenario),
        queryFn: ({ signal }) =>
            fetchAnalyticsBehavior(params, {
                signal,
                previewScenario: import.meta.env.DEV
                    ? previewScenario
                    : undefined,
            }),
        enabled: enabled && !isSimulatedLoading,
        staleTime: ANALYTICS_STALE_TIME_MS,
        placeholderData: keepPreviousData,
    });

    return {
        ...query,
        isLoading: isSimulatedLoading || query.isLoading,
    };
}
