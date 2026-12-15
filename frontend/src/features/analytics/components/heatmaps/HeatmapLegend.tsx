import { ChartLegend, type ChartLegendItem } from '@/components/charts';
import {
    ACTIVITY_HEATMAP_BINS,
    type ActivityHeatmapBin,
} from '@/features/analytics/lib/analyticsFormatting';
import type { AnalyticsHeatmapMode } from '@/features/analytics/types/analytics.types';
import { useTheme } from '@/hooks/useTheme';
import { getHabitCardTheme } from '@/lib/color/habit-color';
import { cn } from '@/lib/utils/cn';

export function getActivityHeatmapCellClasses(
    bin: ActivityHeatmapBin | null,
): string {
    switch (bin) {
        case '0':
            return 'border-transparent bg-[var(--heatmap-level-0)] shadow-[inset_0_0_0_1px_var(--heatmap-cell-edge)]';
        case '1-2':
            return 'border-transparent bg-[var(--heatmap-level-1)] shadow-[inset_0_0_0_1px_var(--heatmap-cell-edge)]';
        case '3-4':
            return 'border-transparent bg-[var(--heatmap-level-2)] shadow-[inset_0_0_0_1px_var(--heatmap-cell-edge)]';
        case '5-6':
            return 'border-transparent bg-[var(--heatmap-level-3)] shadow-[inset_0_0_0_1px_var(--heatmap-cell-edge)]';
        case '7+':
            return 'border-transparent bg-[var(--heatmap-level-4)] shadow-[inset_0_0_0_1px_var(--heatmap-cell-edge)]';
        case null:
            return 'border-dashed border-border/60 bg-transparent text-transparent';
    }
}

export interface HeatmapLegendProps {
    mode: AnalyticsHeatmapMode;
    habitColor?: string;
    hasUnavailableDates?: boolean;
    hasFutureDates?: boolean;
}

export function HeatmapLegend({
    mode,
    habitColor = '#2563EB',
    hasUnavailableDates = false,
    hasFutureDates = false,
}: HeatmapLegendProps) {
    const { isDark } = useTheme();

    if (mode === 'activity') {
        return (
            <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-xs text-muted-foreground">
                <div
                    role="list"
                    aria-label="Activity intensity legend"
                    className="flex flex-wrap items-center gap-x-3 gap-y-1.5"
                >
                    <span className="font-medium text-muted-foreground">
                        Less
                    </span>
                    {ACTIVITY_HEATMAP_BINS.map((item) => (
                        <span
                            key={item.bin}
                            role="listitem"
                            title={item.description}
                            className="inline-flex items-center gap-1.5"
                        >
                            <span
                                className={cn(
                                    'inline-block h-3.5 w-3.5 shrink-0 rounded-[4px] border',
                                    getActivityHeatmapCellClasses(item.bin),
                                )}
                                aria-hidden="true"
                            />
                            <span className="tabular-nums text-foreground">
                                {item.label}
                            </span>
                        </span>
                    ))}
                    <span className="font-medium text-muted-foreground">
                        More
                    </span>
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
                    {hasUnavailableDates ? (
                        <span
                            title="Date inside range with no returned data from server"
                            className="inline-flex items-center gap-1.5"
                        >
                            <span
                                className="inline-block h-3.5 w-3.5 shrink-0 rounded-[4px] border border-dashed border-[var(--heatmap-missing-border)] bg-[var(--heatmap-missing-bg)]"
                                style={{
                                    backgroundImage:
                                        'repeating-linear-gradient(-45deg, transparent, transparent 3px, var(--heatmap-missing-border) 3px, var(--heatmap-missing-border) 4px)',
                                }}
                                aria-hidden="true"
                            />
                            <span className="text-foreground">Unavailable</span>
                        </span>
                    ) : null}

                    {hasFutureDates ? (
                        <span
                            title="Upcoming calendar date after today"
                            className="inline-flex items-center gap-1.5"
                        >
                            <span
                                className="inline-block h-3.5 w-3.5 shrink-0 rounded-[4px] border border-[var(--heatmap-future-border)] bg-[var(--heatmap-future-bg)]"
                                aria-hidden="true"
                            />
                            <span className="text-foreground">Upcoming</span>
                        </span>
                    ) : null}

                    <span
                        title="Alignment slot outside the selected query range"
                        className="inline-flex items-center gap-1.5"
                    >
                        <span
                            className={cn(
                                'inline-block h-3.5 w-3.5 shrink-0 rounded-[4px] border',
                                getActivityHeatmapCellClasses(null),
                            )}
                            aria-hidden="true"
                        />
                        <span className="text-foreground">Outside range</span>
                    </span>
                </div>
            </div>
        );
    }

    const partialTheme = getHabitCardTheme(habitColor, 45, isDark);
    const achievedTheme = getHabitCardTheme(habitColor, 100, isDark);

    const performanceItems: ChartLegendItem[] = [
        {
            key: 'achieved',
            label: 'Achieved / Exceeded',
            description:
                'Full target reached or exceeded (color intensity caps at 100%)',
            swatchStyle: {
                backgroundColor: achievedTheme.surfaceBg,
                borderColor: achievedTheme.borderColor,
            },
        },
        {
            key: 'partial',
            label: 'Partial progress',
            description: 'Activity recorded below the period target',
            swatchStyle: {
                backgroundColor: partialTheme.surfaceBg,
                borderColor: partialTheme.borderColor,
            },
        },
        {
            key: 'ongoing',
            label: 'Ongoing',
            description: 'Current open tracking period still in progress',
            swatchClassName: 'border-dashed border-primary/70 bg-surface',
        },
        {
            key: 'ineligible',
            label: 'Not counted',
            description:
                'Partial or interrupted period excluded from consistency metrics',
            swatchClassName: 'border-border bg-surface-muted/40',
            swatchStyle: {
                backgroundImage:
                    'repeating-linear-gradient(-45deg, transparent, transparent 3px, var(--border) 3px, var(--border) 4px)',
            },
        },
        {
            key: 'missed',
            label: 'Missed (0%)',
            description: 'Eligible finished period with zero recorded effort',
            swatchClassName: 'border-border bg-surface-muted/50',
        },
    ];

    return (
        <ChartLegend
            title="Period key:"
            ariaLabel="Period performance legend"
            items={performanceItems}
        />
    );
}
