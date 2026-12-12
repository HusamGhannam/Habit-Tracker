import type { components } from '@/lib/api/generated/schema';

export type UserProfile = components['schemas']['User'];
export type TimezoneEntry = components['schemas']['Timezone'];

export interface AccountResponseMeta {
    calculated_at?: string;
    timezone?: string;
}

export interface TimezoneSchedule {
    current: TimezoneEntry;
    pending: TimezoneEntry | null;
    version: number;
}

export interface TimezoneScheduleResponse {
    data: TimezoneSchedule;
    meta?: AccountResponseMeta;
}

export interface TimezoneHistoryResponse {
    data: TimezoneEntry[];
    meta?: AccountResponseMeta;
}

export interface UpdateProfilePayload {
    name?: string;
    email?: string;
    version: number;
}

export interface ChangePasswordPayload {
    current_password: string;
    password: string;
    password_confirmation: string;
    version: number;
}

export interface ChangeTimezonePayload {
    timezone: string;
    version: number;
}
