import type { components, paths } from '@/lib/api/generated/schema';

export type AnalyticsRangePreset = NonNullable<
    NonNullable<
        paths['/analytics/overview']['get']['parameters']['query']
    >['range']
>;

export type AnalyticsTrendBucket = NonNullable<
    NonNullable<
        paths['/analytics/trends']['get']['parameters']['query']
    >['bucket']
>;

export type AnalyticsHeatmapMode = NonNullable<
    NonNullable<
        paths['/analytics/heatmap']['get']['parameters']['query']
    >['mode']
>;

export type Metrics = components['schemas']['Metrics'];
export type HabitMetrics = components['schemas']['HabitMetrics'];
export type TrendPoint = components['schemas']['TrendPoint'];
export type ActivityCell = components['schemas']['ActivityCell'];
export type PerformanceCell = components['schemas']['PerformanceCell'];
export type BehaviorBin = components['schemas']['BehaviorBin'];
export type Behavior = components['schemas']['Behavior'];
export type Comparison = components['schemas']['Comparison'];
export type AnalyticsMeta = components['schemas']['Meta'];

export interface AnalyticsFilterParams {
    range?: AnalyticsRangePreset;
    from?: string;
    to?: string;
    include_archived?: boolean;
    habit_id?: number;
}

export interface AnalyticsTrendsParams extends AnalyticsFilterParams {
    bucket?: AnalyticsTrendBucket;
}

export interface AnalyticsHeatmapParams extends AnalyticsFilterParams {
    mode?: AnalyticsHeatmapMode;
}

export interface AnalyticsOverviewResponse {
    data: Metrics;
    meta?: AnalyticsMeta;
}

export interface AnalyticsComparisonResponse {
    data: Comparison;
    meta?: AnalyticsMeta;
}

export interface AnalyticsHabitsResponse {
    data: HabitMetrics[];
    meta?: AnalyticsMeta;
}

export interface AnalyticsHabitResponse {
    data: HabitMetrics;
    meta?: AnalyticsMeta;
}

export interface AnalyticsTrendsResponse {
    data: TrendPoint[];
    meta?: AnalyticsMeta;
}

export interface AnalyticsHeatmapResponse {
    data: ActivityCell[] | PerformanceCell[];
    meta?: AnalyticsMeta;
}

export interface AnalyticsBehaviorResponse {
    data: Behavior;
    meta?: AnalyticsMeta;
}

export interface AnalyticsFiltersState {
    range: AnalyticsRangePreset;
    from: string;
    to: string;
    habitId: number | null;
    includeArchived: boolean;
    bucket: AnalyticsTrendBucket;
    mode: AnalyticsHeatmapMode;
}

export type AnalyticsDevScenario =
    | 'default'
    | 'empty'
    | 'insufficient_data'
    | 'loading'
    | 'range_limit_422'
    | 'rate_limited_429'
    | 'error_network'
    | 'high_intensity_ties'
    | 'trends_error'
    | 'heatmap_zero_activity'
    | 'heatmap_missing_data';
