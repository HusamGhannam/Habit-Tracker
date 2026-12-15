import type { components } from '@/lib/api/generated/schema';

export type DashboardData = components['schemas']['Dashboard'];
export type DashboardSummary = DashboardData['summary'];
export type HabitSummary = components['schemas']['HabitSummary'];
export type HabitProgressData = components['schemas']['Progress'];
export type HabitStreakData = components['schemas']['StreakCurrent'];
export type HabitPeriodData = HabitSummary['period'];
export type HabitTargetData = components['schemas']['Target'];
export type ResponseMeta = components['schemas']['Meta'];

export type TrackingFrequencyFilter = 'all' | 'daily' | 'weekly' | 'monthly';
export type CompletionFilter = 'all' | 'completed' | 'incomplete';

export interface DashboardQueryParams {
    period?: 'daily' | 'weekly' | 'monthly';
    completion?: 'completed' | 'incomplete';
}

export interface DashboardResponse {
    data: DashboardData;
    meta?: ResponseMeta;
}

export type DashboardPreviewScenario =
    | 'populated'
    | 'loading'
    | 'empty_new_user'
    | 'empty_archived'
    | 'error_network'
    | 'error_server'
    | 'error_unauthenticated';
