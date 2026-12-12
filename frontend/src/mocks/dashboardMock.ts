import type {
    DashboardPreviewScenario,
    DashboardQueryParams,
    DashboardResponse,
    HabitSummary,
} from '@/features/dashboard/types/dashboard.types';
import { getMockAccountProfile } from '@/mocks/authMock';
import {
    consumePendingDashboardRefreshFailure,
    getMockDashboardHabitSummaries,
} from '@/mocks/habitsMock';

export function getMockDashboardUser() {
    const profile = getMockAccountProfile();
    const firstName = profile.name.trim().split(/\s+/)[0] || profile.name;
    return {
        name: firstName,
        timezone: profile.timezone,
    };
}

export class MockDashboardError extends Error {
    status: number | null;
    code: string;
    isUncertain: boolean;

    constructor(
        message: string,
        options: {
            status: number | null;
            code: string;
            isUncertain: boolean;
        },
    ) {
        super(message);
        this.name = 'MockDashboardError';
        this.status = options.status;
        this.code = options.code;
        this.isUncertain = options.isUncertain;
    }
}

function filterHabits(
    source: readonly HabitSummary[],
    params: DashboardQueryParams,
): HabitSummary[] {
    return source.filter((habit) => {
        if (params.period && habit.target?.period !== params.period) {
            return false;
        }
        if (params.completion === 'completed') {
            return (
                habit.progress?.status === 'completed' ||
                habit.progress?.status === 'exceeded'
            );
        }
        if (params.completion === 'incomplete') {
            return (
                habit.progress?.status === 'not_started' ||
                habit.progress?.status === 'in_progress'
            );
        }
        return true;
    });
}

function summarizeMockHabits(habits: readonly HabitSummary[]) {
    const activeCount = habits.length;
    if (activeCount === 0) {
        return {
            active_habits: 0,
            completed_habits: 0,
            overall_progress: null,
        };
    }

    let completedCount = 0;
    let totalCapped = 0;

    for (const habit of habits) {
        const status = habit.progress?.status;
        if (status === 'completed' || status === 'exceeded') {
            completedCount += 1;
        }
        const pct = habit.progress?.percentage ?? 0;
        totalCapped += Math.min(100, Math.max(0, pct));
    }

    return {
        active_habits: activeCount,
        completed_habits: completedCount,
        overall_progress: Math.round(totalCapped / activeCount),
    };
}

export async function fetchMockDashboard(
    params: DashboardQueryParams,
    scenario: DashboardPreviewScenario,
    useQuickLogFixture = false,
): Promise<DashboardResponse> {
    if (consumePendingDashboardRefreshFailure()) {
        throw new MockDashboardError(
            'Your activity was saved, but we couldn’t refresh latest dashboard progress yet.',
            { status: 503, code: 'SERVICE_UNAVAILABLE', isUncertain: true },
        );
    }

    if (scenario === 'error_network') {
        throw new MockDashboardError(
            'We couldn’t reach the server. Check your connection and try again.',
            { status: null, code: 'NETWORK_ERROR', isUncertain: true },
        );
    }

    if (scenario === 'error_server') {
        throw new MockDashboardError(
            'Your dashboard is temporarily unavailable. Please try again in a moment.',
            { status: 503, code: 'SERVICE_UNAVAILABLE', isUncertain: true },
        );
    }

    if (scenario === 'error_unauthenticated') {
        throw new MockDashboardError(
            'Your session has expired. Please sign in again to continue.',
            { status: 401, code: 'UNAUTHENTICATED', isUncertain: false },
        );
    }

    if (scenario === 'empty_new_user' || scenario === 'empty_archived') {
        return {
            data: {
                summary: {
                    active_habits: 0,
                    completed_habits: 0,
                    overall_progress: null,
                },
                habits: [],
            },
            meta: {
                calculated_at: '2026-12-08T18:30:00Z',
                timezone: getMockAccountProfile().timezone,
                weighting: 'equal_per_habit',
            },
        };
    }

    const baseHabits = getMockDashboardHabitSummaries();
    const source = useQuickLogFixture
        ? baseHabits.map((habit) => {
              if (habit.id !== 1) return habit;
              return {
                  ...habit,
                  version: habit.version + 1,
                  progress: {
                      amount: '10',
                      target: '10',
                      remaining: '0',
                      percentage: 100,
                      status: 'completed' as const,
                  },
                  streaks: {
                      streak: 8,
                      perfect_streak: 4,
                      unit: 'days' as const,
                      state: 'secured' as const,
                      perfect_state: 'secured' as const,
                      provisional: true,
                  },
              };
          })
        : baseHabits;

    return {
        data: {
            summary: summarizeMockHabits(source),
            habits: filterHabits(source, params),
        },
        meta: {
            calculated_at: '2026-12-08T18:30:00Z',
            timezone: getMockAccountProfile().timezone,
            weighting: 'equal_per_habit',
        },
    };
}
