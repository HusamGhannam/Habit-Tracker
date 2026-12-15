import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router';
import type {
    HistoryDatePreset,
    HistoryFiltersState,
    HistorySortOrder,
    HistoryViewMode,
} from '@/features/history/types/history.types';
import {
    addDaysToDateKey,
    getMonthStartDateKey,
    getTrackingDateKey,
    validateLocalDateRange,
} from '@/lib/format/dates';

const VALID_VIEWS = new Set<HistoryViewMode>(['activities', 'periods']);
const VALID_PRESETS = new Set<HistoryDatePreset>([
    'all',
    'today',
    '7d',
    '30d',
    'month',
    'custom',
]);
const VALID_SORTS = new Set<HistorySortOrder>(['newest', 'oldest']);

export function getReferenceNowIso(): string {
    return import.meta.env.DEV
        ? '2026-12-09T14:30:00Z'
        : new Date().toISOString();
}

export function resolvePresetDateRange(
    preset: HistoryDatePreset,
    from: string,
    to: string,
    timezone: string,
): { from: string | undefined; to: string | undefined } {
    if (preset === 'all') {
        return { from: undefined, to: undefined };
    }
    if (preset === 'custom') {
        const rangeErr = validateLocalDateRange(from, to);
        if (rangeErr || !from || !to) {
            return { from: undefined, to: undefined };
        }
        return { from, to };
    }

    const todayKey = getTrackingDateKey(getReferenceNowIso(), timezone);
    switch (preset) {
        case 'today':
            return { from: todayKey, to: todayKey };
        case '7d':
            return { from: addDaysToDateKey(todayKey, -6), to: todayKey };
        case '30d':
            return { from: addDaysToDateKey(todayKey, -29), to: todayKey };
        case 'month':
            return { from: getMonthStartDateKey(todayKey), to: todayKey };
    }
}

export function useHistoryFilters(timezone: string) {
    const [searchParams, setSearchParams] = useSearchParams();

    const filters: HistoryFiltersState = useMemo(() => {
        const rawView = searchParams.get('view');
        const view: HistoryViewMode =
            rawView && VALID_VIEWS.has(rawView as HistoryViewMode)
                ? (rawView as HistoryViewMode)
                : 'activities';

        const rawHabitId = searchParams.get('habit_id');
        let habitId: number | null = null;
        if (rawHabitId) {
            const parsed = Number.parseInt(rawHabitId, 10);
            if (
                Number.isInteger(parsed) &&
                parsed > 0 &&
                String(parsed) === rawHabitId.trim()
            ) {
                habitId = parsed;
            }
        }

        const rawFrom = searchParams.get('from') ?? '';
        const rawTo = searchParams.get('to') ?? '';
        const rawPreset = searchParams.get('preset');

        let preset: HistoryDatePreset = 'all';
        if (rawPreset && VALID_PRESETS.has(rawPreset as HistoryDatePreset)) {
            preset = rawPreset as HistoryDatePreset;
        } else if (rawFrom || rawTo) {
            preset = 'custom';
        }

        const rawArchived = searchParams.get('archived');
        const includeArchived = rawArchived !== 'false';

        const rawSort = searchParams.get('sort');
        const sort: HistorySortOrder =
            rawSort && VALID_SORTS.has(rawSort as HistorySortOrder)
                ? (rawSort as HistorySortOrder)
                : 'newest';

        return {
            view,
            habitId,
            preset,
            from: rawFrom,
            to: rawTo,
            includeArchived,
            sort,
        };
    }, [searchParams]);

    const resolvedRange = useMemo(
        () =>
            resolvePresetDateRange(
                filters.preset,
                filters.from,
                filters.to,
                timezone,
            ),
        [filters.preset, filters.from, filters.to, timezone],
    );

    const activeFilterCount = useMemo(() => {
        let count = 0;
        if (filters.habitId !== null) count += 1;
        if (filters.preset !== 'all') count += 1;
        if (!filters.includeArchived) count += 1;
        if (filters.sort !== 'newest') count += 1;
        return count;
    }, [filters]);

    const updateFilters = useCallback(
        (patch: Partial<HistoryFiltersState>) => {
            setSearchParams((prev) => {
                const next = new URLSearchParams(prev);

                const merged: HistoryFiltersState = {
                    ...filters,
                    ...patch,
                };

                if (merged.view === 'activities') {
                    next.delete('view');
                } else {
                    next.set('view', merged.view);
                }

                if (merged.habitId !== null && merged.habitId > 0) {
                    next.set('habit_id', String(merged.habitId));
                } else {
                    next.delete('habit_id');
                }

                if (merged.preset === 'all') {
                    next.delete('preset');
                    next.delete('from');
                    next.delete('to');
                } else if (merged.preset === 'custom') {
                    next.set('preset', 'custom');
                    if (merged.from) next.set('from', merged.from);
                    else next.delete('from');
                    if (merged.to) next.set('to', merged.to);
                    else next.delete('to');
                } else {
                    next.set('preset', merged.preset);
                    next.delete('from');
                    next.delete('to');
                }

                if (merged.includeArchived) {
                    next.delete('archived');
                } else {
                    next.set('archived', 'false');
                }

                if (merged.sort === 'newest') {
                    next.delete('sort');
                } else {
                    next.set('sort', merged.sort);
                }

                return next;
            });
        },
        [filters, setSearchParams],
    );

    const clearFilters = useCallback(() => {
        setSearchParams((prev) => {
            const next = new URLSearchParams(prev);
            next.delete('habit_id');
            next.delete('preset');
            next.delete('from');
            next.delete('to');
            next.delete('archived');
            next.delete('sort');
            return next;
        });
    }, [setSearchParams]);

    return {
        filters,
        resolvedRange,
        activeFilterCount,
        updateFilters,
        clearFilters,
    };
}
