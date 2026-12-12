import type {
    ActivityCell,
    AnalyticsBehaviorResponse,
    AnalyticsComparisonResponse,
    AnalyticsDevScenario,
    AnalyticsFilterParams,
    AnalyticsHabitResponse,
    AnalyticsHabitsResponse,
    AnalyticsHeatmapMode,
    AnalyticsHeatmapParams,
    AnalyticsHeatmapResponse,
    AnalyticsMeta,
    AnalyticsOverviewResponse,
    AnalyticsRangePreset,
    AnalyticsTrendBucket,
    AnalyticsTrendsParams,
    AnalyticsTrendsResponse,
    BehaviorBin,
    HabitMetrics,
    Metrics,
    PerformanceCell,
    TrendPoint,
} from '@/features/analytics/types/analytics.types';
import type {
    EntryHistoryItem,
    Period,
} from '@/features/habits/types/habit.types';
import {
    addDaysToDateKey,
    getMonthStartDateKey,
    getTrackingDateKey,
    validateLocalDateRange,
} from '@/lib/format/dates';
import {
    addDecimalStrings,
    compareDecimalStrings,
    formatScaledDecimal,
    parseNonNegativeDecimalToScaled,
} from '@/lib/measurement/units';
import {
    getMockAnalyticsSnapshot,
    MockHabitApiError,
    type MockAnalyticsHabitSnapshot,
} from '@/mocks/habitsMock';

const MAX_CHART_CELLS = 366;

interface ResolvedDateWindow {
    from: string;
    to: string;
    previous: { from: string; to: string } | null;
}

interface PeriodEvaluationTotals {
    eligible: number;
    participated: number;
    completed: number;
    normalizedSum: number;
}

function throwScenarioFailure(
    scenario: AnalyticsDevScenario | undefined,
): void {
    if (!scenario || scenario === 'default') return;

    if (scenario === 'error_network') {
        throw new MockHabitApiError(
            'We couldn’t load analytics right now. Check your connection and try again.',
            { status: null, code: 'NETWORK_ERROR', isUncertain: true },
        );
    }

    if (scenario === 'rate_limited_429') {
        throw new MockHabitApiError(
            'Analytics is temporarily busy. Wait a few seconds before refreshing.',
            { status: 429, code: 'RATE_LIMITED', isUncertain: false },
        );
    }
}

function parseDateKeyUtc(dateKey: string): Date {
    const [y = '2026', m = '1', d = '1'] = dateKey.split('-');
    return new Date(
        Date.UTC(
            Number.parseInt(y, 10),
            Number.parseInt(m, 10) - 1,
            Number.parseInt(d, 10),
        ),
    );
}

function formatUtcDateKey(date: Date): string {
    return `${String(date.getUTCFullYear()).padStart(4, '0')}-${String(date.getUTCMonth() + 1).padStart(2, '0')}-${String(date.getUTCDate()).padStart(2, '0')}`;
}

function diffDaysInclusive(from: string, to: string): number {
    const startMs = parseDateKeyUtc(from).getTime();
    const endMs = parseDateKeyUtc(to).getTime();
    return Math.max(1, Math.round((endMs - startMs) / 86_400_000) + 1);
}

function resolveAnalyticsDateWindow(
    params: AnalyticsFilterParams,
    records: readonly MockAnalyticsHabitSnapshot[],
    nowIso: string,
    timezone: string,
): ResolvedDateWindow {
    const preset: AnalyticsRangePreset = params.range ?? 'last_30_days';
    const todayKey = getTrackingDateKey(nowIso, timezone);

    if (preset === 'custom') {
        const from = (params.from ?? '').trim();
        const to = (params.to ?? '').trim();
        const err = validateLocalDateRange(from, to);
        if (err || !from || !to) {
            throw new MockHabitApiError(
                err ?? 'Select both a start date and an end date.',
                {
                    status: 422,
                    code: 'INVALID_DATE_RANGE',
                    fields: {
                        from: [err ?? 'Start date is required.'],
                    },
                    isUncertain: false,
                },
            );
        }
        const span = diffDaysInclusive(from, to);
        return {
            from,
            to,
            previous: {
                from: addDaysToDateKey(from, -span),
                to: addDaysToDateKey(from, -1),
            },
        };
    }

    if (preset === 'last_7_days') {
        return {
            from: addDaysToDateKey(todayKey, -6),
            to: todayKey,
            previous: {
                from: addDaysToDateKey(todayKey, -13),
                to: addDaysToDateKey(todayKey, -7),
            },
        };
    }

    if (preset === 'last_30_days') {
        return {
            from: addDaysToDateKey(todayKey, -29),
            to: todayKey,
            previous: {
                from: addDaysToDateKey(todayKey, -59),
                to: addDaysToDateKey(todayKey, -30),
            },
        };
    }

    if (preset === 'last_90_days') {
        return {
            from: addDaysToDateKey(todayKey, -89),
            to: todayKey,
            previous: {
                from: addDaysToDateKey(todayKey, -179),
                to: addDaysToDateKey(todayKey, -90),
            },
        };
    }

    if (preset === 'this_month') {
        const from = getMonthStartDateKey(todayKey);
        const todayUtc = parseDateKeyUtc(todayKey);
        const prevMonthStart = new Date(
            Date.UTC(todayUtc.getUTCFullYear(), todayUtc.getUTCMonth() - 1, 1),
        );
        const prevMonthLastDay = new Date(
            Date.UTC(todayUtc.getUTCFullYear(), todayUtc.getUTCMonth(), 0),
        );
        const clampedPrevEndDay = Math.min(
            todayUtc.getUTCDate(),
            prevMonthLastDay.getUTCDate(),
        );
        const prevEnd = new Date(
            Date.UTC(
                prevMonthStart.getUTCFullYear(),
                prevMonthStart.getUTCMonth(),
                clampedPrevEndDay,
            ),
        );

        return {
            from,
            to: todayKey,
            previous: {
                from: formatUtcDateKey(prevMonthStart),
                to: formatUtcDateKey(prevEnd),
            },
        };
    }

    if (preset === 'this_year') {
        const todayUtc = parseDateKeyUtc(todayKey);
        const year = todayUtc.getUTCFullYear();
        const prevYearStart = new Date(Date.UTC(year - 1, 0, 1));
        const prevFebLimit = new Date(
            Date.UTC(year - 1, todayUtc.getUTCMonth() + 1, 0),
        ).getUTCDate();
        const prevEnd = new Date(
            Date.UTC(
                year - 1,
                todayUtc.getUTCMonth(),
                Math.min(todayUtc.getUTCDate(), prevFebLimit),
            ),
        );

        return {
            from: `${String(year).padStart(4, '0')}-01-01`,
            to: todayKey,
            previous: {
                from: formatUtcDateKey(prevYearStart),
                to: formatUtcDateKey(prevEnd),
            },
        };
    }

    // all_time
    let earliestKey = todayKey;
    for (const record of records) {
        const startIso =
            record.statusHistory[0]?.effective_at ??
            record.habit.current_target.effective_from;
        const startKey = getTrackingDateKey(startIso, timezone);
        if (startKey < earliestKey) {
            earliestKey = startKey;
        }
        for (const entry of record.entries) {
            const entryKey = getTrackingDateKey(entry.performed_at, timezone);
            if (entryKey < earliestKey) {
                earliestKey = entryKey;
            }
        }
    }

    return {
        from: earliestKey,
        to: todayKey,
        previous: null,
    };
}

function selectTargetRecords(
    records: readonly MockAnalyticsHabitSnapshot[],
    params: {
        habitId?: number;
        includeArchived?: boolean;
        pathHabitId?: number;
    },
): MockAnalyticsHabitSnapshot[] {
    const includeArchived = params.includeArchived ?? true;
    const requestedHabitId = params.pathHabitId ?? params.habitId;

    if (requestedHabitId !== undefined) {
        const found = records.find(
            (item) => item.habit.id === requestedHabitId,
        );
        if (!found) {
            throw new MockHabitApiError('The requested habit was not found.', {
                status: 404,
                code: 'RESOURCE_NOT_FOUND',
                isUncertain: false,
            });
        }
        if (!includeArchived && found.habit.status === 'archived') {
            if (params.pathHabitId !== undefined) {
                throw new MockHabitApiError(
                    'The requested habit was not found.',
                    {
                        status: 404,
                        code: 'RESOURCE_NOT_FOUND',
                        isUncertain: false,
                    },
                );
            }
            return [];
        }
        return [found];
    }

    return records.filter(
        (item) => includeArchived || item.habit.status === 'active',
    );
}

function getPeriodLocalBounds(
    period: Period,
    timezone: string,
): { startKey: string; endKey: string } {
    const startMs = Date.parse(period.starts_at);
    const endMs = Date.parse(period.ends_at);
    const inclusiveEndIso = new Date(
        Math.max(startMs, endMs - 1),
    ).toISOString();
    return {
        startKey: getTrackingDateKey(period.starts_at, timezone),
        endKey: getTrackingDateKey(inclusiveEndIso, timezone),
    };
}

function accumulatePeriodEvaluation(
    totals: PeriodEvaluationTotals,
    period: Period,
): void {
    if (!period.eligible || period.state !== 'finished') {
        return;
    }
    totals.eligible += 1;
    const hasActivity = compareDecimalStrings(period.amount, '0') === 1;
    if (hasActivity) {
        totals.participated += 1;
    }
    const metOrExceeded =
        period.percentage >= 100 ||
        compareDecimalStrings(period.amount, period.target) === 1 ||
        compareDecimalStrings(period.amount, period.target) === 0;
    if (metOrExceeded) {
        totals.completed += 1;
    }
    totals.normalizedSum += Math.min(100, Math.max(0, period.percentage));
}

function roundRate(value: number): number {
    return Math.round(value * 100) / 100;
}

function computeRatesFromTotals(totals: PeriodEvaluationTotals): {
    participation_rate: number | null;
    completion_rate: number | null;
    average_normalized_progress: number | null;
} {
    if (totals.eligible <= 0) {
        return {
            participation_rate: null,
            completion_rate: null,
            average_normalized_progress: null,
        };
    }
    return {
        participation_rate: roundRate(
            (totals.participated / totals.eligible) * 100,
        ),
        completion_rate: roundRate((totals.completed / totals.eligible) * 100),
        average_normalized_progress: roundRate(
            totals.normalizedSum / totals.eligible,
        ),
    };
}

function computeEqualWeightRates(
    perHabitTotals: readonly PeriodEvaluationTotals[],
): {
    participation_rate: number | null;
    completion_rate: number | null;
    average_normalized_progress: number | null;
    habits_with_sufficient_data: number;
} {
    const sufficient = perHabitTotals.filter((item) => item.eligible > 0);
    if (sufficient.length === 0) {
        return {
            participation_rate: null,
            completion_rate: null,
            average_normalized_progress: null,
            habits_with_sufficient_data: 0,
        };
    }

    let participationSum = 0;
    let completionSum = 0;
    let normalizedSum = 0;

    for (const item of sufficient) {
        participationSum += (item.participated / item.eligible) * 100;
        completionSum += (item.completed / item.eligible) * 100;
        normalizedSum += item.normalizedSum / item.eligible;
    }

    return {
        participation_rate: roundRate(participationSum / sufficient.length),
        completion_rate: roundRate(completionSum / sufficient.length),
        average_normalized_progress: roundRate(
            normalizedSum / sufficient.length,
        ),
        habits_with_sufficient_data: sufficient.length,
    };
}

function filterEntriesInWindow(
    entries: readonly EntryHistoryItem[],
    from: string,
    to: string,
    timezone: string,
): EntryHistoryItem[] {
    return entries.filter((entry) => {
        const dayKey = getTrackingDateKey(entry.performed_at, timezone);
        return dayKey >= from && dayKey <= to;
    });
}

function sumEntryAmounts(entries: readonly EntryHistoryItem[]): string {
    let total = '0';
    for (const entry of entries) {
        total = addDecimalStrings(total, entry.amount);
    }
    const scaled = parseNonNegativeDecimalToScaled(total) ?? 0n;
    return formatScaledDecimal(scaled);
}

function computeHabitRangeMetrics(
    record: MockAnalyticsHabitSnapshot,
    from: string,
    to: string,
    timezone: string,
    rangePreset: AnalyticsRangePreset,
): { metrics: HabitMetrics; totals: PeriodEvaluationTotals } {
    const windowEntries = filterEntriesInWindow(
        record.entries,
        from,
        to,
        timezone,
    );

    if (rangePreset === 'all_time' && record.metrics.eligible_periods > 0) {
        const eligible = record.metrics.eligible_periods;
        const participated = record.metrics.participated_periods;
        const completed = record.metrics.completed_periods;
        const avgNorm = record.metrics.average_normalized_progress ?? 0;

        return {
            metrics: {
                habit_id: record.habit.id,
                unit: record.habit.unit,
                total_amount: record.metrics.total_amount,
                total_entries: record.metrics.total_entries,
                eligible_periods: eligible,
                participated_periods: participated,
                completed_periods: completed,
                participation_rate: record.metrics.participation_rate,
                completion_rate: record.metrics.completion_rate,
                average_normalized_progress:
                    record.metrics.average_normalized_progress,
            },
            totals: {
                eligible,
                participated,
                completed,
                normalizedSum: avgNorm * eligible,
            },
        };
    }

    const totals: PeriodEvaluationTotals = {
        eligible: 0,
        participated: 0,
        completed: 0,
        normalizedSum: 0,
    };

    for (const period of record.periods) {
        const bounds = getPeriodLocalBounds(period, timezone);
        if (bounds.startKey >= from && bounds.endKey <= to) {
            accumulatePeriodEvaluation(totals, period);
        }
    }

    const rates = computeRatesFromTotals(totals);

    return {
        metrics: {
            habit_id: record.habit.id,
            unit: record.habit.unit,
            total_amount: sumEntryAmounts(windowEntries),
            total_entries: windowEntries.length,
            eligible_periods: totals.eligible,
            participated_periods: totals.participated,
            completed_periods: totals.completed,
            ...rates,
        },
        totals,
    };
}

function computeOverviewFromRecords(
    records: readonly MockAnalyticsHabitSnapshot[],
    from: string,
    to: string,
    timezone: string,
    rangePreset: AnalyticsRangePreset,
    scenario: AnalyticsDevScenario | undefined,
): Metrics {
    if (scenario === 'empty') {
        return {
            participation_rate: null,
            completion_rate: null,
            average_normalized_progress: null,
            total_entries: 0,
            targets_achieved: 0,
            habits_analyzed: 0,
            habits_with_sufficient_data: 0,
        };
    }

    const perHabit = records.map((record) =>
        computeHabitRangeMetrics(record, from, to, timezone, rangePreset),
    );

    if (scenario === 'insufficient_data') {
        return {
            participation_rate: null,
            completion_rate: null,
            average_normalized_progress: null,
            total_entries: perHabit.reduce(
                (acc, item) => acc + item.metrics.total_entries,
                0,
            ),
            targets_achieved: 0,
            habits_analyzed: perHabit.length,
            habits_with_sufficient_data: 0,
        };
    }

    const rates = computeEqualWeightRates(perHabit.map((item) => item.totals));
    const totalEntries = perHabit.reduce(
        (acc, item) => acc + item.metrics.total_entries,
        0,
    );
    const targetsAchieved = perHabit.reduce(
        (acc, item) => acc + item.totals.completed,
        0,
    );

    return {
        participation_rate: rates.participation_rate,
        completion_rate: rates.completion_rate,
        average_normalized_progress: rates.average_normalized_progress,
        total_entries: totalEntries,
        targets_achieved: targetsAchieved,
        habits_analyzed: records.length,
        habits_with_sufficient_data: rates.habits_with_sufficient_data,
    };
}

function buildMeta(
    window: ResolvedDateWindow,
    nowIso: string,
    timezone: string,
    reportsHistoricalRates: boolean,
): AnalyticsMeta {
    return {
        calculated_at: nowIso,
        timezone,
        from: window.from,
        to: window.to,
        ...(reportsHistoricalRates
            ? {
                  weighting: 'equal_per_habit' as const,
                  finished_periods_only: true,
              }
            : {}),
    };
}

function getBucketStartKey(
    dateKey: string,
    bucket: AnalyticsTrendBucket,
): string {
    const utc = parseDateKeyUtc(dateKey);
    if (bucket === 'day') {
        return dateKey;
    }
    if (bucket === 'week') {
        const day = utc.getUTCDay();
        const mondayOffset = day === 0 ? -6 : 1 - day;
        return addDaysToDateKey(dateKey, mondayOffset);
    }
    return `${String(utc.getUTCFullYear()).padStart(4, '0')}-${String(utc.getUTCMonth() + 1).padStart(2, '0')}-01`;
}

function getNextBucketStartKey(
    bucketStartKey: string,
    bucket: AnalyticsTrendBucket,
): string {
    if (bucket === 'day') {
        return addDaysToDateKey(bucketStartKey, 1);
    }
    if (bucket === 'week') {
        return addDaysToDateKey(bucketStartKey, 7);
    }
    const utc = parseDateKeyUtc(bucketStartKey);
    const nextMonth = new Date(
        Date.UTC(utc.getUTCFullYear(), utc.getUTCMonth() + 1, 1),
    );
    return formatUtcDateKey(nextMonth);
}

function buildTrendBuckets(
    from: string,
    to: string,
    bucket: AnalyticsTrendBucket,
): Array<{ key: string; from: string; to: string }> {
    const buckets: Array<{ key: string; from: string; to: string }> = [];
    let cursor = getBucketStartKey(from, bucket);

    while (cursor <= to) {
        if (buckets.length >= MAX_CHART_CELLS) {
            throw new MockHabitApiError(
                'Choose a range and bucket that return at most 366 chart cells.',
                {
                    status: 422,
                    code: 'INVALID_DATE_RANGE',
                    fields: {
                        range: [
                            'Choose a narrower date range or a larger bucket size.',
                        ],
                    },
                    isUncertain: false,
                },
            );
        }
        const nextStart = getNextBucketStartKey(cursor, bucket);
        const bucketEnd = addDaysToDateKey(nextStart, -1);
        buckets.push({
            key: cursor,
            from: cursor < from ? from : cursor,
            to: bucketEnd > to ? to : bucketEnd,
        });
        cursor = nextStart;
    }

    return buckets;
}

export async function fetchMockAnalyticsOverview(
    params: AnalyticsFilterParams = {},
    scenario: AnalyticsDevScenario = 'default',
): Promise<AnalyticsOverviewResponse> {
    throwScenarioFailure(scenario);

    const { nowIso, timezone, records } = getMockAnalyticsSnapshot();
    const selected = selectTargetRecords(records, {
        habitId: params.habit_id,
        includeArchived: params.include_archived,
    });
    const window = resolveAnalyticsDateWindow(
        params,
        selected,
        nowIso,
        timezone,
    );
    const preset: AnalyticsRangePreset = params.range ?? 'last_30_days';

    return {
        data: computeOverviewFromRecords(
            selected,
            window.from,
            window.to,
            timezone,
            preset,
            scenario,
        ),
        meta: buildMeta(window, nowIso, timezone, true),
    };
}

export async function fetchMockAnalyticsComparison(
    params: AnalyticsFilterParams = {},
    scenario: AnalyticsDevScenario = 'default',
): Promise<AnalyticsComparisonResponse> {
    throwScenarioFailure(scenario);

    const { nowIso, timezone, records } = getMockAnalyticsSnapshot();
    const selected = selectTargetRecords(records, {
        habitId: params.habit_id,
        includeArchived: params.include_archived,
    });
    const window = resolveAnalyticsDateWindow(
        params,
        selected,
        nowIso,
        timezone,
    );
    const preset: AnalyticsRangePreset = params.range ?? 'last_30_days';

    const current = computeOverviewFromRecords(
        selected,
        window.from,
        window.to,
        timezone,
        preset,
        scenario,
    );

    const previous =
        window.previous &&
        scenario !== 'empty' &&
        scenario !== 'insufficient_data'
            ? computeOverviewFromRecords(
                  selected,
                  window.previous.from,
                  window.previous.to,
                  timezone,
                  preset,
                  scenario,
              )
            : null;

    const computeRateDelta = (
        currVal: number | null,
        prevVal: number | null,
    ): number | null => {
        if (currVal === null || prevVal === null) return null;
        return Math.round((currVal - prevVal) * 100) / 100;
    };

    const prevEntries =
        previous === null ||
        (previous.total_entries === 0 &&
            previous.habits_with_sufficient_data === 0)
            ? null
            : previous.total_entries;

    return {
        data: {
            participation_rate: {
                current: current.participation_rate,
                previous: previous?.participation_rate ?? null,
                change_percentage_points: computeRateDelta(
                    current.participation_rate,
                    previous?.participation_rate ?? null,
                ),
            },
            completion_rate: {
                current: current.completion_rate,
                previous: previous?.completion_rate ?? null,
                change_percentage_points: computeRateDelta(
                    current.completion_rate,
                    previous?.completion_rate ?? null,
                ),
            },
            average_normalized_progress: {
                current: current.average_normalized_progress,
                previous: previous?.average_normalized_progress ?? null,
                change_percentage_points: computeRateDelta(
                    current.average_normalized_progress,
                    previous?.average_normalized_progress ?? null,
                ),
            },
            total_entries: {
                current: current.total_entries,
                previous: prevEntries,
                change:
                    prevEntries === null
                        ? null
                        : current.total_entries - prevEntries,
            },
        },
        meta: buildMeta(window, nowIso, timezone, true),
    };
}

export async function fetchMockAnalyticsHabits(
    params: AnalyticsFilterParams = {},
    scenario: AnalyticsDevScenario = 'default',
): Promise<AnalyticsHabitsResponse> {
    throwScenarioFailure(scenario);

    const { nowIso, timezone, records } = getMockAnalyticsSnapshot();
    const selected = selectTargetRecords(records, {
        habitId: params.habit_id,
        includeArchived: params.include_archived,
    });
    const window = resolveAnalyticsDateWindow(
        params,
        selected,
        nowIso,
        timezone,
    );
    const preset: AnalyticsRangePreset = params.range ?? 'last_30_days';

    if (scenario === 'empty') {
        return {
            data: [],
            meta: buildMeta(window, nowIso, timezone, true),
        };
    }

    const rows = selected.map((record) => {
        const result = computeHabitRangeMetrics(
            record,
            window.from,
            window.to,
            timezone,
            preset,
        ).metrics;

        if (scenario === 'insufficient_data') {
            return {
                ...result,
                eligible_periods: 0,
                participated_periods: 0,
                completed_periods: 0,
                participation_rate: null,
                completion_rate: null,
                average_normalized_progress: null,
            };
        }

        return result;
    });

    return {
        data: rows,
        meta: buildMeta(window, nowIso, timezone, true),
    };
}

export async function fetchMockAnalyticsSingleHabit(
    habitId: number,
    params: Omit<AnalyticsFilterParams, 'habit_id'> = {},
    scenario: AnalyticsDevScenario = 'default',
): Promise<AnalyticsHabitResponse> {
    throwScenarioFailure(scenario);

    const { nowIso, timezone, records } = getMockAnalyticsSnapshot();
    const selected = selectTargetRecords(records, {
        pathHabitId: habitId,
        includeArchived: params.include_archived,
    });
    const record = selected[0]!;
    const window = resolveAnalyticsDateWindow(
        params,
        selected,
        nowIso,
        timezone,
    );
    const preset: AnalyticsRangePreset = params.range ?? 'all_time';

    const result = computeHabitRangeMetrics(
        record,
        window.from,
        window.to,
        timezone,
        preset,
    ).metrics;

    if (scenario === 'insufficient_data') {
        return {
            data: {
                ...result,
                eligible_periods: 0,
                participated_periods: 0,
                completed_periods: 0,
                participation_rate: null,
                completion_rate: null,
                average_normalized_progress: null,
            },
            meta: buildMeta(window, nowIso, timezone, true),
        };
    }

    return {
        data: result,
        meta: buildMeta(window, nowIso, timezone, true),
    };
}

export async function fetchMockAnalyticsTrends(
    params: AnalyticsTrendsParams = {},
    scenario: AnalyticsDevScenario = 'default',
): Promise<AnalyticsTrendsResponse> {
    throwScenarioFailure(scenario);

    if (scenario === 'trends_error') {
        throw new MockHabitApiError(
            'Trend service is temporarily unavailable. Other charts remain available.',
            {
                status: 503,
                code: 'SERVICE_UNAVAILABLE',
                isUncertain: true,
            },
        );
    }

    if (scenario === 'range_limit_422') {
        throw new MockHabitApiError(
            'Choose a range and bucket that return at most 366 chart cells.',
            {
                status: 422,
                code: 'INVALID_DATE_RANGE',
                isUncertain: false,
            },
        );
    }

    const { nowIso, timezone, records } = getMockAnalyticsSnapshot();
    const selected = selectTargetRecords(records, {
        habitId: params.habit_id,
        includeArchived: params.include_archived,
    });
    const window = resolveAnalyticsDateWindow(
        params,
        selected,
        nowIso,
        timezone,
    );
    const bucket: AnalyticsTrendBucket = params.bucket ?? 'day';
    const buckets = buildTrendBuckets(window.from, window.to, bucket);

    if (scenario === 'empty') {
        return {
            data: buckets.map((b) => ({
                from: b.from,
                to: b.to,
                participation_rate: null,
                completion_rate: null,
                average_normalized_progress: null,
                total_entries: 0,
                total_amount: null,
                unit: null,
            })),
            meta: buildMeta(window, nowIso, timezone, true),
        };
    }

    const singleUnit =
        selected.length === 1 ? (selected[0]?.habit.unit ?? null) : null;

    const bucketEntriesMap = new Map<string, EntryHistoryItem[]>();
    const bucketHabitPeriodsMap = new Map<
        string,
        Map<number, PeriodEvaluationTotals>
    >();

    for (const record of selected) {
        for (const entry of record.entries) {
            const localDay = getTrackingDateKey(entry.performed_at, timezone);
            if (localDay < window.from || localDay > window.to) continue;
            const bKey = getBucketStartKey(localDay, bucket);
            const list = bucketEntriesMap.get(bKey) ?? [];
            list.push(entry);
            bucketEntriesMap.set(bKey, list);
        }

        if (scenario !== 'insufficient_data') {
            for (const period of record.periods) {
                if (!period.eligible || period.state !== 'finished') continue;
                const bounds = getPeriodLocalBounds(period, timezone);
                if (
                    bounds.startKey < window.from ||
                    bounds.endKey > window.to
                ) {
                    continue;
                }
                const bKey = getBucketStartKey(bounds.endKey, bucket);
                const habitMap =
                    bucketHabitPeriodsMap.get(bKey) ??
                    new Map<number, PeriodEvaluationTotals>();
                const existing = habitMap.get(record.habit.id) ?? {
                    eligible: 0,
                    participated: 0,
                    completed: 0,
                    normalizedSum: 0,
                };
                accumulatePeriodEvaluation(existing, period);
                habitMap.set(record.habit.id, existing);
                bucketHabitPeriodsMap.set(bKey, habitMap);
            }
        }
    }

    const points: TrendPoint[] = buckets.map((b) => {
        const entriesInBucket = bucketEntriesMap.get(b.key) ?? [];
        const habitPeriods = bucketHabitPeriodsMap.get(b.key);
        const rates = habitPeriods
            ? computeEqualWeightRates(Array.from(habitPeriods.values()))
            : {
                  participation_rate: null,
                  completion_rate: null,
                  average_normalized_progress: null,
              };

        return {
            from: b.from,
            to: b.to,
            participation_rate: rates.participation_rate,
            completion_rate: rates.completion_rate,
            average_normalized_progress: rates.average_normalized_progress,
            total_entries: entriesInBucket.length,
            total_amount:
                singleUnit === null ? null : sumEntryAmounts(entriesInBucket),
            unit: singleUnit,
        };
    });

    return {
        data: points,
        meta: buildMeta(window, nowIso, timezone, true),
    };
}

export async function fetchMockAnalyticsHeatmap(
    params: AnalyticsHeatmapParams = {},
    scenario: AnalyticsDevScenario = 'default',
): Promise<AnalyticsHeatmapResponse> {
    throwScenarioFailure(scenario);

    const mode: AnalyticsHeatmapMode = params.mode ?? 'activity';

    if (mode === 'performance' && !params.habit_id) {
        throw new MockHabitApiError(
            'Select a specific habit to view a period performance heatmap.',
            {
                status: 422,
                code: 'VALIDATION_FAILED',
                fields: {
                    habit_id: [
                        'A habit selection is required for performance mode.',
                    ],
                },
                isUncertain: false,
            },
        );
    }

    if (scenario === 'range_limit_422') {
        throw new MockHabitApiError(
            'Choose a range and bucket that return at most 366 chart cells.',
            {
                status: 422,
                code: 'INVALID_DATE_RANGE',
                isUncertain: false,
            },
        );
    }

    const { nowIso, timezone, records } = getMockAnalyticsSnapshot();
    const selected = selectTargetRecords(records, {
        habitId: params.habit_id,
        includeArchived: params.include_archived,
    });
    const window = resolveAnalyticsDateWindow(
        params,
        selected,
        nowIso,
        timezone,
    );

    if (mode === 'performance') {
        const record = selected[0];
        if (!record || scenario === 'empty') {
            return {
                data: [],
                meta: buildMeta(window, nowIso, timezone, false),
            };
        }

        const intersecting = record.periods
            .filter((period) => {
                const bounds = getPeriodLocalBounds(period, timezone);
                return (
                    bounds.endKey >= window.from && bounds.startKey <= window.to
                );
            })
            .sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at));

        if (intersecting.length > MAX_CHART_CELLS) {
            throw new MockHabitApiError(
                'Choose a range and bucket that return at most 366 chart cells.',
                {
                    status: 422,
                    code: 'INVALID_DATE_RANGE',
                    isUncertain: false,
                },
            );
        }

        const cells: PerformanceCell[] = intersecting.map((period) => ({
            period: period.period,
            starts_at: period.starts_at,
            ends_at: period.ends_at,
            percentage:
                scenario === 'insufficient_data'
                    ? 0
                    : Math.round(
                          Math.min(100, Math.max(0, period.percentage)) * 100,
                      ) / 100,
            eligible:
                scenario === 'insufficient_data' ? false : period.eligible,
            state: period.state,
        }));

        return {
            data: cells,
            meta: buildMeta(window, nowIso, timezone, false),
        };
    }

    // Activity mode: daily bins over [from, to] capped at today's date in timezone
    if (scenario === 'empty') {
        return {
            data: [],
            meta: buildMeta(window, nowIso, timezone, false),
        };
    }

    const todayKey = getTrackingDateKey(nowIso, timezone);
    const days = buildTrendBuckets(window.from, window.to, 'day').filter(
        (day) => day.from <= todayKey,
    );
    const dailyCounts = new Map<string, number>();

    if (scenario !== 'heatmap_zero_activity') {
        for (const record of selected) {
            for (const entry of record.entries) {
                const dayKey = getTrackingDateKey(entry.performed_at, timezone);
                if (
                    dayKey < window.from ||
                    dayKey > window.to ||
                    dayKey > todayKey
                ) {
                    continue;
                }
                dailyCounts.set(dayKey, (dailyCounts.get(dayKey) ?? 0) + 1);
            }
        }
    }

    const rawActivityCells: ActivityCell[] = days.map((day, index) => {
        if (scenario === 'heatmap_zero_activity') {
            return { date: day.from, entry_count: 0 };
        }
        if (scenario === 'high_intensity_ties') {
            const fromEnd = days.length - 1 - index;
            if (fromEnd === 1) return { date: day.from, entry_count: 9 };
            if (fromEnd === 2) return { date: day.from, entry_count: 25 };
            if (fromEnd === 3) return { date: day.from, entry_count: 6 };
            if (fromEnd === 4) return { date: day.from, entry_count: 5 };
            if (fromEnd === 5) return { date: day.from, entry_count: 4 };
            if (fromEnd === 6) return { date: day.from, entry_count: 3 };
            if (fromEnd === 7) return { date: day.from, entry_count: 2 };
            if (fromEnd === 8) return { date: day.from, entry_count: 1 };
            if (fromEnd === 9) return { date: day.from, entry_count: 0 };
        }
        return {
            date: day.from,
            entry_count: dailyCounts.get(day.from) ?? 0,
        };
    });

    const activityCells =
        scenario === 'heatmap_missing_data' && rawActivityCells.length > 4
            ? rawActivityCells.filter(
                  (_cell, index) =>
                      index !== Math.max(1, rawActivityCells.length - 5) &&
                      index !== Math.max(0, rawActivityCells.length - 12),
              )
            : rawActivityCells;

    return {
        data: activityCells,
        meta: buildMeta(window, nowIso, timezone, false),
    };
}

const WEEKDAY_NAMES = [
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday',
    'Saturday',
    'Sunday',
] as const;

function getLocalHourAndWeekdayInZone(
    iso: string,
    timezone: string,
): { hour: number; weekdayIndex: number } {
    const date = new Date(iso);
    const parts = new Intl.DateTimeFormat('en-US', {
        timeZone: timezone,
        hourCycle: 'h23',
        weekday: 'long',
        hour: '2-digit',
    }).formatToParts(date);

    const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
    const hour = Number.parseInt(map.hour ?? '0', 10) % 24;
    const weekdayName = map.weekday ?? 'Monday';
    const weekdayIndex = Math.max(
        0,
        WEEKDAY_NAMES.indexOf(weekdayName as (typeof WEEKDAY_NAMES)[number]),
    );
    return { hour, weekdayIndex };
}

export async function fetchMockAnalyticsBehavior(
    params: AnalyticsFilterParams = {},
    scenario: AnalyticsDevScenario = 'default',
): Promise<AnalyticsBehaviorResponse> {
    throwScenarioFailure(scenario);

    const { nowIso, timezone, records } = getMockAnalyticsSnapshot();
    const selected = selectTargetRecords(records, {
        habitId: params.habit_id,
        includeArchived: params.include_archived,
    });
    const window = resolveAnalyticsDateWindow(
        params,
        selected,
        nowIso,
        timezone,
    );

    const singleUnit =
        selected.length === 1 ? (selected[0]?.habit.unit ?? null) : null;

    const hourCounts = Array.from({ length: 24 }, () => 0);
    const hourAmounts = Array.from({ length: 24 }, () => '0');
    const weekdayCounts = Array.from({ length: 7 }, () => 0);
    const weekdayAmounts = Array.from({ length: 7 }, () => '0');

    if (scenario !== 'empty') {
        for (const record of selected) {
            for (const entry of record.entries) {
                const dayKey = getTrackingDateKey(entry.performed_at, timezone);
                if (dayKey < window.from || dayKey > window.to) continue;

                const { hour, weekdayIndex } = getLocalHourAndWeekdayInZone(
                    entry.performed_at,
                    timezone,
                );
                hourCounts[hour] = (hourCounts[hour] ?? 0) + 1;
                weekdayCounts[weekdayIndex] =
                    (weekdayCounts[weekdayIndex] ?? 0) + 1;

                if (singleUnit !== null) {
                    hourAmounts[hour] = addDecimalStrings(
                        hourAmounts[hour] ?? '0',
                        entry.amount,
                    );
                    weekdayAmounts[weekdayIndex] = addDecimalStrings(
                        weekdayAmounts[weekdayIndex] ?? '0',
                        entry.amount,
                    );
                }
            }
        }
    }

    const formatBinAmount = (raw: string): string | null => {
        if (singleUnit === null) return null;
        const scaled = parseNonNegativeDecimalToScaled(raw) ?? 0n;
        return formatScaledDecimal(scaled);
    };

    if (scenario === 'high_intensity_ties') {
        // Inject tied weekday maximums (Monday & Wednesday = 8) and tied peak hours (09:00 & 20:00 = 6)
        const tiedWeekdays = [8, 3, 8, 2, 4, 1, 2];
        const tiedHours = Array.from({ length: 24 }, (_, hour) => {
            if (hour === 9 || hour === 20) return 6;
            if (hour === 7 || hour === 18) return 4;
            if (hour === 12 || hour === 21) return 3;
            if (hour === 15) return 2;
            return 0;
        });

        return {
            data: {
                unit: singleUnit,
                time_of_day: tiedHours.map((count, hour) => ({
                    label: `${String(hour).padStart(2, '0')}:00`,
                    entry_count: count,
                    amount:
                        singleUnit === null
                            ? null
                            : formatScaledDecimal(BigInt(count * 5000)),
                })),
                day_of_week: WEEKDAY_NAMES.map((name, idx) => ({
                    label: name,
                    entry_count: tiedWeekdays[idx] ?? 0,
                    amount:
                        singleUnit === null
                            ? null
                            : formatScaledDecimal(
                                  BigInt((tiedWeekdays[idx] ?? 0) * 5000),
                              ),
                })),
            },
            meta: buildMeta(window, nowIso, timezone, false),
        };
    }

    const time_of_day: BehaviorBin[] = hourCounts.map((count, hour) => ({
        label: `${String(hour).padStart(2, '0')}:00`,
        entry_count: count,
        amount: formatBinAmount(hourAmounts[hour] ?? '0'),
    }));

    const day_of_week: BehaviorBin[] = WEEKDAY_NAMES.map((name, idx) => ({
        label: name,
        entry_count: weekdayCounts[idx] ?? 0,
        amount: formatBinAmount(weekdayAmounts[idx] ?? '0'),
    }));

    return {
        data: {
            unit: singleUnit,
            time_of_day,
            day_of_week,
        },
        meta: buildMeta(window, nowIso, timezone, false),
    };
}
