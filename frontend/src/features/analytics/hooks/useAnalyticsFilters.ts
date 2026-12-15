import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router';
import { getDefaultTrendBucketForRange } from '@/features/analytics/lib/analyticsFormatting';
import type {
    AnalyticsFilterParams,
    AnalyticsFiltersState,
    AnalyticsHeatmapMode,
    AnalyticsRangePreset,
    AnalyticsTrendBucket,
} from '@/features/analytics/types/analytics.types';
import { validateLocalDateRange } from '@/lib/format/dates';

const VALID_RANGES = new Set<AnalyticsRangePreset>([
    'last_7_days',
    'last_30_days',
    'last_90_days',
    'this_month',
    'this_year',
    'all_time',
    'custom',
]);

const VALID_BUCKETS = new Set<AnalyticsTrendBucket>(['day', 'week', 'month']);
const VALID_MODES = new Set<AnalyticsHeatmapMode>(['activity', 'performance']);

export interface UseAnalyticsFiltersOptions {
    defaultRange?: AnalyticsRangePreset;
    lockedHabitId?: number | null;
}

export function useAnalyticsFilters({
    defaultRange = 'last_30_days',
    lockedHabitId = null,
}: UseAnalyticsFiltersOptions = {}) {
    const [searchParams, setSearchParams] = useSearchParams();
    const isIndividual = lockedHabitId !== null && lockedHabitId > 0;

    const filters: AnalyticsFiltersState = useMemo(() => {
        const rawRange = searchParams.get('range');
        const rawFrom = (searchParams.get('from') ?? '').trim();
        const rawTo = (searchParams.get('to') ?? '').trim();

        let range: AnalyticsRangePreset = defaultRange;
        if (rawRange && VALID_RANGES.has(rawRange as AnalyticsRangePreset)) {
            range = rawRange as AnalyticsRangePreset;
        } else if (rawFrom || rawTo) {
            range = 'custom';
        }

        const customValid =
            range !== 'custom' ||
            (Boolean(rawFrom) &&
                Boolean(rawTo) &&
                validateLocalDateRange(rawFrom, rawTo) === null);

        const effectiveRange: AnalyticsRangePreset =
            range === 'custom' && !customValid ? defaultRange : range;

        let habitId: number | null = isIndividual ? lockedHabitId : null;
        if (!isIndividual) {
            const rawHabitId = searchParams.get('habit_id');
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
        }

        const includeArchived = isIndividual
            ? true
            : searchParams.get('archived') !== 'false';

        const rawBucket = searchParams.get('bucket');
        const bucket: AnalyticsTrendBucket =
            rawBucket && VALID_BUCKETS.has(rawBucket as AnalyticsTrendBucket)
                ? (rawBucket as AnalyticsTrendBucket)
                : getDefaultTrendBucketForRange(effectiveRange);

        const rawMode = searchParams.get('mode');
        let mode: AnalyticsHeatmapMode = isIndividual
            ? 'performance'
            : 'activity';
        if (rawMode && VALID_MODES.has(rawMode as AnalyticsHeatmapMode)) {
            mode = rawMode as AnalyticsHeatmapMode;
        }
        if (mode === 'performance' && habitId === null) {
            mode = 'activity';
        }

        return {
            range: effectiveRange,
            from: effectiveRange === 'custom' ? rawFrom : '',
            to: effectiveRange === 'custom' ? rawTo : '',
            habitId,
            includeArchived,
            bucket,
            mode,
        };
    }, [searchParams, defaultRange, isIndividual, lockedHabitId]);

    const apiFilterParams: AnalyticsFilterParams = useMemo(
        () => ({
            range: filters.range,
            ...(filters.range === 'custom'
                ? { from: filters.from, to: filters.to }
                : {}),
            include_archived: filters.includeArchived,
            ...(filters.habitId !== null ? { habit_id: filters.habitId } : {}),
        }),
        [filters],
    );

    const setRangePreset = useCallback(
        (preset: Exclude<AnalyticsRangePreset, 'custom'>) => {
            setSearchParams((prev) => {
                const next = new URLSearchParams(prev);
                if (preset === defaultRange) {
                    next.delete('range');
                } else {
                    next.set('range', preset);
                }
                next.delete('from');
                next.delete('to');
                // Reset bucket to sensible default for newly chosen range
                next.delete('bucket');
                return next;
            });
        },
        [defaultRange, setSearchParams],
    );

    const applyCustomRange = useCallback(
        (from: string, to: string) => {
            setSearchParams((prev) => {
                const next = new URLSearchParams(prev);
                next.set('range', 'custom');
                next.set('from', from.trim());
                next.set('to', to.trim());
                next.delete('bucket');
                return next;
            });
        },
        [setSearchParams],
    );

    const setHabitId = useCallback(
        (habitId: number | null) => {
            if (isIndividual) return;
            setSearchParams((prev) => {
                const next = new URLSearchParams(prev);
                if (habitId !== null && habitId > 0) {
                    next.set('habit_id', String(habitId));
                } else {
                    next.delete('habit_id');
                    if (next.get('mode') === 'performance') {
                        next.delete('mode');
                    }
                }
                return next;
            });
        },
        [isIndividual, setSearchParams],
    );

    const setIncludeArchived = useCallback(
        (includeArchived: boolean) => {
            if (isIndividual) return;
            setSearchParams((prev) => {
                const next = new URLSearchParams(prev);
                if (includeArchived) {
                    next.delete('archived');
                } else {
                    next.set('archived', 'false');
                }
                return next;
            });
        },
        [isIndividual, setSearchParams],
    );

    const setBucket = useCallback(
        (bucket: AnalyticsTrendBucket) => {
            setSearchParams((prev) => {
                const next = new URLSearchParams(prev);
                next.set('bucket', bucket);
                return next;
            });
        },
        [setSearchParams],
    );

    const setHeatmapMode = useCallback(
        (mode: AnalyticsHeatmapMode) => {
            setSearchParams((prev) => {
                const next = new URLSearchParams(prev);
                if (mode === 'performance' && filters.habitId === null) {
                    next.set('mode', 'activity');
                } else {
                    next.set('mode', mode);
                }
                return next;
            });
        },
        [filters.habitId, setSearchParams],
    );

    const resetFilters = useCallback(() => {
        setSearchParams(() => new URLSearchParams());
    }, [setSearchParams]);

    const hasCustomFilters = useMemo(
        () =>
            filters.range !== defaultRange ||
            (!isIndividual && filters.habitId !== null) ||
            (!isIndividual && !filters.includeArchived),
        [filters, defaultRange, isIndividual],
    );

    return {
        filters,
        apiFilterParams,
        hasCustomFilters,
        setRangePreset,
        applyCustomRange,
        setHabitId,
        setIncludeArchived,
        setBucket,
        setHeatmapMode,
        resetFilters,
    };
}
