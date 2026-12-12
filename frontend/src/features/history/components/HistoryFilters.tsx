import { ArrowDownUp, RotateCcw } from 'lucide-react';
import { useId } from 'react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Label } from '@/components/ui/Label';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Select } from '@/components/ui/Select';
import type { Habit } from '@/features/habits/types/habit.types';
import { HistoryDateRangePicker } from '@/features/history/components/HistoryDateRangePicker';
import type {
    HistoryFiltersState,
    HistorySortOrder,
} from '@/features/history/types/history.types';
import { ICON_STROKE } from '@/lib/icons/habit-icons';
import { cn } from '@/lib/utils/cn';

const SORT_OPTIONS: readonly { value: HistorySortOrder; label: string }[] = [
    { value: 'newest', label: 'Newest first' },
    { value: 'oldest', label: 'Oldest first' },
] as const;

export interface HistoryFiltersProps {
    filters: HistoryFiltersState;
    habits: readonly Habit[];
    timezone: string;
    activeFilterCount: number;
    onUpdateFilters: (patch: Partial<HistoryFiltersState>) => void;
    onClearFilters: () => void;
}

export function HistoryFilters({
    filters,
    habits,
    timezone,
    activeFilterCount,
    onUpdateFilters,
    onClearFilters,
}: HistoryFiltersProps) {
    const habitSelectId = useId();
    const archivedToggleId = useId();

    const selectedHabit =
        filters.habitId !== null
            ? habits.find((h) => h.id === filters.habitId)
            : undefined;
    const isSelectedHabitArchived = selectedHabit?.status === 'archived';

    return (
        <Card aria-label="History filters" className="space-y-5 p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2 border-b border-border pb-3">
                <div className="flex items-baseline gap-2">
                    <h2 className="text-sm font-semibold text-foreground">
                        Filters
                    </h2>
                    {activeFilterCount > 0 ? (
                        <span className="text-xs font-medium text-primary tabular-nums">
                            · {activeFilterCount} active
                        </span>
                    ) : null}
                </div>

                {activeFilterCount > 0 ? (
                    <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={onClearFilters}
                    >
                        <RotateCcw
                            className="h-3.5 w-3.5 shrink-0"
                            strokeWidth={ICON_STROKE}
                            aria-hidden="true"
                        />
                        <span>Clear filters</span>
                    </Button>
                ) : null}
            </div>

            <div className="space-y-1.5">
                <Label htmlFor={habitSelectId}>Habit</Label>
                <Select
                    id={habitSelectId}
                    value={
                        filters.habitId !== null ? String(filters.habitId) : ''
                    }
                    onChange={(event) => {
                        const raw = event.target.value;
                        const nextId = raw ? Number.parseInt(raw, 10) : null;
                        onUpdateFilters({
                            habitId:
                                nextId && Number.isInteger(nextId)
                                    ? nextId
                                    : null,
                        });
                    }}
                >
                    <option value="">
                        {filters.view === 'periods'
                            ? 'Choose a habit...'
                            : 'All habits'}
                    </option>
                    {habits.map((habit) => (
                        <option key={habit.id} value={String(habit.id)}>
                            {habit.name}
                            {habit.status === 'archived' ? ' (Archived)' : ''}
                        </option>
                    ))}
                </Select>
            </div>

            <HistoryDateRangePicker
                preset={filters.preset}
                from={filters.from}
                to={filters.to}
                timezone={timezone}
                onSelectPreset={(nextPreset) =>
                    onUpdateFilters({
                        preset: nextPreset,
                        from: '',
                        to: '',
                    })
                }
                onApplyCustomRange={(from, to) =>
                    onUpdateFilters({
                        preset: 'custom',
                        from,
                        to,
                    })
                }
            />

            {filters.view === 'activities' ? (
                <>
                    <div className="space-y-1.5">
                        <div className="flex items-center gap-1.5">
                            <ArrowDownUp
                                className="h-3.5 w-3.5 text-muted-foreground"
                                strokeWidth={ICON_STROKE}
                                aria-hidden="true"
                            />
                            <Label>Sort order</Label>
                        </div>
                        <SegmentedControl<HistorySortOrder>
                            ariaLabel="Activity sort order"
                            value={filters.sort}
                            onValueChange={(nextSort) =>
                                onUpdateFilters({ sort: nextSort })
                            }
                            options={SORT_OPTIONS}
                            className="w-full"
                        />
                    </div>

                    <div className="border-t border-border pt-3">
                        <label
                            htmlFor={archivedToggleId}
                            className={cn(
                                'flex min-h-11 items-center justify-between gap-3 rounded-xl px-1 text-sm',
                                isSelectedHabitArchived
                                    ? 'cursor-not-allowed opacity-60'
                                    : 'cursor-pointer',
                            )}
                        >
                            <div className="space-y-0.5">
                                <span className="font-medium text-foreground">
                                    Include archived habits
                                </span>
                                <p className="text-xs text-muted-foreground">
                                    {isSelectedHabitArchived
                                        ? 'Shown because an archived habit is selected.'
                                        : 'Keep historical records from archived habits visible.'}
                                </p>
                            </div>
                            <input
                                id={archivedToggleId}
                                type="checkbox"
                                checked={
                                    isSelectedHabitArchived
                                        ? true
                                        : filters.includeArchived
                                }
                                disabled={isSelectedHabitArchived}
                                onChange={(event) =>
                                    onUpdateFilters({
                                        includeArchived: event.target.checked,
                                    })
                                }
                                className="h-4.5 w-4.5 shrink-0 accent-primary"
                            />
                        </label>
                    </div>
                </>
            ) : null}
        </Card>
    );
}
