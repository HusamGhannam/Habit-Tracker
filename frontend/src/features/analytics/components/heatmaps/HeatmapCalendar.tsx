import { ArrowRight } from 'lucide-react';
import {
    type KeyboardEvent,
    useCallback,
    useEffect,
    useMemo,
    useRef,
} from 'react';
import { Button } from '@/components/ui/Button';
import { HeatmapCell } from '@/features/analytics/components/heatmaps/HeatmapCell';
import type { ActivityHeatmapGridDay } from '@/features/analytics/lib/analyticsFormatting';
import type { ActivityHeatmapWeekColumn } from '@/features/analytics/lib/analyticsPresentation';
import { cn } from '@/lib/utils/cn';

const WEEKDAY_SHORT = [
    'Mon',
    'Tue',
    'Wed',
    'Thu',
    'Fri',
    'Sat',
    'Sun',
] as const;

export interface HeatmapCalendarProps {
    columns: readonly ActivityHeatmapWeekColumn[];
    selectedDate: string | null;
    onSelectSlot: (slot: ActivityHeatmapGridDay) => void;
    onInspectSlot: (slot: ActivityHeatmapGridDay | null) => void;
}

interface CellCoordinate {
    weekIndex: number;
    weekdayIndex: number;
    slot: ActivityHeatmapGridDay;
}

export function HeatmapCalendar({
    columns,
    selectedDate,
    onSelectSlot,
    onInspectSlot,
}: HeatmapCalendarProps) {
    const scrollContainerRef = useRef<HTMLDivElement | null>(null);
    const buttonRefs = useRef<Map<string, HTMLButtonElement>>(new Map());

    const isCompact = columns.length > 15;
    const isMedium = columns.length > 6 && columns.length <= 15;

    const cellSizeClass = isCompact
        ? 'h-5 w-5 sm:h-[18px] sm:w-[18px] lg:h-[17px] lg:w-[17px]'
        : isMedium
          ? 'h-6 w-6 sm:h-7 sm:w-7'
          : 'h-7 w-7 sm:h-8 sm:w-8 md:h-9 md:w-9';

    const monthSlotWidthClass = isCompact
        ? 'w-5 sm:w-[18px] lg:w-[17px]'
        : isMedium
          ? 'w-6 sm:w-7'
          : 'w-7 sm:w-8 md:w-9';

    const gapClass = isCompact ? 'gap-1' : 'gap-1.5';

    const interactiveCoords = useMemo<CellCoordinate[]>(() => {
        const coords: CellCoordinate[] = [];
        columns.forEach((column, weekIndex) => {
            column.days.forEach((slot, weekdayIndex) => {
                if (slot.status !== 'outside_range') {
                    coords.push({ weekIndex, weekdayIndex, slot });
                }
            });
        });
        return coords;
    }, [columns]);

    const coordByDate = useMemo(() => {
        const map = new Map<string, CellCoordinate>();
        for (const coord of interactiveCoords) {
            map.set(coord.slot.calendarDate, coord);
        }
        return map;
    }, [interactiveCoords]);

    const defaultTabDate = useMemo(() => {
        if (selectedDate && coordByDate.has(selectedDate)) {
            return selectedDate;
        }
        const latestObserved = [...interactiveCoords]
            .reverse()
            .find(
                (item) =>
                    item.slot.status === 'recorded' ||
                    item.slot.status === 'zero',
            );
        if (latestObserved) return latestObserved.slot.calendarDate;
        return interactiveCoords[interactiveCoords.length - 1]?.slot
            .calendarDate;
    }, [selectedDate, coordByDate, interactiveCoords]);

    const rangeSignature = useMemo(() => {
        if (columns.length === 0) return 'empty';
        const first = columns[0]?.days[0]?.calendarDate ?? '';
        const lastCol = columns[columns.length - 1];
        const last = lastCol?.days[6]?.calendarDate ?? '';
        return `${columns.length}:${first}:${last}`;
    }, [columns]);

    // Position horizontal scroll at the most recent dates when the grid overflows on narrow screens
    useEffect(() => {
        const el = scrollContainerRef.current;
        if (!el) return;
        if (el.scrollWidth > el.clientWidth) {
            el.scrollLeft = el.scrollWidth;
        }
    }, [rangeSignature]);

    const focusDate = useCallback((dateKey: string) => {
        const target = buttonRefs.current.get(dateKey);
        if (target) {
            target.focus();
            if (typeof target.scrollIntoView === 'function') {
                target.scrollIntoView({
                    block: 'nearest',
                    inline: 'nearest',
                });
            }
        }
    }, []);

    const handleCellKeyDown = useCallback(
        (
            event: KeyboardEvent<HTMLButtonElement>,
            weekIndex: number,
            weekdayIndex: number,
        ) => {
            const currentIndex = interactiveCoords.findIndex(
                (c) =>
                    c.weekIndex === weekIndex &&
                    c.weekdayIndex === weekdayIndex,
            );
            if (currentIndex === -1) return;

            let nextCoord: CellCoordinate | undefined;

            switch (event.key) {
                case 'ArrowDown': {
                    nextCoord = interactiveCoords[currentIndex + 1];
                    break;
                }
                case 'ArrowUp': {
                    nextCoord = interactiveCoords[currentIndex - 1];
                    break;
                }
                case 'ArrowRight': {
                    nextCoord =
                        interactiveCoords.find(
                            (c) =>
                                c.weekIndex === weekIndex + 1 &&
                                c.weekdayIndex === weekdayIndex,
                        ) ??
                        interactiveCoords.find((c) => c.weekIndex > weekIndex);
                    break;
                }
                case 'ArrowLeft': {
                    nextCoord =
                        interactiveCoords.find(
                            (c) =>
                                c.weekIndex === weekIndex - 1 &&
                                c.weekdayIndex === weekdayIndex,
                        ) ??
                        [...interactiveCoords]
                            .reverse()
                            .find((c) => c.weekIndex < weekIndex);
                    break;
                }
                case 'Home': {
                    const rowMatches = interactiveCoords.filter(
                        (c) => c.weekdayIndex === weekdayIndex,
                    );
                    nextCoord = rowMatches[0] ?? interactiveCoords[0];
                    break;
                }
                case 'End': {
                    const rowMatches = interactiveCoords.filter(
                        (c) => c.weekdayIndex === weekdayIndex,
                    );
                    nextCoord =
                        rowMatches[rowMatches.length - 1] ??
                        interactiveCoords[interactiveCoords.length - 1];
                    break;
                }
                case 'PageDown': {
                    const targetWeek = Math.min(
                        columns.length - 1,
                        weekIndex + 4,
                    );
                    nextCoord =
                        interactiveCoords.find(
                            (c) =>
                                c.weekIndex === targetWeek &&
                                c.weekdayIndex === weekdayIndex,
                        ) ??
                        interactiveCoords.find(
                            (c) => c.weekIndex >= targetWeek,
                        ) ??
                        interactiveCoords[interactiveCoords.length - 1];
                    break;
                }
                case 'PageUp': {
                    const targetWeek = Math.max(0, weekIndex - 4);
                    nextCoord =
                        interactiveCoords.find(
                            (c) =>
                                c.weekIndex === targetWeek &&
                                c.weekdayIndex === weekdayIndex,
                        ) ??
                        [...interactiveCoords]
                            .reverse()
                            .find((c) => c.weekIndex <= targetWeek) ??
                        interactiveCoords[0];
                    break;
                }
                default:
                    return;
            }

            if (nextCoord) {
                event.preventDefault();
                focusDate(nextCoord.slot.calendarDate);
            }
        },
        [columns.length, focusDate, interactiveCoords],
    );

    const handleJumpLatest = () => {
        const el = scrollContainerRef.current;
        if (el) {
            el.scrollLeft = el.scrollWidth;
        }
        const latest = interactiveCoords[interactiveCoords.length - 1];
        if (latest) {
            focusDate(latest.slot.calendarDate);
            onSelectSlot(latest.slot);
        }
    };

    const showScrollControl = columns.length > 7;

    return (
        <div className="space-y-2">
            {showScrollControl ? (
                <div className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground sm:hidden">
                    <span>Swipe horizontally to inspect earlier weeks</span>
                    <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={handleJumpLatest}
                        className="min-h-8 px-2 text-[11px]"
                    >
                        <span>Latest</span>
                        <ArrowRight className="h-3 w-3" aria-hidden="true" />
                    </Button>
                </div>
            ) : null}

            <div
                ref={scrollContainerRef}
                className="max-w-full overflow-x-auto pb-2"
                role="region"
                aria-label="Daily activity heatmap grid"
            >
                <div
                    role="grid"
                    aria-label="Daily activity calendar"
                    className="inline-flex flex-col gap-1.5"
                >
                    {/* Month labels aligned above week columns */}
                    <div
                        className={cn('flex items-end', gapClass)}
                        aria-hidden="true"
                    >
                        <div className="sticky left-0 z-10 w-9 shrink-0 bg-surface pr-2" />
                        {columns.map((column) => (
                            <div
                                key={`month-${column.weekIndex}`}
                                className={cn(
                                    'shrink-0 overflow-visible text-left text-xs font-medium whitespace-nowrap text-muted-foreground',
                                    monthSlotWidthClass,
                                )}
                            >
                                {column.monthLabel ?? ''}
                            </div>
                        ))}
                    </div>

                    {/* Monday -> Sunday weekday rows */}
                    {WEEKDAY_SHORT.map((weekdayLabel, weekdayIndex) => (
                        <div
                            key={weekdayLabel}
                            role="row"
                            className={cn('flex items-center', gapClass)}
                        >
                            <div
                                role="rowheader"
                                className={cn(
                                    'sticky left-0 z-10 flex w-9 shrink-0 items-center bg-surface pr-2 text-xs font-medium text-muted-foreground',
                                    isCompact
                                        ? 'h-5 sm:h-[18px] lg:h-[17px]'
                                        : isMedium
                                          ? 'h-6 sm:h-7'
                                          : 'h-7 sm:h-8 md:h-9',
                                )}
                            >
                                {weekdayLabel}
                            </div>

                            {columns.map((column) => {
                                const slot = column.days[weekdayIndex];
                                if (!slot) return null;

                                const isSelected =
                                    slot.status !== 'outside_range' &&
                                    selectedDate === slot.calendarDate;
                                const isTabStop =
                                    slot.status !== 'outside_range' &&
                                    defaultTabDate === slot.calendarDate;

                                return (
                                    <HeatmapCell
                                        key={slot.calendarDate}
                                        slot={slot}
                                        selected={isSelected}
                                        isTabStop={isTabStop}
                                        compact={isCompact}
                                        sizeClassName={cellSizeClass}
                                        onSelect={onSelectSlot}
                                        onInspect={onInspectSlot}
                                        onKeyDown={(event) =>
                                            handleCellKeyDown(
                                                event,
                                                column.weekIndex,
                                                weekdayIndex,
                                            )
                                        }
                                        buttonRef={(el) => {
                                            if (el) {
                                                buttonRefs.current.set(
                                                    slot.calendarDate,
                                                    el,
                                                );
                                            } else {
                                                buttonRefs.current.delete(
                                                    slot.calendarDate,
                                                );
                                            }
                                        }}
                                    />
                                );
                            })}
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
