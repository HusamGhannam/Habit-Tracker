import type { KeyboardEvent } from 'react';
import type { ActivityHeatmapGridDay } from '@/features/analytics/lib/analyticsFormatting';
import { cn } from '@/lib/utils/cn';

export interface HeatmapCellProps {
    slot: ActivityHeatmapGridDay;
    selected: boolean;
    isTabStop: boolean;
    compact: boolean;
    sizeClassName: string;
    onSelect: (slot: ActivityHeatmapGridDay) => void;
    onInspect: (slot: ActivityHeatmapGridDay | null) => void;
    onKeyDown: (event: KeyboardEvent<HTMLButtonElement>) => void;
    buttonRef: (el: HTMLButtonElement | null) => void;
}

function getHeatmapCellAppearance(slot: ActivityHeatmapGridDay): string {
    if (slot.status === 'future') {
        return 'border border-[var(--heatmap-future-border)] bg-[var(--heatmap-future-bg)] opacity-80';
    }
    if (slot.status === 'unavailable') {
        return 'border border-dashed border-[var(--heatmap-missing-border)] bg-[var(--heatmap-missing-bg)]';
    }

    switch (slot.bin) {
        case '0':
            return 'bg-[var(--heatmap-level-0)] shadow-[inset_0_0_0_1px_var(--heatmap-cell-edge)]';
        case '1-2':
            return 'bg-[var(--heatmap-level-1)] shadow-[inset_0_0_0_1px_var(--heatmap-cell-edge)]';
        case '3-4':
            return 'bg-[var(--heatmap-level-2)] shadow-[inset_0_0_0_1px_var(--heatmap-cell-edge)]';
        case '5-6':
            return 'bg-[var(--heatmap-level-3)] shadow-[inset_0_0_0_1px_var(--heatmap-cell-edge)]';
        case '7+':
            return 'bg-[var(--heatmap-level-4)] shadow-[inset_0_0_0_1px_var(--heatmap-cell-edge)]';
        case null:
            return 'bg-transparent';
    }
}

export function HeatmapCell({
    slot,
    selected,
    isTabStop,
    compact,
    sizeClassName,
    onSelect,
    onInspect,
    onKeyDown,
    buttonRef,
}: HeatmapCellProps) {
    if (slot.status === 'outside_range') {
        return (
            <div
                role="gridcell"
                aria-hidden="true"
                className={cn('pointer-events-none select-none', sizeClassName)}
            />
        );
    }

    const radiusClass = compact ? 'rounded-[4px]' : 'rounded-[6px]';

    return (
        <div role="gridcell" className="shrink-0">
            <button
                ref={buttonRef}
                type="button"
                tabIndex={isTabStop ? 0 : -1}
                aria-label={slot.label}
                aria-pressed={selected}
                title={slot.label}
                data-date={slot.calendarDate}
                data-status={slot.status}
                data-bin={slot.bin ?? 'none'}
                onClick={() => onSelect(slot)}
                onMouseEnter={() => onInspect(slot)}
                onMouseLeave={() => onInspect(null)}
                onFocus={() => onInspect(slot)}
                onBlur={() => onInspect(null)}
                onKeyDown={onKeyDown}
                style={
                    slot.status === 'unavailable'
                        ? {
                              backgroundImage:
                                  'repeating-linear-gradient(-45deg, transparent, transparent 3px, var(--heatmap-missing-border) 3px, var(--heatmap-missing-border) 4px)',
                          }
                        : undefined
                }
                className={cn(
                    'block shrink-0 cursor-pointer transition-transform duration-150 hover:scale-[1.07] focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
                    sizeClassName,
                    radiusClass,
                    getHeatmapCellAppearance(slot),
                    selected &&
                        'relative z-10 ring-2 ring-[var(--heatmap-selected-ring)] ring-offset-2 ring-offset-surface',
                )}
            />
        </div>
    );
}
