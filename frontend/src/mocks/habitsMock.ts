import type {
    ActivityRegistrationDevOutcome,
    Entry,
    EntryCreatePayload,
    EntryDeleteDevOutcome,
    EntryDeleteResponse,
    EntryDetailsResult,
    EntryEditDevOutcome,
    EntryMutationResponse,
    EntryUpdatePayload,
} from '@/features/entries/types/entry.types';
import type {
    ActionDevOutcome,
    ArchivedHabitsDevScenario,
    CreateHabitPayload,
    EntryHistoryItem,
    Habit,
    HabitAnalyticsResponse,
    HabitDetails,
    HabitDetailsDevScenario,
    HabitDetailsResponse,
    HabitEntriesResponse,
    HabitFormDevScenario,
    HabitListQueryParams,
    HabitListResponse,
    HabitMetrics,
    HabitPeriodsResponse,
    HabitProgressResponse,
    HabitResponse,
    HabitStatusEvent,
    HabitStatusHistoryResponse,
    HabitStreaksResponse,
    HabitSubmitDevOutcome,
    HabitSummary,
    HabitTargetsResponse,
    PendingTargetPayload,
    PendingTargetScheduleResponse,
    Period,
    ReorderHabitsPayload,
    ReorderHabitsResponse,
    Target,
    TrackingFrequency,
    UpdateHabitPayload,
} from '@/features/habits/types/habit.types';
import type {
    EntryHistoryQueryParams,
    EntryHistoryResponse,
    HistoryDevScenario,
} from '@/features/history/types/history.types';
import type { NormalizedApiError } from '@/lib/api/errors';
import { getTrackingDateKey } from '@/lib/format/dates';
import {
    addDecimalStrings,
    compareDecimalStrings,
    findPredefinedUnit,
    formatScaledDecimal,
    parseNonNegativeDecimalToScaled,
    subtractDecimalStringsNonNegative,
    validateTargetAmountString,
} from '@/lib/measurement/units';
import {
    getMockUserVersion as getSharedMockUserVersion,
    incrementMockUserVersion,
    setMockUserVersion,
} from '@/mocks/authMock';

const MOCK_TIMEZONE = 'America/New_York';
const MOCK_NOW_ISO = '2026-12-09T14:30:00Z';

interface MockHabitRecord {
    habit: Habit;
    summary: HabitSummary;
    streaks: HabitDetails['streaks'];
    lifetime_amount: string;
    metrics: HabitMetrics;
    targetHistory: Target[];
    statusHistory: HabitStatusEvent[];
    periods: Period[];
    entries: EntryHistoryItem[];
    ineligibilityReasons: string[];
    showOnDashboard: boolean;
}

export class MockHabitApiError extends Error implements NormalizedApiError {
    status: number | null;
    code: string;
    fields?: Record<string, string[]>;
    isUncertain: boolean;

    constructor(
        message: string,
        options: {
            status: number | null;
            code: string;
            fields?: Record<string, string[]>;
            isUncertain: boolean;
        },
    ) {
        super(message);
        this.name = 'MockHabitApiError';
        this.status = options.status;
        this.code = options.code;
        this.fields = options.fields;
        this.isUncertain = options.isUncertain;
    }
}

function buildInitialRecords(): MockHabitRecord[] {
    return [
        {
            showOnDashboard: true,
            lifetime_amount: '312',
            ineligibilityReasons: [],
            habit: {
                id: 1,
                name: 'Read books',
                description: 'Focused evening reading before sleep.',
                motivation:
                    'Build calm concentration and finish meaningful non-fiction.',
                unit: 'pages',
                allows_decimal: false,
                icon: 'book-open',
                color: '#2563EB',
                unit_locked: true,
                status: 'active',
                display_order: 0,
                version: 4,
                current_target: {
                    id: 101,
                    amount: '10',
                    period: 'daily',
                    effective_from: '2026-11-01T05:00:00Z',
                    effective_until: null,
                },
                pending_target: null,
            },
            summary: {
                id: 1,
                name: 'Read books',
                icon: 'book-open',
                color: '#2563EB',
                unit: 'pages',
                unit_locked: true,
                version: 4,
                target: {
                    id: 101,
                    amount: '10',
                    period: 'daily',
                    effective_from: '2026-11-01T05:00:00Z',
                    effective_until: null,
                },
                period: {
                    type: 'daily',
                    starts_at: '2026-12-09T05:00:00Z',
                    ends_at: '2026-12-10T05:00:00Z',
                    eligible: true,
                    state: 'ongoing',
                },
                progress: {
                    amount: '7',
                    target: '10',
                    remaining: '3',
                    percentage: 70,
                    status: 'in_progress',
                },
                streaks: {
                    streak: 8,
                    perfect_streak: 3,
                    unit: 'days',
                    state: 'secured',
                    perfect_state: 'pending',
                    provisional: true,
                },
            },
            streaks: {
                current: {
                    streak: 8,
                    perfect_streak: 3,
                    unit: 'days',
                    state: 'secured',
                    perfect_state: 'pending',
                    provisional: true,
                },
                longest: {
                    daily: {
                        streak: 14,
                        perfect_streak: 6,
                        streak_provisional: false,
                        perfect_streak_provisional: false,
                    },
                    weekly: null,
                    monthly: null,
                },
            },
            metrics: {
                habit_id: 1,
                unit: 'pages',
                total_amount: '312',
                total_entries: 44,
                eligible_periods: 37,
                participated_periods: 33,
                completed_periods: 28,
                participation_rate: 89.19,
                completion_rate: 75.68,
                average_normalized_progress: 84.5,
            },
            targetHistory: [
                {
                    id: 11,
                    amount: '5',
                    period: 'daily',
                    effective_from: '2026-10-01T04:00:00Z',
                    effective_until: '2026-11-01T05:00:00Z',
                },
            ],
            statusHistory: [
                {
                    status: 'active',
                    effective_at: '2026-10-01T12:30:00Z',
                },
            ],
            periods: [
                {
                    period: 'daily',
                    starts_at: '2026-12-09T05:00:00Z',
                    ends_at: '2026-12-10T05:00:00Z',
                    eligible: true,
                    state: 'ongoing',
                    ineligibility_reasons: [],
                    amount: '7',
                    target: '10',
                    percentage: 70,
                },
                {
                    period: 'daily',
                    starts_at: '2026-12-08T05:00:00Z',
                    ends_at: '2026-12-09T05:00:00Z',
                    eligible: true,
                    state: 'finished',
                    ineligibility_reasons: [],
                    amount: '12',
                    target: '10',
                    percentage: 120,
                },
                {
                    period: 'daily',
                    starts_at: '2026-12-07T05:00:00Z',
                    ends_at: '2026-12-08T05:00:00Z',
                    eligible: true,
                    state: 'finished',
                    ineligibility_reasons: [],
                    amount: '10',
                    target: '10',
                    percentage: 100,
                },
                {
                    period: 'daily',
                    starts_at: '2026-12-06T05:00:00Z',
                    ends_at: '2026-12-07T05:00:00Z',
                    eligible: true,
                    state: 'finished',
                    ineligibility_reasons: [],
                    amount: '0',
                    target: '10',
                    percentage: 0,
                },
                {
                    period: 'daily',
                    starts_at: '2026-10-31T04:00:00Z',
                    ends_at: '2026-11-01T04:00:00Z',
                    eligible: true,
                    state: 'finished',
                    ineligibility_reasons: [],
                    amount: '5',
                    target: '5',
                    percentage: 100,
                },
                {
                    period: 'daily',
                    starts_at: '2026-10-01T04:00:00Z',
                    ends_at: '2026-10-02T04:00:00Z',
                    eligible: false,
                    state: 'finished',
                    ineligibility_reasons: ['initial_partial_period'],
                    amount: '3',
                    target: '5',
                    percentage: 60,
                },
            ],
            entries: [
                {
                    id: 5001,
                    habit_id: 1,
                    habit_name: 'Read books',
                    unit: 'pages',
                    amount: '7',
                    performed_at: '2026-12-09T13:15:00Z',
                    note: 'Morning chapter on feedback loops.',
                    version: 1,
                    created_at: '2026-12-09T13:16:00Z',
                    updated_at: '2026-12-09T13:16:00Z',
                },
                {
                    id: 5002,
                    habit_id: 1,
                    habit_name: 'Read books',
                    unit: 'pages',
                    amount: '12',
                    performed_at: '2026-12-09T02:20:00Z',
                    note: 'Finished part two before lights out.',
                    version: 1,
                    created_at: '2026-12-09T02:22:00Z',
                    updated_at: '2026-12-09T02:22:00Z',
                },
                {
                    id: 5003,
                    habit_id: 1,
                    habit_name: 'Read books',
                    unit: 'pages',
                    amount: '10',
                    performed_at: '2026-12-07T23:45:00Z',
                    note: null,
                    version: 1,
                    created_at: '2026-12-07T23:50:00Z',
                    updated_at: '2026-12-07T23:50:00Z',
                },
                {
                    id: 5004,
                    habit_id: 1,
                    habit_name: 'Read books',
                    unit: 'pages',
                    amount: '11',
                    performed_at: '2026-12-05T20:10:00Z',
                    note: 'Read aloud before evening wind-down.',
                    version: 1,
                    created_at: '2026-12-05T20:15:00Z',
                    updated_at: '2026-12-05T20:15:00Z',
                },
                {
                    id: 5005,
                    habit_id: 1,
                    habit_name: 'Read books',
                    unit: 'pages',
                    amount: '10',
                    performed_at: '2026-12-04T19:00:00Z',
                    note: null,
                    version: 1,
                    created_at: '2026-12-04T19:05:00Z',
                    updated_at: '2026-12-04T19:05:00Z',
                },
                {
                    id: 5006,
                    habit_id: 1,
                    habit_name: 'Read books',
                    unit: 'pages',
                    amount: '14',
                    performed_at: '2026-11-29T21:15:00Z',
                    note: 'Sunday afternoon deep dive.',
                    version: 2,
                    created_at: '2026-11-29T21:20:00Z',
                    updated_at: '2026-11-30T08:00:00Z',
                },
                {
                    id: 5007,
                    habit_id: 1,
                    habit_name: 'Read books',
                    unit: 'pages',
                    amount: '5',
                    performed_at: '2026-10-31T21:00:00Z',
                    note: 'Completed earlier 5-page target.',
                    version: 1,
                    created_at: '2026-10-31T21:02:00Z',
                    updated_at: '2026-10-31T21:02:00Z',
                },
                {
                    id: 5008,
                    habit_id: 1,
                    habit_name: 'Read books',
                    unit: 'pages',
                    amount: '3',
                    performed_at: '2026-10-01T20:00:00Z',
                    note: 'First reading session after setup.',
                    version: 1,
                    created_at: '2026-10-01T20:05:00Z',
                    updated_at: '2026-10-01T20:05:00Z',
                },
            ],
        },
        {
            showOnDashboard: true,
            lifetime_amount: '24',
            ineligibilityReasons: [],
            habit: {
                id: 2,
                name: 'Exercise',
                description:
                    'Strength training or brisk cardio for at least 30 minutes.',
                motivation:
                    'Stay energized through long workweeks and support posture.',
                unit: 'sessions',
                allows_decimal: false,
                icon: 'dumbbell',
                color: '#16A34A',
                unit_locked: true,
                status: 'active',
                display_order: 1,
                version: 2,
                current_target: {
                    id: 102,
                    amount: '4',
                    period: 'weekly',
                    effective_from: '2026-11-02T05:00:00Z',
                    effective_until: '2026-12-14T05:00:00Z',
                },
                pending_target: {
                    id: 202,
                    amount: '5',
                    period: 'weekly',
                    effective_from: '2026-12-14T05:00:00Z',
                    effective_until: null,
                },
            },
            summary: {
                id: 2,
                name: 'Exercise',
                icon: 'dumbbell',
                color: '#16A34A',
                unit: 'sessions',
                unit_locked: true,
                version: 2,
                target: {
                    id: 102,
                    amount: '4',
                    period: 'weekly',
                    effective_from: '2026-11-02T05:00:00Z',
                    effective_until: '2026-12-14T05:00:00Z',
                },
                period: {
                    type: 'weekly',
                    starts_at: '2026-12-07T05:00:00Z',
                    ends_at: '2026-12-14T05:00:00Z',
                    eligible: true,
                    state: 'ongoing',
                },
                progress: {
                    amount: '2',
                    target: '4',
                    remaining: '2',
                    percentage: 50,
                    status: 'in_progress',
                },
                streaks: {
                    streak: 4,
                    perfect_streak: 2,
                    unit: 'weeks',
                    state: 'secured',
                    perfect_state: 'pending',
                    provisional: false,
                },
            },
            streaks: {
                current: {
                    streak: 4,
                    perfect_streak: 2,
                    unit: 'weeks',
                    state: 'secured',
                    perfect_state: 'pending',
                    provisional: false,
                },
                longest: {
                    daily: null,
                    weekly: {
                        streak: 9,
                        perfect_streak: 5,
                        streak_provisional: false,
                        perfect_streak_provisional: false,
                    },
                    monthly: null,
                },
            },
            metrics: {
                habit_id: 2,
                unit: 'sessions',
                total_amount: '24',
                total_entries: 24,
                eligible_periods: 6,
                participated_periods: 6,
                completed_periods: 5,
                participation_rate: 100,
                completion_rate: 83.33,
                average_normalized_progress: 91.67,
            },
            targetHistory: [],
            statusHistory: [
                {
                    status: 'active',
                    effective_at: '2026-11-02T05:00:00Z',
                },
            ],
            periods: [
                {
                    period: 'weekly',
                    starts_at: '2026-12-07T05:00:00Z',
                    ends_at: '2026-12-14T05:00:00Z',
                    eligible: true,
                    state: 'ongoing',
                    ineligibility_reasons: [],
                    amount: '2',
                    target: '4',
                    percentage: 50,
                },
                {
                    period: 'weekly',
                    starts_at: '2026-11-30T05:00:00Z',
                    ends_at: '2026-12-07T05:00:00Z',
                    eligible: true,
                    state: 'finished',
                    ineligibility_reasons: [],
                    amount: '4',
                    target: '4',
                    percentage: 100,
                },
            ],
            entries: [
                {
                    id: 5011,
                    habit_id: 2,
                    habit_name: 'Exercise',
                    unit: 'sessions',
                    amount: '1',
                    performed_at: '2026-12-09T11:45:00Z',
                    note: 'Kettlebell & mobility circuit.',
                    version: 1,
                    created_at: '2026-12-09T12:15:00Z',
                    updated_at: '2026-12-09T12:15:00Z',
                },
                {
                    id: 5012,
                    habit_id: 2,
                    habit_name: 'Exercise',
                    unit: 'sessions',
                    amount: '1',
                    performed_at: '2026-12-07T13:00:00Z',
                    note: 'Zone 2 jog outdoors.',
                    version: 1,
                    created_at: '2026-12-07T13:45:00Z',
                    updated_at: '2026-12-07T13:45:00Z',
                },
                {
                    id: 5013,
                    habit_id: 2,
                    habit_name: 'Exercise',
                    unit: 'sessions',
                    amount: '1',
                    performed_at: '2026-12-05T14:30:00Z',
                    note: 'Saturday morning pull-ups and row.',
                    version: 1,
                    created_at: '2026-12-05T15:00:00Z',
                    updated_at: '2026-12-05T15:00:00Z',
                },
                {
                    id: 5014,
                    habit_id: 2,
                    habit_name: 'Exercise',
                    unit: 'sessions',
                    amount: '1',
                    performed_at: '2026-12-01T12:30:00Z',
                    note: null,
                    version: 1,
                    created_at: '2026-12-01T13:00:00Z',
                    updated_at: '2026-12-01T13:00:00Z',
                },
            ],
        },
        {
            showOnDashboard: true,
            lifetime_amount: '82.50',
            ineligibilityReasons: [],
            habit: {
                id: 3,
                name: 'Study backend',
                description:
                    'Deep practice on database modeling and API architecture.',
                motivation:
                    'Become confident designing resilient production systems.',
                unit: 'hours',
                allows_decimal: true,
                icon: 'brain',
                color: '#7C3AED',
                unit_locked: true,
                status: 'active',
                display_order: 2,
                version: 3,
                current_target: {
                    id: 103,
                    amount: '10.00',
                    period: 'weekly',
                    effective_from: '2026-11-02T05:00:00Z',
                    effective_until: null,
                },
                pending_target: null,
            },
            summary: {
                id: 3,
                name: 'Study backend',
                icon: 'brain',
                color: '#7C3AED',
                unit: 'hours',
                unit_locked: true,
                version: 3,
                target: {
                    id: 103,
                    amount: '10.00',
                    period: 'weekly',
                    effective_from: '2026-11-02T05:00:00Z',
                    effective_until: null,
                },
                period: {
                    type: 'weekly',
                    starts_at: '2026-12-07T05:00:00Z',
                    ends_at: '2026-12-14T05:00:00Z',
                    eligible: true,
                    state: 'ongoing',
                },
                progress: {
                    amount: '10.00',
                    target: '10.00',
                    remaining: '0',
                    percentage: 100,
                    status: 'completed',
                },
                streaks: {
                    streak: 6,
                    perfect_streak: 6,
                    unit: 'weeks',
                    state: 'secured',
                    perfect_state: 'secured',
                    provisional: true,
                },
            },
            streaks: {
                current: {
                    streak: 6,
                    perfect_streak: 6,
                    unit: 'weeks',
                    state: 'secured',
                    perfect_state: 'secured',
                    provisional: true,
                },
                longest: {
                    daily: {
                        streak: 21,
                        perfect_streak: 14,
                        streak_provisional: false,
                        perfect_streak_provisional: false,
                    },
                    weekly: {
                        streak: 6,
                        perfect_streak: 6,
                        streak_provisional: true,
                        perfect_streak_provisional: true,
                    },
                    monthly: null,
                },
            },
            metrics: {
                habit_id: 3,
                unit: 'hours',
                total_amount: '82.50',
                total_entries: 51,
                eligible_periods: 35,
                participated_periods: 34,
                completed_periods: 29,
                participation_rate: 97.14,
                completion_rate: 82.86,
                average_normalized_progress: 93.2,
            },
            targetHistory: [
                {
                    id: 31,
                    amount: '1.50',
                    period: 'daily',
                    effective_from: '2026-09-15T04:00:00Z',
                    effective_until: '2026-11-02T05:00:00Z',
                },
            ],
            statusHistory: [
                {
                    status: 'active',
                    effective_at: '2026-09-15T04:00:00Z',
                },
            ],
            periods: [
                {
                    period: 'weekly',
                    starts_at: '2026-12-07T05:00:00Z',
                    ends_at: '2026-12-14T05:00:00Z',
                    eligible: true,
                    state: 'ongoing',
                    ineligibility_reasons: [],
                    amount: '10.00',
                    target: '10.00',
                    percentage: 100,
                },
                {
                    period: 'weekly',
                    starts_at: '2026-11-30T05:00:00Z',
                    ends_at: '2026-12-07T05:00:00Z',
                    eligible: true,
                    state: 'finished',
                    ineligibility_reasons: [],
                    amount: '11.25',
                    target: '10.00',
                    percentage: 112.5,
                },
                {
                    period: 'weekly',
                    starts_at: '2026-11-02T05:00:00Z',
                    ends_at: '2026-11-09T05:00:00Z',
                    eligible: false,
                    state: 'finished',
                    ineligibility_reasons: ['target_transition_partial'],
                    amount: '8.50',
                    target: '10.00',
                    percentage: 85,
                },
                {
                    period: 'daily',
                    starts_at: '2026-10-31T04:00:00Z',
                    ends_at: '2026-11-01T04:00:00Z',
                    eligible: true,
                    state: 'finished',
                    ineligibility_reasons: [],
                    amount: '1.50',
                    target: '1.50',
                    percentage: 100,
                },
            ],
            entries: [
                {
                    id: 5021,
                    habit_id: 3,
                    habit_name: 'Study backend',
                    unit: 'hours',
                    amount: '2.50',
                    performed_at: '2026-12-09T10:00:00Z',
                    note: 'PostgreSQL locking & row contention exercises.',
                    version: 1,
                    created_at: '2026-12-09T12:40:00Z',
                    updated_at: '2026-12-09T12:40:00Z',
                },
                {
                    id: 5022,
                    habit_id: 3,
                    habit_name: 'Study backend',
                    unit: 'hours',
                    amount: '3.75',
                    performed_at: '2026-12-08T18:30:00Z',
                    note: 'OpenAPI idempotency specs.',
                    version: 1,
                    created_at: '2026-12-08T22:15:00Z',
                    updated_at: '2026-12-08T22:15:00Z',
                },
                {
                    id: 5023,
                    habit_id: 3,
                    habit_name: 'Study backend',
                    unit: 'hours',
                    amount: '3.75',
                    performed_at: '2026-12-07T16:00:00Z',
                    note: 'Cursor pagination query plans.',
                    version: 1,
                    created_at: '2026-12-07T19:50:00Z',
                    updated_at: '2026-12-07T19:50:00Z',
                },
                {
                    id: 5024,
                    habit_id: 3,
                    habit_name: 'Study backend',
                    unit: 'hours',
                    amount: '2.25',
                    performed_at: '2026-12-03T18:00:00Z',
                    note: null,
                    version: 1,
                    created_at: '2026-12-03T20:15:00Z',
                    updated_at: '2026-12-03T20:15:00Z',
                },
                {
                    id: 5025,
                    habit_id: 3,
                    habit_name: 'Study backend',
                    unit: 'hours',
                    amount: '1.50',
                    performed_at: '2026-10-31T16:00:00Z',
                    note: 'Before weekly frequency switch.',
                    version: 1,
                    created_at: '2026-10-31T17:30:00Z',
                    updated_at: '2026-10-31T17:30:00Z',
                },
            ],
        },
        {
            showOnDashboard: true,
            lifetime_amount: '410',
            ineligibilityReasons: [],
            habit: {
                id: 4,
                name: 'Meditation',
                description:
                    'Quiet breathing session before checking messages.',
                motivation: 'Respond calmly under pressure.',
                unit: 'minutes',
                allows_decimal: true,
                icon: 'sparkles',
                color: '#0D9488',
                unit_locked: true,
                status: 'active',
                display_order: 3,
                version: 5,
                current_target: {
                    id: 104,
                    amount: '15',
                    period: 'daily',
                    effective_from: '2026-10-15T04:00:00Z',
                    effective_until: null,
                },
                pending_target: null,
            },
            summary: {
                id: 4,
                name: 'Meditation',
                icon: 'sparkles',
                color: '#0D9488',
                unit: 'minutes',
                unit_locked: true,
                version: 5,
                target: {
                    id: 104,
                    amount: '15',
                    period: 'daily',
                    effective_from: '2026-10-15T04:00:00Z',
                    effective_until: null,
                },
                period: {
                    type: 'daily',
                    starts_at: '2026-12-09T05:00:00Z',
                    ends_at: '2026-12-10T05:00:00Z',
                    eligible: true,
                    state: 'ongoing',
                },
                progress: {
                    amount: '0',
                    target: '15',
                    remaining: '15',
                    percentage: 0,
                    status: 'not_started',
                },
                streaks: {
                    streak: 5,
                    perfect_streak: 2,
                    unit: 'days',
                    state: 'pending',
                    perfect_state: 'pending',
                    provisional: false,
                },
            },
            streaks: {
                current: {
                    streak: 5,
                    perfect_streak: 2,
                    unit: 'days',
                    state: 'pending',
                    perfect_state: 'pending',
                    provisional: false,
                },
                longest: {
                    daily: {
                        streak: 12,
                        perfect_streak: 7,
                        streak_provisional: false,
                        perfect_streak_provisional: false,
                    },
                    weekly: null,
                    monthly: null,
                },
            },
            metrics: {
                habit_id: 4,
                unit: 'minutes',
                total_amount: '410',
                total_entries: 31,
                eligible_periods: 48,
                participated_periods: 31,
                completed_periods: 24,
                participation_rate: 64.58,
                completion_rate: 50,
                average_normalized_progress: 60.4,
            },
            targetHistory: [],
            statusHistory: [
                {
                    status: 'active',
                    effective_at: '2026-10-15T04:00:00Z',
                },
            ],
            periods: [
                {
                    period: 'daily',
                    starts_at: '2026-12-09T05:00:00Z',
                    ends_at: '2026-12-10T05:00:00Z',
                    eligible: true,
                    state: 'ongoing',
                    ineligibility_reasons: [],
                    amount: '0',
                    target: '15',
                    percentage: 0,
                },
            ],
            entries: [
                {
                    id: 5031,
                    habit_id: 4,
                    habit_name: 'Meditation',
                    unit: 'minutes',
                    amount: '15',
                    performed_at: '2026-12-08T12:10:00Z',
                    note: 'Unbroken 15-minute focus.',
                    version: 1,
                    created_at: '2026-12-08T12:25:00Z',
                    updated_at: '2026-12-08T12:25:00Z',
                },
                {
                    id: 5032,
                    habit_id: 4,
                    habit_name: 'Meditation',
                    unit: 'minutes',
                    amount: '10',
                    performed_at: '2026-12-06T12:15:00Z',
                    note: 'Quiet breath reset.',
                    version: 1,
                    created_at: '2026-12-06T12:25:00Z',
                    updated_at: '2026-12-06T12:25:00Z',
                },
                {
                    id: 5033,
                    habit_id: 4,
                    habit_name: 'Meditation',
                    unit: 'minutes',
                    amount: '10',
                    performed_at: '2026-12-06T12:15:00Z',
                    note: 'Quiet breath reset.',
                    version: 1,
                    created_at: '2026-12-06T12:26:00Z',
                    updated_at: '2026-12-06T12:26:00Z',
                },
                {
                    id: 5034,
                    habit_id: 4,
                    habit_name: 'Meditation',
                    unit: 'minutes',
                    amount: '15',
                    performed_at: '2026-12-02T14:00:00Z',
                    note: 'Backdated afternoon session.',
                    version: 1,
                    created_at: '2026-12-05T19:00:00Z',
                    updated_at: '2026-12-05T19:00:00Z',
                },
            ],
        },
        {
            showOnDashboard: true,
            lifetime_amount: '9',
            ineligibilityReasons: [],
            habit: {
                id: 5,
                name: 'Finish books',
                description: null,
                motivation: 'Complete what I start.',
                unit: 'books',
                allows_decimal: false,
                icon: 'flame',
                color: '#EA580C',
                unit_locked: true,
                status: 'active',
                display_order: 4,
                version: 2,
                current_target: {
                    id: 105,
                    amount: '2',
                    period: 'monthly',
                    effective_from: '2026-09-01T04:00:00Z',
                    effective_until: null,
                },
                pending_target: null,
            },
            summary: {
                id: 5,
                name: 'Finish books',
                icon: 'flame',
                color: '#EA580C',
                unit: 'books',
                unit_locked: true,
                version: 2,
                target: {
                    id: 105,
                    amount: '2',
                    period: 'monthly',
                    effective_from: '2026-09-01T04:00:00Z',
                    effective_until: null,
                },
                period: {
                    type: 'monthly',
                    starts_at: '2026-12-01T05:00:00Z',
                    ends_at: '2027-01-01T05:00:00Z',
                    eligible: true,
                    state: 'ongoing',
                },
                progress: {
                    amount: '3',
                    target: '2',
                    remaining: '0',
                    percentage: 150,
                    status: 'exceeded',
                },
                streaks: {
                    streak: 3,
                    perfect_streak: 3,
                    unit: 'months',
                    state: 'secured',
                    perfect_state: 'secured',
                    provisional: true,
                },
            },
            streaks: {
                current: {
                    streak: 3,
                    perfect_streak: 3,
                    unit: 'months',
                    state: 'secured',
                    perfect_state: 'secured',
                    provisional: true,
                },
                longest: {
                    daily: null,
                    weekly: null,
                    monthly: {
                        streak: 3,
                        perfect_streak: 3,
                        streak_provisional: true,
                        perfect_streak_provisional: true,
                    },
                },
            },
            metrics: {
                habit_id: 5,
                unit: 'books',
                total_amount: '9',
                total_entries: 9,
                eligible_periods: 3,
                participated_periods: 3,
                completed_periods: 3,
                participation_rate: 100,
                completion_rate: 100,
                average_normalized_progress: 100,
            },
            targetHistory: [],
            statusHistory: [
                {
                    status: 'active',
                    effective_at: '2026-09-01T04:00:00Z',
                },
            ],
            periods: [
                {
                    period: 'monthly',
                    starts_at: '2026-12-01T05:00:00Z',
                    ends_at: '2027-01-01T05:00:00Z',
                    eligible: true,
                    state: 'ongoing',
                    ineligibility_reasons: [],
                    amount: '3',
                    target: '2',
                    percentage: 150,
                },
                {
                    period: 'monthly',
                    starts_at: '2026-11-01T04:00:00Z',
                    ends_at: '2026-12-01T05:00:00Z',
                    eligible: true,
                    state: 'finished',
                    ineligibility_reasons: [],
                    amount: '2',
                    target: '2',
                    percentage: 100,
                },
            ],
            entries: [
                {
                    id: 5041,
                    habit_id: 5,
                    habit_name: 'Finish books',
                    unit: 'books',
                    amount: '1',
                    performed_at: '2026-12-08T19:00:00Z',
                    note: 'Completed Design of Everyday Things.',
                    version: 1,
                    created_at: '2026-12-08T19:05:00Z',
                    updated_at: '2026-12-08T19:05:00Z',
                },
                {
                    id: 5042,
                    habit_id: 5,
                    habit_name: 'Finish books',
                    unit: 'books',
                    amount: '1',
                    performed_at: '2026-12-04T22:00:00Z',
                    note: 'Finished Clean Architecture.',
                    version: 1,
                    created_at: '2026-12-04T22:05:00Z',
                    updated_at: '2026-12-04T22:05:00Z',
                },
                {
                    id: 5043,
                    habit_id: 5,
                    habit_name: 'Finish books',
                    unit: 'books',
                    amount: '1',
                    performed_at: '2026-12-01T21:30:00Z',
                    note: null,
                    version: 1,
                    created_at: '2026-12-01T21:35:00Z',
                    updated_at: '2026-12-01T21:35:00Z',
                },
            ],
        },
        {
            showOnDashboard: true,
            lifetime_amount: '1.4',
            ineligibilityReasons: ['initial_partial_period'],
            habit: {
                id: 6,
                name: 'Hydration',
                description: 'Track clean water intake across the day.',
                motivation: 'Keep steady focus in the afternoon.',
                unit: 'liters',
                allows_decimal: true,
                icon: 'droplets',
                color: '#DB2777',
                unit_locked: true,
                status: 'active',
                display_order: 5,
                version: 1,
                current_target: {
                    id: 106,
                    amount: '2.0',
                    period: 'daily',
                    effective_from: '2026-12-09T13:00:00Z',
                    effective_until: null,
                },
                pending_target: null,
            },
            summary: {
                id: 6,
                name: 'Hydration',
                icon: 'droplets',
                color: '#DB2777',
                unit: 'liters',
                unit_locked: true,
                version: 1,
                target: {
                    id: 106,
                    amount: '2.0',
                    period: 'daily',
                    effective_from: '2026-12-09T13:00:00Z',
                    effective_until: null,
                },
                period: {
                    type: 'daily',
                    starts_at: '2026-12-09T05:00:00Z',
                    ends_at: '2026-12-10T05:00:00Z',
                    eligible: false,
                    state: 'ongoing',
                },
                progress: {
                    amount: '1.4',
                    target: '2.0',
                    remaining: '0.6',
                    percentage: 70,
                    status: 'in_progress',
                },
                streaks: {
                    streak: 0,
                    perfect_streak: 0,
                    unit: 'days',
                    state: null,
                    perfect_state: null,
                    provisional: false,
                },
            },
            streaks: {
                current: {
                    streak: 0,
                    perfect_streak: 0,
                    unit: 'days',
                    state: null,
                    perfect_state: null,
                    provisional: false,
                },
                longest: {
                    daily: null,
                    weekly: null,
                    monthly: null,
                },
            },
            metrics: {
                habit_id: 6,
                unit: 'liters',
                total_amount: '1.4',
                total_entries: 1,
                eligible_periods: 0,
                participated_periods: 0,
                completed_periods: 0,
                participation_rate: null,
                completion_rate: null,
                average_normalized_progress: null,
            },
            targetHistory: [],
            statusHistory: [
                {
                    status: 'active',
                    effective_at: '2026-12-09T13:00:00Z',
                },
            ],
            periods: [
                {
                    period: 'daily',
                    starts_at: '2026-12-09T05:00:00Z',
                    ends_at: '2026-12-10T05:00:00Z',
                    eligible: false,
                    state: 'ongoing',
                    ineligibility_reasons: ['initial_partial_period'],
                    amount: '1.4',
                    target: '2.0',
                    percentage: 70,
                },
            ],
            entries: [
                {
                    id: 5051,
                    habit_id: 6,
                    habit_name: 'Hydration',
                    unit: 'liters',
                    amount: '1.4',
                    performed_at: '2026-12-09T13:30:00Z',
                    note: 'Refilled bottle twice before lunch.',
                    version: 1,
                    created_at: '2026-12-09T13:32:00Z',
                    updated_at: '2026-12-09T13:32:00Z',
                },
            ],
        },
        {
            showOnDashboard: false,
            lifetime_amount: '0',
            ineligibilityReasons: ['initial_partial_period'],
            habit: {
                id: 7,
                name: 'Evening journal',
                description: 'Three sentences reflecting on today.',
                motivation: 'Notice small wins before wrapping up the day.',
                unit: 'words',
                allows_decimal: false,
                icon: 'pen-line',
                color: '#475569',
                unit_locked: false,
                status: 'active',
                display_order: 6,
                version: 1,
                current_target: {
                    id: 107,
                    amount: '200',
                    period: 'daily',
                    effective_from: '2026-12-09T14:00:00Z',
                    effective_until: null,
                },
                pending_target: null,
            },
            summary: {
                id: 7,
                name: 'Evening journal',
                icon: 'pen-line',
                color: '#475569',
                unit: 'words',
                unit_locked: false,
                version: 1,
                target: {
                    id: 107,
                    amount: '200',
                    period: 'daily',
                    effective_from: '2026-12-09T14:00:00Z',
                    effective_until: null,
                },
                period: {
                    type: 'daily',
                    starts_at: '2026-12-09T05:00:00Z',
                    ends_at: '2026-12-10T05:00:00Z',
                    eligible: false,
                    state: 'ongoing',
                },
                progress: {
                    amount: '0',
                    target: '200',
                    remaining: '200',
                    percentage: 0,
                    status: 'not_started',
                },
                streaks: {
                    streak: 0,
                    perfect_streak: 0,
                    unit: 'days',
                    state: null,
                    perfect_state: null,
                    provisional: false,
                },
            },
            streaks: {
                current: {
                    streak: 0,
                    perfect_streak: 0,
                    unit: 'days',
                    state: null,
                    perfect_state: null,
                    provisional: false,
                },
                longest: {
                    daily: null,
                    weekly: null,
                    monthly: null,
                },
            },
            metrics: {
                habit_id: 7,
                unit: 'words',
                total_amount: '0',
                total_entries: 0,
                eligible_periods: 0,
                participated_periods: 0,
                completed_periods: 0,
                participation_rate: null,
                completion_rate: null,
                average_normalized_progress: null,
            },
            targetHistory: [],
            statusHistory: [
                {
                    status: 'active',
                    effective_at: '2026-12-09T14:00:00Z',
                },
            ],
            periods: [],
            entries: [],
        },
        {
            showOnDashboard: false,
            lifetime_amount: '420',
            ineligibilityReasons: [],
            habit: {
                id: 8,
                name: 'Sunset walk',
                description: 'Unplug outdoors for 30 minutes.',
                motivation: 'Step away from screens after work.',
                unit: 'minutes',
                allows_decimal: true,
                icon: 'footprints',
                color: '#D97706',
                unit_locked: true,
                status: 'archived',
                display_order: 7,
                version: 3,
                current_target: {
                    id: 108,
                    amount: '30',
                    period: 'daily',
                    effective_from: '2026-08-01T04:00:00Z',
                    effective_until: null,
                },
                pending_target: null,
            },
            summary: {
                id: 8,
                name: 'Sunset walk',
                icon: 'footprints',
                color: '#D97706',
                unit: 'minutes',
                unit_locked: true,
                version: 3,
                target: {
                    id: 108,
                    amount: '30',
                    period: 'daily',
                    effective_from: '2026-08-01T04:00:00Z',
                    effective_until: null,
                },
                period: null,
                progress: null,
                streaks: null,
            },
            streaks: {
                current: null,
                longest: {
                    daily: {
                        streak: 11,
                        perfect_streak: 8,
                        streak_provisional: false,
                        perfect_streak_provisional: false,
                    },
                    weekly: null,
                    monthly: null,
                },
            },
            metrics: {
                habit_id: 8,
                unit: 'minutes',
                total_amount: '420',
                total_entries: 16,
                eligible_periods: 28,
                participated_periods: 16,
                completed_periods: 12,
                participation_rate: 57.14,
                completion_rate: 42.86,
                average_normalized_progress: 51.2,
            },
            targetHistory: [],
            statusHistory: [
                {
                    status: 'active',
                    effective_at: '2026-08-01T04:00:00Z',
                },
                {
                    status: 'archived',
                    effective_at: '2026-09-01T21:15:00Z',
                },
                {
                    status: 'active',
                    effective_at: '2026-10-05T14:00:00Z',
                },
                {
                    status: 'archived',
                    effective_at: '2026-11-28T22:10:00Z',
                },
            ],
            periods: [
                {
                    period: 'daily',
                    starts_at: '2026-11-28T05:00:00Z',
                    ends_at: '2026-11-29T05:00:00Z',
                    eligible: false,
                    state: 'finished',
                    ineligibility_reasons: ['archived_during_period'],
                    amount: '0',
                    target: '30',
                    percentage: 0,
                },
                {
                    period: 'daily',
                    starts_at: '2026-11-27T05:00:00Z',
                    ends_at: '2026-11-28T05:00:00Z',
                    eligible: true,
                    state: 'finished',
                    ineligibility_reasons: [],
                    amount: '35',
                    target: '30',
                    percentage: 116.67,
                },
            ],
            entries: [
                {
                    id: 5061,
                    habit_id: 8,
                    habit_name: 'Sunset walk',
                    unit: 'minutes',
                    amount: '35',
                    performed_at: '2026-11-27T21:30:00Z',
                    note: 'Loop around the neighborhood park.',
                    version: 1,
                    created_at: '2026-11-27T22:15:00Z',
                    updated_at: '2026-11-27T22:15:00Z',
                },
                {
                    id: 5062,
                    habit_id: 8,
                    habit_name: 'Sunset walk',
                    unit: 'minutes',
                    amount: '30.5',
                    performed_at: '2026-11-24T21:00:00Z',
                    note: 'Crisp autumn evening stroll.',
                    version: 1,
                    created_at: '2026-11-24T21:40:00Z',
                    updated_at: '2026-11-24T21:40:00Z',
                },
                {
                    id: 5063,
                    habit_id: 8,
                    habit_name: 'Sunset walk',
                    unit: 'minutes',
                    amount: '25',
                    performed_at: '2026-11-18T21:15:00Z',
                    note: null,
                    version: 1,
                    created_at: '2026-11-18T21:45:00Z',
                    updated_at: '2026-11-18T21:45:00Z',
                },
            ],
        },
        {
            showOnDashboard: false,
            lifetime_amount: '285',
            ineligibilityReasons: [],
            habit: {
                id: 9,
                name: 'Morning mobility',
                description: 'Gentle thoracic and hip mobility routine.',
                motivation: 'Reduce stiffness after sitting.',
                unit: 'minutes',
                allows_decimal: false,
                icon: 'heart',
                color: '#DB2777',
                unit_locked: true,
                status: 'archived',
                display_order: 8,
                version: 2,
                current_target: {
                    id: 109,
                    amount: '60',
                    period: 'weekly',
                    effective_from: '2026-08-10T04:00:00Z',
                    effective_until: null,
                },
                pending_target: null,
            },
            summary: {
                id: 9,
                name: 'Morning mobility',
                icon: 'heart',
                color: '#DB2777',
                unit: 'minutes',
                unit_locked: true,
                version: 2,
                target: {
                    id: 109,
                    amount: '60',
                    period: 'weekly',
                    effective_from: '2026-08-10T04:00:00Z',
                    effective_until: null,
                },
                period: null,
                progress: null,
                streaks: null,
            },
            streaks: {
                current: null,
                longest: {
                    daily: null,
                    weekly: {
                        streak: 4,
                        perfect_streak: 3,
                        streak_provisional: false,
                        perfect_streak_provisional: false,
                    },
                    monthly: null,
                },
            },
            metrics: {
                habit_id: 9,
                unit: 'minutes',
                total_amount: '285',
                total_entries: 19,
                eligible_periods: 6,
                participated_periods: 5,
                completed_periods: 4,
                participation_rate: 83.33,
                completion_rate: 66.67,
                average_normalized_progress: 78.4,
            },
            targetHistory: [],
            statusHistory: [
                {
                    status: 'active',
                    effective_at: '2026-08-10T11:00:00Z',
                },
                {
                    status: 'archived',
                    effective_at: '2026-10-12T17:45:00Z',
                },
            ],
            periods: [],
            entries: [
                {
                    id: 5071,
                    habit_id: 9,
                    habit_name: 'Morning mobility',
                    unit: 'minutes',
                    amount: '15',
                    performed_at: '2026-10-11T12:15:00Z',
                    note: 'Shoulder openers.',
                    version: 1,
                    created_at: '2026-10-11T12:35:00Z',
                    updated_at: '2026-10-11T12:35:00Z',
                },
            ],
        },
    ];
}

let mockStore: MockHabitRecord[] = buildInitialRecords();
const processedIdempotencyKeys = new Map<
    string,
    { payloadHash: string; habitId: number }
>();
const processedEntryIdempotencyKeys = new Map<
    string,
    { payloadHash: string; habitId: number; entryId: number }
>();
let nextId = 100;
let nextEntryId = 6000;
let pendingDashboardRefreshFailure = false;
let pendingHistoryRefreshFailure = false;

export function resetMockHabitsStore(): void {
    mockStore = buildInitialRecords();
    processedIdempotencyKeys.clear();
    processedEntryIdempotencyKeys.clear();
    nextId = 100;
    nextEntryId = 6000;
    setMockUserVersion(7);
    pendingDashboardRefreshFailure = false;
    pendingHistoryRefreshFailure = false;
}

export function consumePendingDashboardRefreshFailure(): boolean {
    if (!pendingDashboardRefreshFailure) {
        return false;
    }
    pendingDashboardRefreshFailure = false;
    return true;
}

export function consumePendingHistoryRefreshFailure(): boolean {
    if (!pendingHistoryRefreshFailure) {
        return false;
    }
    pendingHistoryRefreshFailure = false;
    return true;
}

export function getMockUserVersion(): number {
    return getSharedMockUserVersion();
}

export function getMockDashboardHabitSummaries(): HabitSummary[] {
    return mockStore
        .filter(
            (record) =>
                record.showOnDashboard && record.habit.status === 'active',
        )
        .sort((a, b) => a.habit.display_order - b.habit.display_order)
        .map((record) => structuredClone(record.summary));
}

function periodToStreakUnit(
    period: TrackingFrequency,
): 'days' | 'weeks' | 'months' {
    switch (period) {
        case 'daily':
            return 'days';
        case 'weekly':
            return 'weeks';
        case 'monthly':
            return 'months';
    }
}

function getMockNextPeriodBoundary(period: TrackingFrequency): string {
    switch (period) {
        case 'daily':
            return '2026-12-10T05:00:00Z';
        case 'weekly':
            return '2026-12-14T05:00:00Z';
        case 'monthly':
            return '2027-01-01T05:00:00Z';
    }
}

function resolveFormScenarioId(
    habitId: number,
    scenario: HabitFormDevScenario,
): number {
    switch (scenario) {
        case 'unlocked':
            return 7;
        case 'pending_target':
            return 2;
        case 'archived':
            return 8;
        default:
            return habitId;
    }
}

function resolveDetailsScenarioId(
    habitId: number,
    scenario: HabitDetailsDevScenario,
): number {
    switch (scenario) {
        case 'weekly_completed':
        case 'multi_frequency_history':
            return 3;
        case 'monthly_exceeded':
            return 5;
        case 'pending_target':
            return 2;
        case 'partial_period':
            return 6;
        case 'insufficient_data':
            return 7;
        case 'archived':
            return 8;
        default:
            return habitId;
    }
}

export async function fetchMockHabitsList(
    params?: HabitListQueryParams,
    archivedScenario: ArchivedHabitsDevScenario = 'populated',
): Promise<HabitListResponse> {
    if (archivedScenario === 'error_network') {
        throw new MockHabitApiError(
            'We couldn’t load habits right now. Check your connection and try again.',
            { status: null, code: 'NETWORK_ERROR', isUncertain: true },
        );
    }

    if (params?.status === 'archived' && archivedScenario === 'empty') {
        return {
            data: [],
            meta: { calculated_at: MOCK_NOW_ISO, timezone: MOCK_TIMEZONE },
        };
    }

    const status = params?.status ?? 'active';
    const items = mockStore
        .filter((record) => {
            if (status !== 'all' && record.habit.status !== status) {
                return false;
            }
            if (
                status === 'active' &&
                !record.showOnDashboard &&
                record.habit.id === 7
            ) {
                // Keep initial dashboard count at 6 unless habit #7 was modified/listed explicitly
                return params?.sort === 'name' || Boolean(params?.search);
            }
            return true;
        })
        .filter((record) => {
            if (!params?.search) return true;
            return record.habit.name
                .toLowerCase()
                .includes(params.search.toLowerCase());
        })
        .sort((a, b) => {
            if (params?.sort === 'name') {
                return a.habit.name.localeCompare(b.habit.name);
            }
            return a.habit.display_order - b.habit.display_order;
        })
        .map((record) => structuredClone(record.habit));

    return {
        data: items,
        meta: { calculated_at: MOCK_NOW_ISO, timezone: MOCK_TIMEZONE },
    };
}

export async function fetchMockHabitDetails(
    habitId: number,
    scenario: HabitFormDevScenario | HabitDetailsDevScenario = 'default',
): Promise<HabitDetailsResponse> {
    if (scenario === 'error_network') {
        throw new MockHabitApiError(
            'We couldn’t reach the server. Check your connection and try again.',
            { status: null, code: 'NETWORK_ERROR', isUncertain: true },
        );
    }

    if (scenario === 'not_found') {
        throw new MockHabitApiError('This habit could not be found.', {
            status: 404,
            code: 'RESOURCE_NOT_FOUND',
            isUncertain: false,
        });
    }

    const targetId =
        scenario === 'unlocked'
            ? resolveFormScenarioId(habitId, scenario)
            : resolveDetailsScenarioId(
                  habitId,
                  scenario as HabitDetailsDevScenario,
              );
    const record = mockStore.find((item) => item.habit.id === targetId);
    if (!record) {
        throw new MockHabitApiError('This habit could not be found.', {
            status: 404,
            code: 'RESOURCE_NOT_FOUND',
            isUncertain: false,
        });
    }

    return {
        data: structuredClone({
            habit: record.habit,
            summary: record.summary,
            streaks: record.streaks,
            lifetime_amount: record.lifetime_amount,
        }),
        meta: {
            calculated_at: MOCK_NOW_ISO,
            timezone: MOCK_TIMEZONE,
        },
    };
}

export async function fetchMockHabitProgress(
    habitId: number,
    scenario: HabitDetailsDevScenario = 'default',
): Promise<HabitProgressResponse> {
    const targetId = resolveDetailsScenarioId(habitId, scenario);
    const record = mockStore.find((item) => item.habit.id === targetId);
    if (!record) {
        throw new MockHabitApiError('This habit could not be found.', {
            status: 404,
            code: 'RESOURCE_NOT_FOUND',
            isUncertain: false,
        });
    }

    if (
        record.habit.status === 'archived' ||
        !record.summary.period ||
        !record.summary.progress
    ) {
        return {
            data: null,
            meta: { calculated_at: MOCK_NOW_ISO, timezone: MOCK_TIMEZONE },
        };
    }

    return {
        data: {
            habit_id: record.habit.id,
            period: {
                ...record.summary.period,
                ineligibility_reasons: [...record.ineligibilityReasons],
            },
            amount: record.summary.progress.amount,
            target: record.summary.progress.target,
            remaining: record.summary.progress.remaining,
            percentage: record.summary.progress.percentage,
            status: record.summary.progress.status,
        },
        meta: { calculated_at: MOCK_NOW_ISO, timezone: MOCK_TIMEZONE },
    };
}

export async function fetchMockHabitStreaks(
    habitId: number,
    scenario: HabitDetailsDevScenario = 'default',
): Promise<HabitStreaksResponse> {
    const targetId = resolveDetailsScenarioId(habitId, scenario);
    const record = mockStore.find((item) => item.habit.id === targetId);
    if (!record) {
        throw new MockHabitApiError('This habit could not be found.', {
            status: 404,
            code: 'RESOURCE_NOT_FOUND',
            isUncertain: false,
        });
    }

    return {
        data: structuredClone(record.streaks),
        meta: { calculated_at: MOCK_NOW_ISO, timezone: MOCK_TIMEZONE },
    };
}

export async function fetchMockHabitTargets(
    habitId: number,
    scenario: HabitDetailsDevScenario = 'default',
): Promise<HabitTargetsResponse> {
    const targetId = resolveDetailsScenarioId(habitId, scenario);
    const record = mockStore.find((item) => item.habit.id === targetId);
    if (!record) {
        throw new MockHabitApiError('This habit could not be found.', {
            status: 404,
            code: 'RESOURCE_NOT_FOUND',
            isUncertain: false,
        });
    }

    const data: HabitTargetsResponse['data'] = {
        current: structuredClone(record.habit.current_target),
        pending: structuredClone(record.habit.pending_target),
        history: structuredClone(record.targetHistory),
    };

    return {
        data,
        meta: { calculated_at: MOCK_NOW_ISO, timezone: MOCK_TIMEZONE },
    };
}

export async function fetchMockHabitStatusHistory(
    habitId: number,
    scenario: HabitDetailsDevScenario = 'default',
): Promise<HabitStatusHistoryResponse> {
    const targetId = resolveDetailsScenarioId(habitId, scenario);
    const record = mockStore.find((item) => item.habit.id === targetId);
    if (!record) {
        throw new MockHabitApiError('This habit could not be found.', {
            status: 404,
            code: 'RESOURCE_NOT_FOUND',
            isUncertain: false,
        });
    }

    return {
        data: structuredClone(record.statusHistory),
        meta: { calculated_at: MOCK_NOW_ISO, timezone: MOCK_TIMEZONE },
    };
}

export async function fetchMockHabitPeriods(
    habitId: number,
    scenario: HabitDetailsDevScenario = 'default',
    from?: string,
    to?: string,
): Promise<HabitPeriodsResponse> {
    if (from && to && from > to) {
        throw new MockHabitApiError(
            'The end date must be on or after the start date.',
            {
                status: 422,
                code: 'INVALID_DATE_RANGE',
                isUncertain: false,
            },
        );
    }

    const targetId = resolveDetailsScenarioId(habitId, scenario);
    const record = mockStore.find((item) => item.habit.id === targetId);
    if (!record) {
        throw new MockHabitApiError('This habit could not be found.', {
            status: 404,
            code: 'RESOURCE_NOT_FOUND',
            isUncertain: false,
        });
    }

    const filtered = record.periods
        .filter((period) => {
            if (!from && !to) return true;
            const startMs = Date.parse(period.starts_at);
            const endMs = Date.parse(period.ends_at);
            const inclusiveEndIso = new Date(
                Math.max(startMs, endMs - 1),
            ).toISOString();
            const periodStartKey = getTrackingDateKey(
                period.starts_at,
                MOCK_TIMEZONE,
            );
            const periodEndKey = getTrackingDateKey(
                inclusiveEndIso,
                MOCK_TIMEZONE,
            );
            if (from && periodEndKey < from) return false;
            if (to && periodStartKey > to) return false;
            return true;
        })
        .sort((a, b) => Date.parse(b.starts_at) - Date.parse(a.starts_at));

    return {
        data: structuredClone(filtered),
        meta: {
            calculated_at: MOCK_NOW_ISO,
            timezone: MOCK_TIMEZONE,
            ...(from ? { from } : {}),
            ...(to ? { to } : {}),
        },
    };
}

export async function fetchMockHabitEntries(
    habitId: number,
    limit = 5,
    scenario: HabitDetailsDevScenario = 'default',
): Promise<HabitEntriesResponse> {
    const targetId = resolveDetailsScenarioId(habitId, scenario);
    const record = mockStore.find((item) => item.habit.id === targetId);
    if (!record) {
        throw new MockHabitApiError('This habit could not be found.', {
            status: 404,
            code: 'RESOURCE_NOT_FOUND',
            isUncertain: false,
        });
    }

    const sorted = [...record.entries]
        .sort((a, b) => {
            const diff =
                Date.parse(b.performed_at) - Date.parse(a.performed_at);
            return diff !== 0 ? diff : b.id - a.id;
        })
        .slice(0, limit);

    return {
        data: structuredClone(sorted),
        meta: {
            calculated_at: MOCK_NOW_ISO,
            timezone: MOCK_TIMEZONE,
            has_more: record.entries.length > limit,
            next_cursor: null,
        },
    };
}

export async function fetchMockGlobalEntries(
    params: EntryHistoryQueryParams = {},
    scenario: HistoryDevScenario = 'default',
): Promise<EntryHistoryResponse> {
    if (consumePendingHistoryRefreshFailure()) {
        throw new MockHabitApiError(
            'Could not refresh activity history right now.',
            {
                status: 503,
                code: 'SERVICE_UNAVAILABLE',
                isUncertain: true,
            },
        );
    }

    if (scenario === 'loading') {
        await new Promise(() => {});
    }

    if (scenario === 'error_network') {
        throw new MockHabitApiError(
            'Unable to reach the server while loading activity history.',
            {
                status: null,
                code: 'NETWORK_ERROR',
                isUncertain: true,
            },
        );
    }

    if (scenario === 'next_page_error' && params.cursor) {
        throw new MockHabitApiError(
            'Could not load the next page of activities.',
            {
                status: 503,
                code: 'SERVICE_UNAVAILABLE',
                isUncertain: true,
            },
        );
    }

    if (scenario === 'empty') {
        return {
            data: [],
            meta: {
                calculated_at: MOCK_NOW_ISO,
                timezone: MOCK_TIMEZONE,
                has_more: false,
                next_cursor: null,
                limit: params.limit ?? 20,
            },
        };
    }

    const limit = Math.max(1, Math.min(100, params.limit ?? 20));
    const sort = params.sort === 'oldest' ? 'oldest' : 'newest';
    const includeArchived = params.includeArchived ?? true;
    const habitFilter = params.habitId ?? null;

    if (params.from && params.to && params.from > params.to) {
        throw new MockHabitApiError(
            'The end date must be on or after the start date.',
            {
                status: 422,
                code: 'INVALID_DATE_RANGE',
                isUncertain: false,
            },
        );
    }

    if (habitFilter !== null) {
        const exists = mockStore.some((item) => item.habit.id === habitFilter);
        if (!exists) {
            throw new MockHabitApiError('This habit could not be found.', {
                status: 404,
                code: 'RESOURCE_NOT_FOUND',
                isUncertain: false,
            });
        }
    }

    const scopeSignature = JSON.stringify({
        habitFilter,
        from: params.from ?? null,
        to: params.to ?? null,
        includeArchived,
        sort,
    });

    const pool: EntryHistoryItem[] = [];
    for (const record of mockStore) {
        if (habitFilter !== null && record.habit.id !== habitFilter) {
            continue;
        }
        if (!includeArchived && record.habit.status !== 'active') {
            continue;
        }
        for (const entry of record.entries) {
            const localDay = getTrackingDateKey(
                entry.performed_at,
                MOCK_TIMEZONE,
            );
            if (params.from && localDay < params.from) continue;
            if (params.to && localDay > params.to) continue;
            pool.push(entry);
        }
    }

    pool.sort((a, b) => {
        const msA = Date.parse(a.performed_at);
        const msB = Date.parse(b.performed_at);
        if (sort === 'oldest') {
            return msA !== msB ? msA - msB : a.id - b.id;
        }
        return msA !== msB ? msB - msA : b.id - a.id;
    });

    let startIndex = 0;
    if (params.cursor) {
        try {
            const decoded = JSON.parse(params.cursor) as {
                scope?: string;
                performed_at?: string;
                id?: number;
            };
            if (
                decoded.scope !== scopeSignature ||
                typeof decoded.performed_at !== 'string' ||
                typeof decoded.id !== 'number'
            ) {
                throw new Error('Scope mismatch');
            }
            const cursorMs = Date.parse(decoded.performed_at);
            const cursorId = decoded.id;
            const nextIdx = pool.findIndex((item) => {
                const itemMs = Date.parse(item.performed_at);
                if (sort === 'oldest') {
                    return (
                        itemMs > cursorMs ||
                        (itemMs === cursorMs && item.id > cursorId)
                    );
                }
                return (
                    itemMs < cursorMs ||
                    (itemMs === cursorMs && item.id < cursorId)
                );
            });
            startIndex = nextIdx === -1 ? pool.length : nextIdx;
        } catch {
            throw new MockHabitApiError(
                'Use the cursor returned for this history and its filters.',
                {
                    status: 422,
                    code: 'INVALID_CURSOR',
                    isUncertain: false,
                },
            );
        }
    }

    const pageItems = pool.slice(startIndex, startIndex + limit);
    const hasMore = startIndex + limit < pool.length;
    const tail = pageItems[pageItems.length - 1];
    const nextCursor =
        hasMore && tail
            ? JSON.stringify({
                  scope: scopeSignature,
                  performed_at: tail.performed_at,
                  id: tail.id,
              })
            : null;

    return {
        data: structuredClone(pageItems),
        meta: {
            calculated_at: MOCK_NOW_ISO,
            timezone: MOCK_TIMEZONE,
            has_more: hasMore,
            next_cursor: nextCursor,
            limit,
            ...(params.from ? { from: params.from } : {}),
            ...(params.to ? { to: params.to } : {}),
        },
    };
}

export async function fetchMockHabitAnalytics(
    habitId: number,
    scenario: HabitDetailsDevScenario = 'default',
): Promise<HabitAnalyticsResponse> {
    const targetId = resolveDetailsScenarioId(habitId, scenario);
    const record = mockStore.find((item) => item.habit.id === targetId);
    if (!record) {
        throw new MockHabitApiError('This habit could not be found.', {
            status: 404,
            code: 'RESOURCE_NOT_FOUND',
            isUncertain: false,
        });
    }

    return {
        data: structuredClone(record.metrics),
        meta: {
            calculated_at: MOCK_NOW_ISO,
            timezone: MOCK_TIMEZONE,
            from: record.statusHistory[0]?.effective_at.slice(0, 10),
            to: '2026-12-09',
            finished_periods_only: true,
        },
    };
}

function simulateFailureIfRequested(
    outcome: HabitSubmitDevOutcome | ActionDevOutcome | undefined,
): void {
    if (!outcome || outcome === 'success') return;

    if (outcome === 'network_error') {
        throw new MockHabitApiError(
            'We couldn’t confirm whether this change was saved. Check your connection before retrying.',
            { status: null, code: 'NETWORK_ERROR', isUncertain: true },
        );
    }

    if (outcome === 'version_conflict') {
        throw new MockHabitApiError(
            'This habit was updated in another session. Reload the latest version before continuing.',
            { status: 409, code: 'VERSION_CONFLICT', isUncertain: false },
        );
    }

    if (outcome === 'unit_locked') {
        throw new MockHabitApiError(
            'The first recorded activity permanently locked this measurement unit.',
            { status: 409, code: 'UNIT_LOCKED', isUncertain: false },
        );
    }

    if (outcome === 'validation_error') {
        throw new MockHabitApiError(
            'Please review the highlighted fields and try again.',
            {
                status: 422,
                code: 'VALIDATION_FAILED',
                fields: {
                    name: [
                        'Choose a shorter, more specific habit name for your list.',
                    ],
                },
                isUncertain: false,
            },
        );
    }
}

export async function scheduleMockPendingTarget(
    habitId: number,
    payload: PendingTargetPayload,
    simulateOutcome?: ActionDevOutcome,
): Promise<PendingTargetScheduleResponse> {
    simulateFailureIfRequested(simulateOutcome);

    const record = mockStore.find((item) => item.habit.id === habitId);
    if (!record) {
        throw new MockHabitApiError('This habit could not be found.', {
            status: 404,
            code: 'RESOURCE_NOT_FOUND',
            isUncertain: false,
        });
    }

    if (record.habit.version !== payload.version) {
        throw new MockHabitApiError(
            'The habit changed in another session. Reload the latest version and try again.',
            { status: 409, code: 'VERSION_CONFLICT', isUncertain: false },
        );
    }

    if (record.habit.status === 'archived') {
        throw new MockHabitApiError(
            'Restore this habit before scheduling a target change.',
            { status: 409, code: 'HABIT_ARCHIVED', isUncertain: false },
        );
    }

    const current = record.habit.current_target;
    const base = record.habit.pending_target ?? current;
    const matchesCurrent =
        current.amount === payload.amount && current.period === payload.period;
    const matchesBase =
        base.amount === payload.amount && base.period === payload.period;

    if (matchesCurrent || matchesBase) {
        return {
            data: structuredClone({
                current_target: record.habit.current_target,
                pending_target: record.habit.pending_target,
                streaks_will_restart: false,
                initial_partial_period: false,
                version: record.habit.version,
            }),
            meta: { calculated_at: MOCK_NOW_ISO, timezone: MOCK_TIMEZONE },
        };
    }

    const nextEffectiveFrom =
        record.habit.pending_target?.effective_from ??
        getMockNextPeriodBoundary(current.period);

    record.habit.current_target.effective_until = nextEffectiveFrom;
    if (record.summary.target) {
        record.summary.target.effective_until = nextEffectiveFrom;
    }

    const pendingTarget: Target = {
        id: record.habit.pending_target?.id ?? current.id + 100,
        amount: payload.amount,
        period: payload.period,
        effective_from: nextEffectiveFrom,
        effective_until: null,
    };

    record.habit.pending_target = pendingTarget;
    record.habit.version += 1;
    record.summary.version = record.habit.version;

    const streaksWillRestart = current.period !== payload.period;
    const initialPartialPeriod = current.period !== payload.period;

    return {
        data: structuredClone({
            current_target: record.habit.current_target,
            pending_target: record.habit.pending_target,
            streaks_will_restart: streaksWillRestart,
            initial_partial_period: initialPartialPeriod,
            version: record.habit.version,
        }),
        meta: { calculated_at: MOCK_NOW_ISO, timezone: MOCK_TIMEZONE },
    };
}

export async function archiveMockHabit(
    habitId: number,
    version: number,
    simulateOutcome?: ActionDevOutcome,
): Promise<HabitResponse> {
    simulateFailureIfRequested(simulateOutcome);

    const record = mockStore.find((item) => item.habit.id === habitId);
    if (!record) {
        throw new MockHabitApiError('This habit could not be found.', {
            status: 404,
            code: 'RESOURCE_NOT_FOUND',
            isUncertain: false,
        });
    }

    if (record.habit.version !== version) {
        throw new MockHabitApiError(
            'The habit changed in another session. Reload the latest version before archiving.',
            { status: 409, code: 'VERSION_CONFLICT', isUncertain: false },
        );
    }

    if (record.habit.status !== 'archived') {
        record.habit.status = 'archived';
        record.habit.version += 1;
        record.showOnDashboard = false;
        record.summary.version = record.habit.version;
        record.summary.period = null;
        record.summary.progress = null;
        record.summary.streaks = null;
        record.streaks = {
            ...record.streaks,
            current: null,
        };
        record.statusHistory.push({
            status: 'archived',
            effective_at: MOCK_NOW_ISO,
        });
        incrementMockUserVersion();
    }

    return {
        data: structuredClone(record.habit),
        meta: { calculated_at: MOCK_NOW_ISO, timezone: MOCK_TIMEZONE },
    };
}

export async function restoreMockHabit(
    habitId: number,
    version: number,
    simulateOutcome?: ActionDevOutcome,
): Promise<HabitResponse> {
    simulateFailureIfRequested(simulateOutcome);

    const record = mockStore.find((item) => item.habit.id === habitId);
    if (!record) {
        throw new MockHabitApiError('This habit could not be found.', {
            status: 404,
            code: 'RESOURCE_NOT_FOUND',
            isUncertain: false,
        });
    }

    if (record.habit.version !== version) {
        throw new MockHabitApiError(
            'The habit changed in another session. Reload the latest version before restoring.',
            { status: 409, code: 'VERSION_CONFLICT', isUncertain: false },
        );
    }

    if (record.habit.status !== 'active') {
        const nextOrder =
            mockStore
                .filter((item) => item.habit.status === 'active')
                .reduce(
                    (maxOrder, item) =>
                        Math.max(maxOrder, item.habit.display_order),
                    -1,
                ) + 1;

        record.habit.status = 'active';
        record.habit.display_order = nextOrder;
        record.habit.version += 1;
        record.showOnDashboard = true;
        record.ineligibilityReasons = ['restored_during_period'];
        record.summary.version = record.habit.version;
        record.summary.period = {
            type: record.habit.current_target.period,
            starts_at: '2026-12-09T05:00:00Z',
            ends_at: getMockNextPeriodBoundary(
                record.habit.current_target.period,
            ),
            eligible: false,
            state: 'ongoing',
        };
        record.summary.progress = {
            amount: '0',
            target: record.habit.current_target.amount,
            remaining: record.habit.current_target.amount,
            percentage: 0,
            status: 'not_started',
        };
        const restartedStreak = {
            streak: 0,
            perfect_streak: 0,
            unit: periodToStreakUnit(record.habit.current_target.period),
            state: null,
            perfect_state: null,
            provisional: false,
        };
        record.summary.streaks = restartedStreak;
        record.streaks = {
            ...record.streaks,
            current: restartedStreak,
        };
        record.statusHistory.push({
            status: 'active',
            effective_at: MOCK_NOW_ISO,
        });
        incrementMockUserVersion();
    }

    return {
        data: structuredClone(record.habit),
        meta: { calculated_at: MOCK_NOW_ISO, timezone: MOCK_TIMEZONE },
    };
}

export async function reorderMockHabits(
    payload: ReorderHabitsPayload,
    simulateOutcome?: ActionDevOutcome,
): Promise<ReorderHabitsResponse> {
    simulateFailureIfRequested(simulateOutcome);

    if (payload.version !== getSharedMockUserVersion()) {
        throw new MockHabitApiError(
            'Your habit order changed in another session. Reload the active list to see the latest sequence.',
            { status: 409, code: 'VERSION_CONFLICT', isUncertain: false },
        );
    }

    const activeRecords = mockStore.filter(
        (item) => item.habit.status === 'active',
    );
    const activeById = new Map(
        activeRecords.map((item) => [item.habit.id, item]),
    );

    payload.habit_ids.forEach((id, index) => {
        const record = activeById.get(id);
        if (record && record.habit.display_order !== index) {
            record.habit.display_order = index;
            record.habit.version += 1;
            record.summary.version = record.habit.version;
        }
    });

    const nextUserVersion = incrementMockUserVersion();

    return {
        data: {
            habit_ids: [...payload.habit_ids],
            version: nextUserVersion,
        },
        meta: { calculated_at: MOCK_NOW_ISO, timezone: MOCK_TIMEZONE },
    };
}

export async function createMockHabit(
    payload: CreateHabitPayload,
    idempotencyKey: string,
    simulateOutcome?: HabitSubmitDevOutcome,
): Promise<HabitResponse> {
    simulateFailureIfRequested(simulateOutcome);

    const payloadHash = JSON.stringify(payload);
    const existing = processedIdempotencyKeys.get(idempotencyKey);
    if (existing) {
        if (existing.payloadHash !== payloadHash) {
            throw new MockHabitApiError(
                'This creation key was already used with a different habit configuration.',
                {
                    status: 409,
                    code: 'IDEMPOTENCY_KEY_CONFLICT',
                    isUncertain: false,
                },
            );
        }

        const existingRecord = mockStore.find(
            (item) => item.habit.id === existing.habitId,
        );
        if (!existingRecord) {
            throw new MockHabitApiError(
                'The habit created by this request was removed.',
                {
                    status: 410,
                    code: 'PROCESSED_RESOURCE_DELETED',
                    isUncertain: false,
                },
            );
        }

        return {
            data: structuredClone(existingRecord.habit),
            meta: { idempotency_replayed: true },
        };
    }

    const predefined = findPredefinedUnit(payload.unit);
    if (predefined && predefined.allowsDecimal !== payload.allows_decimal) {
        throw new MockHabitApiError(
            'Use the precision defined for this measurement unit.',
            {
                status: 422,
                code: 'VALIDATION_FAILED',
                fields: {
                    allows_decimal: [
                        'Use the precision defined for this measurement unit.',
                    ],
                },
                isUncertain: false,
            },
        );
    }

    const id = ++nextId;
    const nowIso = MOCK_NOW_ISO;
    const targetId = id * 10;
    const streakUnit = periodToStreakUnit(payload.target.period);

    const habit: Habit = {
        id,
        name: payload.name,
        description: payload.description ?? null,
        motivation: payload.motivation ?? null,
        unit: payload.unit,
        allows_decimal: payload.allows_decimal,
        icon: payload.icon,
        color: payload.color.toUpperCase(),
        unit_locked: false,
        status: 'active',
        display_order: mockStore.length,
        version: 1,
        current_target: {
            id: targetId,
            amount: payload.target.amount,
            period: payload.target.period,
            effective_from: nowIso,
            effective_until: null,
        },
        pending_target: null,
    };

    const summary: HabitSummary = {
        id,
        name: habit.name,
        icon: habit.icon,
        color: habit.color,
        unit: habit.unit,
        unit_locked: false,
        version: 1,
        target: habit.current_target,
        period: {
            type: payload.target.period,
            starts_at: '2026-12-09T05:00:00Z',
            ends_at: getMockNextPeriodBoundary(payload.target.period),
            eligible: false,
            state: 'ongoing',
        },
        progress: {
            amount: '0',
            target: payload.target.amount,
            remaining: payload.target.amount,
            percentage: 0,
            status: 'not_started',
        },
        streaks: {
            streak: 0,
            perfect_streak: 0,
            unit: streakUnit,
            state: null,
            perfect_state: null,
            provisional: false,
        },
    };

    mockStore.push({
        showOnDashboard: true,
        lifetime_amount: '0',
        ineligibilityReasons: ['initial_partial_period'],
        habit,
        summary,
        streaks: {
            current: summary.streaks,
            longest: { daily: null, weekly: null, monthly: null },
        },
        metrics: {
            habit_id: id,
            unit: habit.unit,
            total_amount: '0',
            total_entries: 0,
            eligible_periods: 0,
            participated_periods: 0,
            completed_periods: 0,
            participation_rate: null,
            completion_rate: null,
            average_normalized_progress: null,
        },
        targetHistory: [],
        statusHistory: [{ status: 'active', effective_at: nowIso }],
        periods: [],
        entries: [],
    });

    incrementMockUserVersion();
    processedIdempotencyKeys.set(idempotencyKey, {
        payloadHash,
        habitId: id,
    });

    return {
        data: structuredClone(habit),
        meta: { idempotency_replayed: false },
    };
}

export async function updateMockHabit(
    habitId: number,
    payload: UpdateHabitPayload,
    simulateOutcome?: HabitSubmitDevOutcome,
): Promise<HabitResponse> {
    simulateFailureIfRequested(simulateOutcome);

    const record = mockStore.find((item) => item.habit.id === habitId);
    if (!record) {
        throw new MockHabitApiError('This habit could not be found.', {
            status: 404,
            code: 'RESOURCE_NOT_FOUND',
            isUncertain: false,
        });
    }

    if (record.habit.version !== payload.version) {
        throw new MockHabitApiError(
            'The resource changed. Reload it and try again.',
            { status: 409, code: 'VERSION_CONFLICT', isUncertain: false },
        );
    }

    const attemptsUnitChange =
        (payload.unit !== undefined && payload.unit !== record.habit.unit) ||
        (payload.allows_decimal !== undefined &&
            payload.allows_decimal !== record.habit.allows_decimal);

    if (record.habit.unit_locked && attemptsUnitChange) {
        throw new MockHabitApiError(
            'The first entry permanently locked this measurement unit.',
            { status: 409, code: 'UNIT_LOCKED', isUncertain: false },
        );
    }

    let changed = false;

    if (payload.name !== undefined && payload.name !== record.habit.name) {
        record.habit.name = payload.name;
        record.summary.name = payload.name;
        changed = true;
    }
    if (
        payload.description !== undefined &&
        payload.description !== record.habit.description
    ) {
        record.habit.description = payload.description;
        changed = true;
    }
    if (
        payload.motivation !== undefined &&
        payload.motivation !== record.habit.motivation
    ) {
        record.habit.motivation = payload.motivation;
        changed = true;
    }
    if (payload.icon !== undefined && payload.icon !== record.habit.icon) {
        record.habit.icon = payload.icon;
        record.summary.icon = payload.icon;
        changed = true;
    }
    if (
        payload.color !== undefined &&
        payload.color.toUpperCase() !== record.habit.color.toUpperCase()
    ) {
        record.habit.color = payload.color.toUpperCase();
        record.summary.color = payload.color.toUpperCase();
        changed = true;
    }

    if (attemptsUnitChange && !record.habit.unit_locked) {
        const nextUnit = payload.unit ?? record.habit.unit;
        const nextDecimal =
            payload.allows_decimal ?? record.habit.allows_decimal;
        const predefined = findPredefinedUnit(nextUnit);
        if (predefined && predefined.allowsDecimal !== nextDecimal) {
            throw new MockHabitApiError(
                'Use the precision defined for this measurement unit.',
                {
                    status: 422,
                    code: 'VALIDATION_FAILED',
                    fields: {
                        allows_decimal: [
                            'Use the precision defined for this measurement unit.',
                        ],
                    },
                    isUncertain: false,
                },
            );
        }

        record.habit.pending_target = {
            id: record.habit.current_target.id + 1000,
            amount: record.habit.current_target.amount,
            period: record.habit.current_target.period,
            effective_from: '2026-12-10T05:00:00Z',
            effective_until: null,
        };
        record.habit.unit = nextUnit;
        record.habit.allows_decimal = nextDecimal;
        record.summary.unit = nextUnit;
        changed = true;
    }

    if (changed) {
        record.habit.version += 1;
        record.summary.version = record.habit.version;
    }

    return {
        data: structuredClone(record.habit),
        meta: { calculated_at: MOCK_NOW_ISO },
    };
}

function computeProgressPercentage(
    amountStr: string,
    targetStr: string,
): number {
    const amountScaled = parseNonNegativeDecimalToScaled(amountStr);
    const targetScaled = parseNonNegativeDecimalToScaled(targetStr);
    if (amountScaled === null || targetScaled === null || targetScaled <= 0n) {
        return 0;
    }
    const rawPct = Number((amountScaled * 10000n) / targetScaled) / 100;
    return Math.round(rawPct * 100) / 100;
}

function computeProgressStatus(
    amountStr: string,
    targetStr: string,
): 'not_started' | 'in_progress' | 'completed' | 'exceeded' {
    const zeroCompare = compareDecimalStrings(amountStr, '0');
    if (zeroCompare === 0) return 'not_started';
    const targetCompare = compareDecimalStrings(amountStr, targetStr);
    if (targetCompare === null || targetCompare < 0) return 'in_progress';
    if (targetCompare === 0) return 'completed';
    return 'exceeded';
}

function findHistoricalTargetForInstant(
    record: MockHabitRecord,
    instantMs: number,
): Target | null {
    const allTargets: Target[] = [
        record.habit.current_target,
        ...record.targetHistory,
        ...(record.habit.pending_target ? [record.habit.pending_target] : []),
    ];

    for (const candidate of allTargets) {
        const fromMs = Date.parse(candidate.effective_from);
        const untilMs = candidate.effective_until
            ? Date.parse(candidate.effective_until)
            : null;
        if (
            Number.isFinite(fromMs) &&
            instantMs >= fromMs &&
            (untilMs === null || instantMs < untilMs)
        ) {
            return candidate;
        }
    }

    return null;
}

function simulateEntryOutcomeFailure(
    outcome: ActivityRegistrationDevOutcome | undefined,
): void {
    if (
        !outcome ||
        outcome === 'success' ||
        outcome === 'idempotency_replay' ||
        outcome === 'post_save_refresh_error'
    ) {
        return;
    }

    switch (outcome) {
        case 'uncertain_network':
            throw new MockHabitApiError(
                'We couldn’t confirm whether your activity was saved. Retry safely with the same request.',
                { status: null, code: 'NETWORK_ERROR', isUncertain: true },
            );
        case 'uncertain_server':
            throw new MockHabitApiError(
                'The server took too long to confirm your entry. Retry safely without duplicating your log.',
                {
                    status: 503,
                    code: 'SERVICE_UNAVAILABLE',
                    isUncertain: true,
                },
            );
        case 'idempotency_conflict':
            throw new MockHabitApiError(
                'This submission key was already used with a different activity payload.',
                {
                    status: 409,
                    code: 'IDEMPOTENCY_KEY_CONFLICT',
                    isUncertain: false,
                },
            );
        case 'processed_resource_deleted':
            throw new MockHabitApiError(
                'The entry created by this request was already deleted. Start a new log if you still want to record it.',
                {
                    status: 410,
                    code: 'PROCESSED_RESOURCE_DELETED',
                    isUncertain: false,
                },
            );
        case 'habit_archived':
            throw new MockHabitApiError(
                'Restore this habit before changing its entries.',
                {
                    status: 409,
                    code: 'HABIT_ARCHIVED',
                    isUncertain: false,
                },
            );
        case 'validation_precision':
            throw new MockHabitApiError('Please check the entered quantity.', {
                status: 422,
                code: 'INVALID_AMOUNT_PRECISION',
                fields: {
                    amount: ['This measurement unit requires a whole number.'],
                },
                isUncertain: false,
            });
        case 'future_activity':
            throw new MockHabitApiError(
                'Activity cannot be logged in the future.',
                {
                    status: 422,
                    code: 'FUTURE_ACTIVITY',
                    fields: {
                        performed_at: [
                            'Activity cannot be performed in the future.',
                        ],
                    },
                    isUncertain: false,
                },
            );
        case 'before_habit_start':
            throw new MockHabitApiError(
                'This date is before the habit started.',
                {
                    status: 422,
                    code: 'ACTIVITY_BEFORE_HABIT_START',
                    fields: {
                        performed_at: [
                            'Activity cannot precede the habit start.',
                        ],
                    },
                    isUncertain: false,
                },
            );
        case 'during_archival':
            throw new MockHabitApiError(
                'This habit was archived at that time.',
                {
                    status: 422,
                    code: 'ACTIVITY_DURING_ARCHIVAL',
                    fields: {
                        performed_at: [
                            'Activity cannot fall inside an archived interval.',
                        ],
                    },
                    isUncertain: false,
                },
            );
        case 'rate_limited':
            throw new MockHabitApiError(
                'Too many log requests right now. Wait a moment and try again.',
                {
                    status: 429,
                    code: 'RATE_LIMITED',
                    isUncertain: false,
                },
            );
    }
}

export async function registerMockHabitEntry(
    habitId: number,
    payload: EntryCreatePayload,
    idempotencyKey: string,
    simulateOutcome?: ActivityRegistrationDevOutcome,
): Promise<EntryMutationResponse> {
    simulateEntryOutcomeFailure(simulateOutcome);

    const record = mockStore.find((item) => item.habit.id === habitId);
    if (!record) {
        throw new MockHabitApiError('This habit could not be found.', {
            status: 404,
            code: 'RESOURCE_NOT_FOUND',
            isUncertain: false,
        });
    }

    const payloadFingerprint = JSON.stringify({
        habitId,
        amount: payload.amount,
        performed_at: payload.performed_at ?? null,
        note: payload.note ?? null,
    });

    const existing = processedEntryIdempotencyKeys.get(idempotencyKey);
    if (existing) {
        if (existing.payloadHash !== payloadFingerprint) {
            throw new MockHabitApiError(
                'This submission key was already used with a different activity payload.',
                {
                    status: 409,
                    code: 'IDEMPOTENCY_KEY_CONFLICT',
                    isUncertain: false,
                },
            );
        }

        const existingEntry = record.entries.find(
            (entry) => entry.id === existing.entryId,
        );
        if (!existingEntry) {
            throw new MockHabitApiError(
                'The entry created by this request was removed.',
                {
                    status: 410,
                    code: 'PROCESSED_RESOURCE_DELETED',
                    isUncertain: false,
                },
            );
        }

        const entryData: Entry = {
            id: existingEntry.id,
            habit_id: existingEntry.habit_id,
            amount: existingEntry.amount,
            performed_at: existingEntry.performed_at,
            note: existingEntry.note,
            version: existingEntry.version,
            created_at: existingEntry.created_at,
            updated_at: existingEntry.updated_at,
        };

        return {
            data: {
                entry: structuredClone(entryData),
                habit_summary: structuredClone(record.summary),
            },
            meta: {
                idempotency_replayed: true,
                calculated_at: MOCK_NOW_ISO,
            },
        };
    }

    if (record.habit.status !== 'active') {
        throw new MockHabitApiError(
            'Restore this habit before changing its entries.',
            {
                status: 409,
                code: 'HABIT_ARCHIVED',
                isUncertain: false,
            },
        );
    }

    const effectivePerformedAt = payload.performed_at ?? MOCK_NOW_ISO;
    const performedMs = Date.parse(effectivePerformedAt);
    if (!Number.isFinite(performedMs)) {
        throw new MockHabitApiError('Enter a valid activity timestamp.', {
            status: 422,
            code: 'VALIDATION_FAILED',
            fields: {
                performed_at: ['Enter a valid calendar date and time.'],
            },
            isUncertain: false,
        });
    }

    const effectiveNowMs = Math.max(Date.now(), Date.parse(MOCK_NOW_ISO));
    if (performedMs > effectiveNowMs + 60_000) {
        throw new MockHabitApiError(
            'Activity cannot be logged in the future.',
            {
                status: 422,
                code: 'FUTURE_ACTIVITY',
                fields: {
                    performed_at: [
                        'Activity cannot be performed in the future.',
                    ],
                },
                isUncertain: false,
            },
        );
    }

    const sortedStatus = [...record.statusHistory].sort(
        (a, b) => Date.parse(a.effective_at) - Date.parse(b.effective_at),
    );
    const startAtIso =
        sortedStatus[0]?.effective_at ??
        record.habit.current_target.effective_from;
    if (performedMs < Date.parse(startAtIso)) {
        throw new MockHabitApiError(
            'This date precedes when the habit started.',
            {
                status: 422,
                code: 'ACTIVITY_BEFORE_HABIT_START',
                fields: {
                    performed_at: ['Activity cannot precede the habit start.'],
                },
                isUncertain: false,
            },
        );
    }

    let statusAtInstant: 'active' | 'archived' = 'active';
    for (const event of sortedStatus) {
        if (Date.parse(event.effective_at) <= performedMs) {
            statusAtInstant = event.status;
        }
    }
    if (statusAtInstant !== 'active') {
        throw new MockHabitApiError('This habit was archived at that time.', {
            status: 422,
            code: 'ACTIVITY_DURING_ARCHIVAL',
            fields: {
                performed_at: [
                    'Activity cannot fall inside an archived interval.',
                ],
            },
            isUncertain: false,
        });
    }

    const amountValidation = validateTargetAmountString(
        payload.amount,
        record.habit.allows_decimal,
    );
    if (!amountValidation.ok) {
        throw new MockHabitApiError(amountValidation.message, {
            status: 422,
            code: 'INVALID_AMOUNT_PRECISION',
            fields: {
                amount: [amountValidation.message],
            },
            isUncertain: false,
        });
    }

    const normalizedAmount = amountValidation.normalized;
    const entryId = ++nextEntryId;
    const normalizedNote =
        typeof payload.note === 'string' && payload.note.trim().length > 0
            ? payload.note.trim()
            : null;

    const entryRecord: EntryHistoryItem = {
        id: entryId,
        habit_id: habitId,
        habit_name: record.habit.name,
        unit: record.habit.unit,
        amount: normalizedAmount,
        performed_at: new Date(performedMs).toISOString(),
        note: normalizedNote,
        version: 1,
        created_at: MOCK_NOW_ISO,
        updated_at: MOCK_NOW_ISO,
    };

    record.entries.unshift(entryRecord);
    record.habit.unit_locked = true;
    record.habit.version += 1;
    record.summary.unit_locked = true;
    record.summary.version = record.habit.version;

    record.lifetime_amount = addDecimalStrings(
        record.lifetime_amount,
        normalizedAmount,
    );
    record.metrics.total_amount = addDecimalStrings(
        record.metrics.total_amount,
        normalizedAmount,
    );
    record.metrics.total_entries += 1;

    const currentPeriod = record.summary.period;
    const isInsideCurrentPeriod =
        currentPeriod !== null &&
        performedMs >= Date.parse(currentPeriod.starts_at) &&
        performedMs < Date.parse(currentPeriod.ends_at);

    if (isInsideCurrentPeriod && record.summary.progress) {
        const previousStatus = record.summary.progress.status;
        const nextAmount = addDecimalStrings(
            record.summary.progress.amount,
            normalizedAmount,
        );
        const targetAmount = record.summary.progress.target;
        const nextRemaining = subtractDecimalStringsNonNegative(
            targetAmount,
            nextAmount,
        );
        const nextPct = computeProgressPercentage(nextAmount, targetAmount);
        const nextStatus = computeProgressStatus(nextAmount, targetAmount);

        record.summary.progress = {
            amount: nextAmount,
            target: targetAmount,
            remaining: nextRemaining,
            percentage: nextPct,
            status: nextStatus,
        };

        const matchingPeriod = record.periods.find(
            (p) => p.starts_at === currentPeriod.starts_at,
        );
        if (matchingPeriod) {
            matchingPeriod.amount = nextAmount;
            matchingPeriod.percentage = nextPct;
        } else {
            record.periods.unshift({
                period: currentPeriod.type,
                starts_at: currentPeriod.starts_at,
                ends_at: currentPeriod.ends_at,
                eligible: currentPeriod.eligible,
                state: currentPeriod.state,
                ineligibility_reasons: [...record.ineligibilityReasons],
                amount: nextAmount,
                target: targetAmount,
                percentage: nextPct,
            });
        }

        if (record.summary.streaks && currentPeriod.eligible) {
            const streaks = record.summary.streaks;
            if (previousStatus === 'not_started') {
                streaks.streak += 1;
                streaks.state = 'secured';
                streaks.provisional = true;
            }
            if (
                (nextStatus === 'completed' || nextStatus === 'exceeded') &&
                previousStatus !== 'completed' &&
                previousStatus !== 'exceeded'
            ) {
                streaks.perfect_streak += 1;
                streaks.perfect_state = 'secured';
                streaks.provisional = true;
            }
            record.streaks.current = structuredClone(streaks);
        }
    } else {
        const matchingHistorical = record.periods.find(
            (p) =>
                performedMs >= Date.parse(p.starts_at) &&
                performedMs < Date.parse(p.ends_at),
        );
        if (matchingHistorical) {
            matchingHistorical.amount = addDecimalStrings(
                matchingHistorical.amount,
                normalizedAmount,
            );
            const historicalTarget =
                findHistoricalTargetForInstant(record, performedMs)?.amount ??
                matchingHistorical.target;
            matchingHistorical.percentage = computeProgressPercentage(
                matchingHistorical.amount,
                historicalTarget,
            );
        }
    }

    processedEntryIdempotencyKeys.set(idempotencyKey, {
        payloadHash: payloadFingerprint,
        habitId,
        entryId,
    });

    if (simulateOutcome === 'post_save_refresh_error') {
        pendingDashboardRefreshFailure = true;
    }

    const entryResponse: Entry = {
        id: entryRecord.id,
        habit_id: entryRecord.habit_id,
        amount: formatScaledDecimal(
            parseNonNegativeDecimalToScaled(entryRecord.amount) ?? 0n,
        ),
        performed_at: entryRecord.performed_at,
        note: entryRecord.note,
        version: entryRecord.version,
        created_at: entryRecord.created_at,
        updated_at: entryRecord.updated_at,
    };

    return {
        data: {
            entry: structuredClone(entryResponse),
            habit_summary: structuredClone(record.summary),
        },
        meta: {
            idempotency_replayed: simulateOutcome === 'idempotency_replay',
            calculated_at: MOCK_NOW_ISO,
        },
    };
}

function findEntryRecordById(entryId: number): {
    record: MockHabitRecord;
    entryIndex: number;
    entry: EntryHistoryItem;
} | null {
    for (const record of mockStore) {
        const idx = record.entries.findIndex((item) => item.id === entryId);
        if (idx !== -1) {
            return { record, entryIndex: idx, entry: record.entries[idx]! };
        }
    }
    return null;
}

function recalculateMockHabitPerformanceFromEntries(
    record: MockHabitRecord,
): void {
    // Recalculate current period & recorded periods coherently from current entries
    const currentPeriod = record.summary.period;
    if (currentPeriod && record.summary.progress) {
        const startMs = Date.parse(currentPeriod.starts_at);
        const endMs = Date.parse(currentPeriod.ends_at);
        let periodSum = '0';
        for (const item of record.entries) {
            const ms = Date.parse(item.performed_at);
            if (ms >= startMs && ms < endMs) {
                periodSum = addDecimalStrings(periodSum, item.amount);
            }
        }
        const targetAmount = record.summary.progress.target;
        const remaining = subtractDecimalStringsNonNegative(
            targetAmount,
            periodSum,
        );
        const percentage = computeProgressPercentage(periodSum, targetAmount);
        const status = computeProgressStatus(periodSum, targetAmount);

        record.summary.progress = {
            amount: periodSum,
            target: targetAmount,
            remaining,
            percentage,
            status,
        };

        const activePeriodRow = record.periods.find(
            (p) => p.starts_at === currentPeriod.starts_at,
        );
        if (activePeriodRow) {
            activePeriodRow.amount = periodSum;
            activePeriodRow.percentage = percentage;
        }
    }

    for (const periodRow of record.periods) {
        if (currentPeriod && periodRow.starts_at === currentPeriod.starts_at) {
            continue;
        }
        const startMs = Date.parse(periodRow.starts_at);
        const endMs = Date.parse(periodRow.ends_at);
        const hasEntriesInside = record.entries.some((item) => {
            const ms = Date.parse(item.performed_at);
            return ms >= startMs && ms < endMs;
        });
        if (hasEntriesInside || periodRow.starts_at >= '2026-12-01T00:00:00Z') {
            let sum = '0';
            for (const item of record.entries) {
                const ms = Date.parse(item.performed_at);
                if (ms >= startMs && ms < endMs) {
                    sum = addDecimalStrings(sum, item.amount);
                }
            }
            periodRow.amount = sum;
            periodRow.percentage = computeProgressPercentage(
                sum,
                periodRow.target,
            );
        }
    }
}

export async function fetchMockEntryDetails(
    entryId: number,
): Promise<EntryDetailsResult> {
    const found = findEntryRecordById(entryId);
    if (!found) {
        throw new MockHabitApiError('This activity could not be found.', {
            status: 404,
            code: 'RESOURCE_NOT_FOUND',
            isUncertain: false,
        });
    }

    const { entry } = found;
    const entryDto: Entry = {
        id: entry.id,
        habit_id: entry.habit_id,
        amount: entry.amount,
        performed_at: entry.performed_at,
        note: entry.note,
        version: entry.version,
        created_at: entry.created_at,
        updated_at: entry.updated_at,
    };

    return {
        entry: structuredClone(entryDto),
        etag: `"entry-${entry.id}-v${entry.version}"`,
        meta: {
            calculated_at: MOCK_NOW_ISO,
            timezone: MOCK_TIMEZONE,
        },
    };
}

export async function updateMockEntry(
    entryId: number,
    payload: EntryUpdatePayload,
    simulateOutcome?: EntryEditDevOutcome,
): Promise<EntryMutationResponse> {
    if (simulateOutcome === 'uncertain_network') {
        throw new MockHabitApiError(
            'We couldn’t reach the server. Your activity edit may or may not have saved.',
            { status: null, code: 'NETWORK_ERROR', isUncertain: true },
        );
    }
    if (simulateOutcome === 'uncertain_server') {
        throw new MockHabitApiError(
            'The server timed out while updating your activity.',
            { status: 503, code: 'SERVICE_UNAVAILABLE', isUncertain: true },
        );
    }
    if (simulateOutcome === 'rate_limited') {
        throw new MockHabitApiError(
            'Too many edit requests right now. Wait a moment and try again.',
            { status: 429, code: 'RATE_LIMITED', isUncertain: false },
        );
    }
    if (simulateOutcome === 'habit_archived') {
        throw new MockHabitApiError(
            'Restore this habit before changing its entries.',
            { status: 409, code: 'HABIT_ARCHIVED', isUncertain: false },
        );
    }
    if (simulateOutcome === 'validation_precision') {
        throw new MockHabitApiError('Please check the entered quantity.', {
            status: 422,
            code: 'INVALID_AMOUNT_PRECISION',
            fields: {
                amount: ['This measurement unit requires a whole number.'],
            },
            isUncertain: false,
        });
    }
    if (simulateOutcome === 'future_activity') {
        throw new MockHabitApiError(
            'Activity cannot be performed in the future.',
            {
                status: 422,
                code: 'FUTURE_ACTIVITY',
                fields: {
                    performed_at: [
                        'Activity cannot be performed in the future.',
                    ],
                },
                isUncertain: false,
            },
        );
    }
    if (simulateOutcome === 'before_habit_start') {
        throw new MockHabitApiError(
            'Activity cannot precede the habit start.',
            {
                status: 422,
                code: 'ACTIVITY_BEFORE_HABIT_START',
                fields: {
                    performed_at: ['Activity cannot precede the habit start.'],
                },
                isUncertain: false,
            },
        );
    }
    if (simulateOutcome === 'during_archival') {
        throw new MockHabitApiError(
            'Activity cannot fall inside an archived interval.',
            {
                status: 422,
                code: 'ACTIVITY_DURING_ARCHIVAL',
                fields: {
                    performed_at: [
                        'Activity cannot fall inside an archived interval.',
                    ],
                },
                isUncertain: false,
            },
        );
    }

    const found = findEntryRecordById(entryId);
    if (!found) {
        throw new MockHabitApiError('This activity could not be found.', {
            status: 404,
            code: 'RESOURCE_NOT_FOUND',
            isUncertain: false,
        });
    }

    const { record, entry } = found;
    if (record.habit.status !== 'active') {
        throw new MockHabitApiError(
            'Restore this habit before changing its entries.',
            { status: 409, code: 'HABIT_ARCHIVED', isUncertain: false },
        );
    }

    if (
        simulateOutcome === 'version_conflict' ||
        entry.version !== payload.version
    ) {
        if (simulateOutcome === 'version_conflict') {
            entry.version += 1;
            entry.updated_at = '2026-12-09T14:29:00Z';
        }
        throw new MockHabitApiError(
            'The entry changed. Reload it and try again.',
            { status: 409, code: 'VERSION_CONFLICT', isUncertain: false },
        );
    }

    let changed = false;
    const prevAmount = entry.amount;

    if (payload.amount !== undefined) {
        const validation = validateTargetAmountString(
            payload.amount,
            record.habit.allows_decimal,
        );
        if (!validation.ok) {
            throw new MockHabitApiError(validation.message, {
                status: 422,
                code: 'INVALID_AMOUNT_PRECISION',
                fields: { amount: [validation.message] },
                isUncertain: false,
            });
        }
        const formatted = formatScaledDecimal(
            parseNonNegativeDecimalToScaled(validation.normalized) ?? 0n,
        );
        if (formatted !== entry.amount) {
            entry.amount = formatted;
            changed = true;
        }
    }

    if (payload.performed_at !== undefined) {
        const performedMs = Date.parse(payload.performed_at);
        if (!Number.isFinite(performedMs)) {
            throw new MockHabitApiError('Enter a valid activity timestamp.', {
                status: 422,
                code: 'VALIDATION_FAILED',
                fields: {
                    performed_at: ['Enter a valid calendar date and time.'],
                },
                isUncertain: false,
            });
        }
        const effectiveNowMs = Math.max(Date.now(), Date.parse(MOCK_NOW_ISO));
        if (performedMs > effectiveNowMs + 60_000) {
            throw new MockHabitApiError(
                'Activity cannot be performed in the future.',
                {
                    status: 422,
                    code: 'FUTURE_ACTIVITY',
                    fields: {
                        performed_at: [
                            'Activity cannot be performed in the future.',
                        ],
                    },
                    isUncertain: false,
                },
            );
        }
        const sortedStatus = [...record.statusHistory].sort(
            (a, b) => Date.parse(a.effective_at) - Date.parse(b.effective_at),
        );
        const startAtIso =
            sortedStatus[0]?.effective_at ??
            record.habit.current_target.effective_from;
        if (performedMs < Date.parse(startAtIso)) {
            throw new MockHabitApiError(
                'Activity cannot precede the habit start.',
                {
                    status: 422,
                    code: 'ACTIVITY_BEFORE_HABIT_START',
                    fields: {
                        performed_at: [
                            'Activity cannot precede the habit start.',
                        ],
                    },
                    isUncertain: false,
                },
            );
        }
        let statusAtInstant: 'active' | 'archived' = 'active';
        for (const event of sortedStatus) {
            if (Date.parse(event.effective_at) <= performedMs) {
                statusAtInstant = event.status;
            }
        }
        if (statusAtInstant !== 'active') {
            throw new MockHabitApiError(
                'Activity cannot fall inside an archived interval.',
                {
                    status: 422,
                    code: 'ACTIVITY_DURING_ARCHIVAL',
                    fields: {
                        performed_at: [
                            'Activity cannot fall inside an archived interval.',
                        ],
                    },
                    isUncertain: false,
                },
            );
        }
        const isoNormalized = new Date(performedMs).toISOString();
        if (isoNormalized !== entry.performed_at) {
            entry.performed_at = isoNormalized;
            changed = true;
        }
    }

    if (payload.note !== undefined) {
        const nextNote =
            typeof payload.note === 'string' && payload.note.trim().length > 0
                ? payload.note.trim()
                : null;
        if (nextNote !== entry.note) {
            entry.note = nextNote;
            changed = true;
        }
    }

    if (changed) {
        entry.version += 1;
        entry.updated_at = new Date().toISOString();

        const prevScaled = parseNonNegativeDecimalToScaled(prevAmount) ?? 0n;
        const nextScaled = parseNonNegativeDecimalToScaled(entry.amount) ?? 0n;
        const currentLifetime =
            parseNonNegativeDecimalToScaled(record.lifetime_amount) ?? 0n;
        const adjustedLifetime = currentLifetime - prevScaled + nextScaled;
        record.lifetime_amount = formatScaledDecimal(
            adjustedLifetime > 0n ? adjustedLifetime : 0n,
        );
        record.metrics.total_amount = record.lifetime_amount;

        recalculateMockHabitPerformanceFromEntries(record);
    }

    if (simulateOutcome === 'post_save_refresh_error') {
        pendingHistoryRefreshFailure = true;
        pendingDashboardRefreshFailure = true;
    }

    const entryResponse: Entry = {
        id: entry.id,
        habit_id: entry.habit_id,
        amount: entry.amount,
        performed_at: entry.performed_at,
        note: entry.note,
        version: entry.version,
        created_at: entry.created_at,
        updated_at: entry.updated_at,
    };

    return {
        data: {
            entry: structuredClone(entryResponse),
            habit_summary: structuredClone(record.summary),
        },
        meta: { calculated_at: MOCK_NOW_ISO },
    };
}

export async function deleteMockEntry(
    entryId: number,
    ifMatch: string,
    simulateOutcome?: EntryDeleteDevOutcome,
): Promise<EntryDeleteResponse> {
    if (simulateOutcome === 'uncertain_network') {
        throw new MockHabitApiError(
            'We couldn’t reach the server. Please check whether this entry is still present.',
            { status: null, code: 'NETWORK_ERROR', isUncertain: true },
        );
    }
    if (simulateOutcome === 'uncertain_server') {
        throw new MockHabitApiError(
            'The server timed out before confirming deletion.',
            { status: 503, code: 'SERVICE_UNAVAILABLE', isUncertain: true },
        );
    }
    if (simulateOutcome === 'forbidden') {
        throw new MockHabitApiError(
            'You do not have permission to delete this activity.',
            { status: 403, code: 'FORBIDDEN', isUncertain: false },
        );
    }
    if (simulateOutcome === 'rate_limited') {
        throw new MockHabitApiError(
            'Too many delete requests right now. Wait a moment and try again.',
            { status: 429, code: 'RATE_LIMITED', isUncertain: false },
        );
    }
    if (simulateOutcome === 'already_deleted') {
        throw new MockHabitApiError('This activity could not be found.', {
            status: 404,
            code: 'RESOURCE_NOT_FOUND',
            isUncertain: false,
        });
    }
    if (simulateOutcome === 'habit_archived') {
        throw new MockHabitApiError(
            'Restore this habit before changing its entries.',
            { status: 409, code: 'HABIT_ARCHIVED', isUncertain: false },
        );
    }
    if (simulateOutcome === 'missing_precondition' || !ifMatch.trim()) {
        throw new MockHabitApiError('The entry ETag is required in If-Match.', {
            status: 428,
            code: 'VERSION_REQUIRED',
            isUncertain: false,
        });
    }

    const found = findEntryRecordById(entryId);
    if (!found) {
        throw new MockHabitApiError('This activity could not be found.', {
            status: 404,
            code: 'RESOURCE_NOT_FOUND',
            isUncertain: false,
        });
    }

    const { record, entryIndex, entry } = found;
    if (record.habit.status !== 'active') {
        throw new MockHabitApiError(
            'Restore this habit before changing its entries.',
            { status: 409, code: 'HABIT_ARCHIVED', isUncertain: false },
        );
    }

    const expectedTag = `"entry-${entry.id}-v${entry.version}"`;
    if (
        simulateOutcome === 'precondition_failed' ||
        ifMatch.trim() !== expectedTag
    ) {
        if (simulateOutcome === 'precondition_failed') {
            entry.version += 1;
            entry.updated_at = '2026-12-09T14:29:00Z';
        }
        throw new MockHabitApiError(
            'The entry changed. Retrieve its current ETag and try again.',
            { status: 412, code: 'PRECONDITION_FAILED', isUncertain: false },
        );
    }

    // Hard deletion: remove entry permanently while keeping unit_locked permanently true!
    record.entries.splice(entryIndex, 1);
    record.lifetime_amount = subtractDecimalStringsNonNegative(
        record.lifetime_amount,
        entry.amount,
    );
    record.metrics.total_amount = record.lifetime_amount;
    record.metrics.total_entries = Math.max(
        0,
        record.metrics.total_entries - 1,
    );

    // Explicitly preserve unit_locked = true (BR: deleting entries never unlocks measurement unit)
    record.habit.unit_locked = true;
    record.summary.unit_locked = true;

    recalculateMockHabitPerformanceFromEntries(record);

    if (simulateOutcome === 'post_save_refresh_error') {
        pendingHistoryRefreshFailure = true;
        pendingDashboardRefreshFailure = true;
    }

    return {
        data: {
            deleted_entry_id: entry.id,
            habit_summary: structuredClone(record.summary),
        },
        meta: { calculated_at: MOCK_NOW_ISO },
    };
}

export interface MockAnalyticsHabitSnapshot {
    habit: Habit;
    summary: HabitSummary;
    streaks: HabitDetails['streaks'];
    lifetime_amount: string;
    metrics: HabitMetrics;
    statusHistory: HabitStatusEvent[];
    periods: Period[];
    entries: EntryHistoryItem[];
}

export function getMockAnalyticsSnapshot(): {
    nowIso: string;
    timezone: string;
    records: MockAnalyticsHabitSnapshot[];
} {
    return {
        nowIso: MOCK_NOW_ISO,
        timezone: MOCK_TIMEZONE,
        records: mockStore.map((record) => ({
            habit: structuredClone(record.habit),
            summary: structuredClone(record.summary),
            streaks: structuredClone(record.streaks),
            lifetime_amount: record.lifetime_amount,
            metrics: structuredClone(record.metrics),
            statusHistory: structuredClone(record.statusHistory),
            periods: structuredClone(record.periods),
            entries: structuredClone(record.entries),
        })),
    };
}
