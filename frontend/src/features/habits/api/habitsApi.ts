import type {
    ActionDevOutcome,
    ArchivedHabitsDevScenario,
    CreateHabitPayload,
    HabitDetailsDevScenario,
    HabitDetailsResponse,
    HabitFormDevScenario,
    HabitListQueryParams,
    HabitListResponse,
    HabitResponse,
    HabitStatusHistoryResponse,
    HabitSubmitDevOutcome,
    ReorderHabitsPayload,
    ReorderHabitsResponse,
    UpdateHabitPayload,
} from '@/features/habits/types/habit.types';
import { createApiClient } from '@/lib/api/client';
import type { components } from '@/lib/api/generated/schema';

const api = createApiClient();

export interface FetchHabitDetailsOptions {
    habitId: number;
    signal?: AbortSignal;
    previewScenario?: HabitFormDevScenario | HabitDetailsDevScenario;
}

export async function fetchHabitDetails({
    habitId,
    signal,
    previewScenario = 'default',
}: FetchHabitDetailsOptions): Promise<HabitDetailsResponse> {
    if (import.meta.env.DEV) {
        const { fetchMockHabitDetails } = await import('@/mocks/habitsMock');
        return fetchMockHabitDetails(habitId, previewScenario);
    }

    const response = await api.get<HabitDetailsResponse>(`/habits/${habitId}`, {
        signal,
    });
    return response.data;
}

export interface FetchHabitsListOptions {
    params?: HabitListQueryParams;
    signal?: AbortSignal;
    archivedScenario?: ArchivedHabitsDevScenario;
}

export async function fetchHabitsList({
    params,
    signal,
    archivedScenario = 'populated',
}: FetchHabitsListOptions = {}): Promise<HabitListResponse> {
    if (import.meta.env.DEV) {
        const { fetchMockHabitsList } = await import('@/mocks/habitsMock');
        return fetchMockHabitsList(params, archivedScenario);
    }

    const response = await api.get<HabitListResponse>('/habits', {
        params,
        signal,
    });
    return response.data;
}

export async function fetchHabitStatusHistory({
    habitId,
    signal,
    previewScenario = 'default',
}: FetchHabitDetailsOptions): Promise<HabitStatusHistoryResponse> {
    if (import.meta.env.DEV) {
        const { fetchMockHabitStatusHistory } =
            await import('@/mocks/habitsMock');
        return fetchMockHabitStatusHistory(
            habitId,
            previewScenario as HabitDetailsDevScenario,
        );
    }

    const response = await api.get<HabitStatusHistoryResponse>(
        `/habits/${habitId}/status-history`,
        { signal },
    );
    return response.data;
}

export async function fetchUserOrderVersion(
    signal?: AbortSignal,
): Promise<number> {
    if (import.meta.env.DEV) {
        const { getMockUserVersion } = await import('@/mocks/habitsMock');
        return getMockUserVersion();
    }

    const response = await api.get<{ data: components['schemas']['User'] }>(
        '/me',
        { signal },
    );
    return response.data.data.version;
}

export interface CreateHabitOptions {
    payload: CreateHabitPayload;
    idempotencyKey: string;
    simulateOutcome?: HabitSubmitDevOutcome;
}

export async function createHabit({
    payload,
    idempotencyKey,
    simulateOutcome,
}: CreateHabitOptions): Promise<HabitResponse> {
    if (import.meta.env.DEV) {
        const { createMockHabit } = await import('@/mocks/habitsMock');
        return createMockHabit(payload, idempotencyKey, simulateOutcome);
    }

    const response = await api.post<HabitResponse>('/habits', payload, {
        headers: {
            'Idempotency-Key': idempotencyKey,
        },
    });
    return response.data;
}

export interface UpdateHabitOptions {
    habitId: number;
    payload: UpdateHabitPayload;
    simulateOutcome?: HabitSubmitDevOutcome;
}

export async function updateHabit({
    habitId,
    payload,
    simulateOutcome,
}: UpdateHabitOptions): Promise<HabitResponse> {
    if (import.meta.env.DEV) {
        const { updateMockHabit } = await import('@/mocks/habitsMock');
        return updateMockHabit(habitId, payload, simulateOutcome);
    }

    const response = await api.patch<HabitResponse>(
        `/habits/${habitId}`,
        payload,
    );
    return response.data;
}

export interface HabitLifecycleActionOptions {
    habitId: number;
    version: number;
    simulateOutcome?: ActionDevOutcome;
}

export async function archiveHabit({
    habitId,
    version,
    simulateOutcome,
}: HabitLifecycleActionOptions): Promise<HabitResponse> {
    if (import.meta.env.DEV) {
        const { archiveMockHabit } = await import('@/mocks/habitsMock');
        return archiveMockHabit(habitId, version, simulateOutcome);
    }

    const response = await api.post<HabitResponse>(
        `/habits/${habitId}/archive`,
        { version },
    );
    return response.data;
}

export async function restoreHabit({
    habitId,
    version,
    simulateOutcome,
}: HabitLifecycleActionOptions): Promise<HabitResponse> {
    if (import.meta.env.DEV) {
        const { restoreMockHabit } = await import('@/mocks/habitsMock');
        return restoreMockHabit(habitId, version, simulateOutcome);
    }

    const response = await api.post<HabitResponse>(
        `/habits/${habitId}/restore`,
        { version },
    );
    return response.data;
}

export interface ReorderHabitsOptions {
    payload: ReorderHabitsPayload;
    simulateOutcome?: ActionDevOutcome;
}

export async function reorderHabits({
    payload,
    simulateOutcome,
}: ReorderHabitsOptions): Promise<ReorderHabitsResponse> {
    if (import.meta.env.DEV) {
        const { reorderMockHabits } = await import('@/mocks/habitsMock');
        return reorderMockHabits(payload, simulateOutcome);
    }

    const response = await api.put<ReorderHabitsResponse>(
        '/habits/order',
        payload,
    );
    return response.data;
}
