import type {
    DashboardPreviewScenario,
    DashboardQueryParams,
    DashboardResponse,
} from '@/features/dashboard/types/dashboard.types';
import { createApiClient } from '@/lib/api/client';

const apiClient = createApiClient();

export interface FetchDashboardOptions {
    params: DashboardQueryParams;
    signal?: AbortSignal;
    previewScenario?: DashboardPreviewScenario;
    useQuickLogFixture?: boolean;
}

export async function getDashboardViewer(): Promise<{
    name: string;
    timezone: string;
}> {
    if (import.meta.env.DEV) {
        const { getMockDashboardUser } = await import('@/mocks/dashboardMock');
        return getMockDashboardUser();
    }

    try {
        const response = await apiClient.get<{
            data: { name: string; timezone: string };
        }>('/me');
        const profile = response.data.data;
        const firstName = profile.name.trim().split(/\s+/)[0] || profile.name;
        return {
            name: firstName,
            timezone: profile.timezone,
        };
    } catch {
        return {
            name: 'there',
            timezone: 'UTC',
        };
    }
}

export async function fetchDashboard({
    params,
    signal,
    previewScenario,
    useQuickLogFixture = false,
}: FetchDashboardOptions): Promise<DashboardResponse> {
    if (import.meta.env.DEV) {
        const { fetchMockDashboard } = await import('@/mocks/dashboardMock');
        return fetchMockDashboard(
            params,
            previewScenario ?? 'populated',
            useQuickLogFixture,
        );
    }

    const response = await apiClient.get<DashboardResponse>('/dashboard', {
        params,
        signal,
    });
    return response.data;
}
