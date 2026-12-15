import { useMemo } from 'react';
import type {
    HabitDetailsDevScenario,
    Period,
} from '@/features/habits/types/habit.types';
import { useHabitPeriods } from '@/features/performance/hooks/useHabitPerformance';
import {
    addDaysToDateKey,
    getTrackingDateKey,
    validateLocalDateRange,
} from '@/lib/format/dates';
import { compareDecimalStrings } from '@/lib/measurement/units';

export interface UsePeriodHistoryOptions {
    habitId: number | null;
    from: string;
    to: string;
    timezone: string;
    enabled?: boolean;
    previewScenario?: HabitDetailsDevScenario;
}

export type PeriodProgressOutcome =
    'exceeded' | 'completed' | 'in_progress' | 'missed' | 'no_activity';

export function resolvePeriodOutcome(period: Period): PeriodProgressOutcome {
    const isZero = compareDecimalStrings(period.amount, '0') === 0;
    const metOrExceeded =
        period.percentage >= 100 ||
        compareDecimalStrings(period.amount, period.target) === 1 ||
        compareDecimalStrings(period.amount, period.target) === 0;

    if (
        period.percentage > 100 ||
        compareDecimalStrings(period.amount, period.target) === 1
    ) {
        return 'exceeded';
    }
    if (metOrExceeded) {
        return 'completed';
    }
    if (isZero) {
        return period.state === 'finished' ? 'missed' : 'no_activity';
    }
    return period.state === 'finished' ? 'missed' : 'in_progress';
}

export function formatPeriodOutcomeLabel(
    outcome: PeriodProgressOutcome,
): string {
    switch (outcome) {
        case 'exceeded':
            return 'Target exceeded';
        case 'completed':
            return 'Completed';
        case 'in_progress':
            return 'In progress';
        case 'missed':
            return 'Missed';
        case 'no_activity':
            return 'No activity';
    }
}

export function usePeriodHistory({
    habitId,
    from,
    to,
    timezone,
    enabled = true,
    previewScenario = 'default',
}: UsePeriodHistoryOptions) {
    const referenceNowIso = import.meta.env.DEV
        ? '2026-12-09T14:30:00Z'
        : new Date().toISOString();

    const { resolvedFrom, resolvedTo, rangeError } = useMemo(() => {
        const todayKey = getTrackingDateKey(referenceNowIso, timezone);
        const effectiveFrom = from.trim() || addDaysToDateKey(todayKey, -364);
        const effectiveTo = to.trim() || todayKey;
        const validationError = validateLocalDateRange(
            effectiveFrom,
            effectiveTo,
        );
        return {
            resolvedFrom: effectiveFrom,
            resolvedTo: effectiveTo,
            rangeError: validationError,
        };
    }, [from, to, referenceNowIso, timezone]);

    const canQuery =
        enabled &&
        habitId !== null &&
        habitId > 0 &&
        rangeError === null &&
        Boolean(resolvedFrom) &&
        Boolean(resolvedTo);

    const query = useHabitPeriods(habitId ?? 0, resolvedFrom, resolvedTo, {
        enabled: canQuery,
        previewScenario,
    });

    const periods = useMemo(
        () =>
            [...(query.data?.data ?? [])].sort(
                (a, b) => Date.parse(b.starts_at) - Date.parse(a.starts_at),
            ),
        [query.data],
    );

    return {
        periods,
        resolvedFrom,
        resolvedTo,
        rangeError,
        resolvedTimezone: query.data?.meta?.timezone ?? timezone,
        isLoading: canQuery && query.isLoading,
        isFetching: query.isFetching,
        isError: canQuery && query.isError,
        error: query.error,
        refetch: query.refetch,
    };
}
