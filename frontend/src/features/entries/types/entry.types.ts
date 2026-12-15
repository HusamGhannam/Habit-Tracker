import type { Target } from '@/features/habits/types/habit.types';
import type { components } from '@/lib/api/generated/schema';

export type Entry = components['schemas']['Entry'];
export type EntryCreatePayload = components['schemas']['EntryCreate'];
export type EntryUpdatePayload = components['schemas']['EntryUpdate'];
export type EntryMutationData = components['schemas']['EntryMutation'];
export type ResponseMeta = components['schemas']['Meta'];

export interface EntryMutationResponse {
    data: EntryMutationData;
    meta?: ResponseMeta;
}

export interface EntryDetailsResult {
    entry: Entry;
    etag: string | null;
    meta?: ResponseMeta;
}

export interface EntryDeleteData {
    deleted_entry_id: number;
    habit_summary: components['schemas']['HabitSummary'];
}

export interface EntryDeleteResponse {
    data: EntryDeleteData;
    meta?: ResponseMeta;
}

export interface ActivityHabitContext {
    id: number;
    name: string;
    icon: string;
    color: string;
    unit: string;
    allows_decimal?: boolean;
    unit_locked: boolean;
    status: 'active' | 'archived';
    current_target: Target | null;
}

export interface QuickLogHabitTargetContext {
    id: number;
    name: string;
    icon: string;
    color: string;
    unit: string;
    unit_locked: boolean;
    allows_decimal?: boolean;
    version: number;
    status?: 'active' | 'archived';
    target: Target | null;
    period?: {
        type: 'daily' | 'weekly' | 'monthly';
        starts_at: string;
        ends_at: string;
    } | null;
    progress: components['schemas']['Progress'] | null;
}

export type ActivityRegistrationDevOutcome =
    | 'success'
    | 'uncertain_network'
    | 'uncertain_server'
    | 'idempotency_replay'
    | 'idempotency_conflict'
    | 'processed_resource_deleted'
    | 'habit_archived'
    | 'validation_precision'
    | 'future_activity'
    | 'before_habit_start'
    | 'during_archival'
    | 'rate_limited'
    | 'post_save_refresh_error';

export type EntryEditDevOutcome =
    | 'success'
    | 'version_conflict'
    | 'habit_archived'
    | 'validation_precision'
    | 'future_activity'
    | 'before_habit_start'
    | 'during_archival'
    | 'rate_limited'
    | 'uncertain_network'
    | 'uncertain_server'
    | 'post_save_refresh_error';

export type EntryDeleteDevOutcome =
    | 'success'
    | 'precondition_failed'
    | 'missing_precondition'
    | 'already_deleted'
    | 'habit_archived'
    | 'forbidden'
    | 'rate_limited'
    | 'uncertain_network'
    | 'uncertain_server'
    | 'post_save_refresh_error';

export type RegistrationStatus =
    'ready' | 'pending' | 'confirmed' | 'rejected' | 'uncertain';
