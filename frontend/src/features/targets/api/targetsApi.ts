import type {
    ActionDevOutcome,
    HabitDetailsDevScenario,
    HabitTargetsResponse,
    PendingTargetPayload,
    PendingTargetScheduleResponse,
} from '@/features/habits/types/habit.types';
import { createApiClient } from '@/lib/api/client';

const api = createApiClient();

export interface FetchHabitTargetsOptions {
    habitId: number;
    signal?: AbortSignal;
    previewScenario?: HabitDetailsDevScenario;
}

export async function fetchHabitTargets({
    habitId,
    signal,
    previewScenario = 'default',
}: FetchHabitTargetsOptions): Promise<HabitTargetsResponse> {
    if (import.meta.env.DEV) {
        const { fetchMockHabitTargets } = await import('@/mocks/habitsMock');
        return fetchMockHabitTargets(habitId, previewScenario);
    }

    const response = await api.get<HabitTargetsResponse>(
        `/habits/${habitId}/targets`,
        { signal },
    );
    return response.data;
}

export interface SchedulePendingTargetOptions {
    habitId: number;
    payload: PendingTargetPayload;
    simulateOutcome?: ActionDevOutcome;
}

export async function schedulePendingTarget({
    habitId,
    payload,
    simulateOutcome,
}: SchedulePendingTargetOptions): Promise<PendingTargetScheduleResponse> {
    if (import.meta.env.DEV) {
        const { scheduleMockPendingTarget } =
            await import('@/mocks/habitsMock');
        return scheduleMockPendingTarget(habitId, payload, simulateOutcome);
    }

    const response = await api.put<PendingTargetScheduleResponse>(
        `/habits/${habitId}/pending-target`,
        payload,
    );
    return response.data;
}
