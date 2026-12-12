import { useQuery } from '@tanstack/react-query';
import { fetchDashboard } from '@/features/dashboard/api/dashboardApi';
import type {
    CompletionFilter,
    DashboardPreviewScenario,
    DashboardQueryParams,
    TrackingFrequencyFilter,
} from '@/features/dashboard/types/dashboard.types';
import { normalizeApiError, type NormalizedApiError } from '@/lib/api/errors';

export interface UseDashboardOptions {
    periodFilter: TrackingFrequencyFilter;
    completionFilter: CompletionFilter;
    previewScenario?: DashboardPreviewScenario;
    useQuickLogFixture?: boolean;
}

export function buildDashboardParams(
    periodFilter: TrackingFrequencyFilter,
    completionFilter: CompletionFilter,
): DashboardQueryParams {
    const params: DashboardQueryParams = {};
    if (periodFilter !== 'all') {
        params.period = periodFilter;
    }
    if (completionFilter !== 'all') {
        params.completion = completionFilter;
    }
    return params;
}

function toNormalizedError(error: unknown): NormalizedApiError | null {
    if (!error) return null;
    if (
        typeof error === 'object' &&
        'code' in error &&
        'status' in error &&
        'message' in error &&
        'isUncertain' in error
    ) {
        const candidate = error as NormalizedApiError;
        return {
            status: candidate.status,
            code: String(candidate.code),
            message: String(candidate.message),
            isUncertain: Boolean(candidate.isUncertain),
        };
    }
    return normalizeApiError(error);
}

export function useDashboard({
    periodFilter,
    completionFilter,
    previewScenario = 'populated',
    useQuickLogFixture = false,
}: UseDashboardOptions) {
    const params = buildDashboardParams(periodFilter, completionFilter);
    const isSimulatedLoading =
        import.meta.env.DEV && previewScenario === 'loading';

    const queryKey = import.meta.env.DEV
        ? [
              'dev-preview',
              'dashboard',
              params,
              previewScenario,
              useQuickLogFixture,
          ]
        : ['private', 'current', 'dashboard', params];

    const query = useQuery({
        queryKey,
        queryFn: ({ signal }) =>
            fetchDashboard({
                params,
                signal,
                previewScenario: import.meta.env.DEV
                    ? previewScenario
                    : undefined,
                useQuickLogFixture: import.meta.env.DEV
                    ? useQuickLogFixture
                    : false,
            }),
        enabled: !isSimulatedLoading,
        staleTime: 20_000,
        placeholderData: (previousData, previousQuery) => {
            if (!previousData || isSimulatedLoading) {
                return undefined;
            }
            if (import.meta.env.DEV) {
                const prevKey = previousQuery?.queryKey;
                if (
                    !prevKey ||
                    prevKey[3] !== previewScenario ||
                    prevKey[4] !== useQuickLogFixture
                ) {
                    return undefined;
                }
            }
            return previousData;
        },
    });

    const isUpdatingFilters = query.isPlaceholderData && query.isFetching;

    return {
        data: query.data?.data ?? null,
        meta: query.data?.meta ?? null,
        isLoading: isSimulatedLoading || query.isLoading,
        isUpdatingFilters,
        isFetching: query.isFetching,
        isError: !isSimulatedLoading && query.isError,
        error: isSimulatedLoading ? null : toNormalizedError(query.error),
        refetch: query.refetch,
    };
}
