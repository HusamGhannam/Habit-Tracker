import type { components, paths } from '@/lib/api/generated/schema';

export type Habit = components['schemas']['Habit'];
export type HabitDetails = components['schemas']['HabitDetails'];
export type HabitSummary = components['schemas']['HabitSummary'];
export type Target = components['schemas']['Target'];
export type TargetInput = components['schemas']['TargetInput'];
export type Progress = components['schemas']['Progress'];
export type Period = components['schemas']['Period'];
export type Streaks = components['schemas']['Streaks'];
export type StreakCurrent = components['schemas']['StreakCurrent'];
export type StreakRecord = components['schemas']['StreakRecord'];
export type HabitMetrics = components['schemas']['HabitMetrics'];
export type EntryHistoryItem = components['schemas']['EntryHistoryItem'];
export type CreateHabitPayload = components['schemas']['CreateHabit'];
export type UpdateHabitPayload = components['schemas']['UpdateHabit'];
export type Meta = components['schemas']['Meta'];

export type TrackingFrequency = TargetInput['period'];

export type HabitStatusEvent =
    paths['/habits/{habit}/status-history']['get']['responses']['200']['content']['application/json']['data'][number];

export type HabitTargetsData =
    paths['/habits/{habit}/targets']['get']['responses']['200']['content']['application/json']['data'];

export type PendingTargetPayload =
    paths['/habits/{habit}/pending-target']['put']['requestBody']['content']['application/json'];

export type PendingTargetScheduleData =
    paths['/habits/{habit}/pending-target']['put']['responses']['200']['content']['application/json']['data'];

export type ReorderHabitsPayload =
    paths['/habits/order']['put']['requestBody']['content']['application/json'];

export type ReorderHabitsData =
    paths['/habits/order']['put']['responses']['200']['content']['application/json']['data'];

export type HabitProgressEndpointData =
    paths['/habits/{habit}/progress']['get']['responses']['200']['content']['application/json']['data'];

export type HabitListQueryParams =
    paths['/habits']['get']['parameters']['query'];

export interface HabitResponse {
    data: Habit;
    meta?: Meta;
}

export interface HabitListResponse {
    data: Habit[];
    meta?: Meta;
}

export interface HabitDetailsResponse {
    data: HabitDetails;
    meta?: Meta;
}

export interface HabitTargetsResponse {
    data: HabitTargetsData;
    meta?: Meta;
}

export interface PendingTargetScheduleResponse {
    data: PendingTargetScheduleData;
    meta?: Meta;
}

export interface HabitStatusHistoryResponse {
    data: HabitStatusEvent[];
    meta?: Meta;
}

export interface HabitPeriodsResponse {
    data: Period[];
    meta?: Meta;
}

export interface HabitStreaksResponse {
    data: Streaks;
    meta?: Meta;
}

export interface HabitProgressResponse {
    data: HabitProgressEndpointData;
    meta?: Meta;
}

export interface HabitAnalyticsResponse {
    data: HabitMetrics;
    meta?: Meta;
}

export interface HabitEntriesResponse {
    data: EntryHistoryItem[];
    meta?: Meta;
}

export interface ReorderHabitsResponse {
    data: ReorderHabitsData;
    meta?: Meta;
}

export type HabitFormDevScenario =
    | 'default'
    | 'unlocked'
    | 'pending_target'
    | 'archived'
    | 'loading'
    | 'not_found'
    | 'error_network';

export type HabitDetailsDevScenario =
    | 'default'
    | 'weekly_completed'
    | 'monthly_exceeded'
    | 'multi_frequency_history'
    | 'pending_target'
    | 'partial_period'
    | 'insufficient_data'
    | 'archived'
    | 'loading'
    | 'not_found'
    | 'error_network';

export type HabitSubmitDevOutcome =
    | 'success'
    | 'validation_error'
    | 'version_conflict'
    | 'unit_locked'
    | 'network_error';

export type ArchivedHabitsDevScenario =
    'populated' | 'empty' | 'loading' | 'error_network';

export type ActionDevOutcome = 'success' | 'version_conflict' | 'network_error';
