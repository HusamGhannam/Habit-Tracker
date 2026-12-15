import type {
    EntryHistoryItem,
    Meta,
} from '@/features/habits/types/habit.types';

export type HistoryViewMode = 'activities' | 'periods';

export type HistorySortOrder = 'newest' | 'oldest';

export type HistoryDatePreset =
    'all' | 'today' | '7d' | '30d' | 'month' | 'custom';

export interface HistoryFiltersState {
    view: HistoryViewMode;
    habitId: number | null;
    preset: HistoryDatePreset;
    from: string;
    to: string;
    includeArchived: boolean;
    sort: HistorySortOrder;
}

export interface EntryHistoryQueryParams {
    habitId?: number | null;
    from?: string;
    to?: string;
    cursor?: string | null;
    limit?: number;
    includeArchived?: boolean;
    sort?: HistorySortOrder;
}

export interface EntryHistoryResponse {
    data: EntryHistoryItem[];
    meta?: Meta;
}

export interface TimelineDateGroup {
    dateKey: string;
    heading: string;
    subheading: string | null;
    entries: EntryHistoryItem[];
}

export type HistoryDevScenario =
    'default' | 'empty' | 'loading' | 'error_network' | 'next_page_error';
