import { RotateCcw } from 'lucide-react';
import { useEffect, useId, useState } from 'react';
import { FormFieldError } from '@/components/feedback/FormFieldError';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { Select } from '@/components/ui/Select';
import { Switch } from '@/components/ui/Switch';
import { ANALYTICS_RANGE_OPTIONS } from '@/features/analytics/lib/analyticsFormatting';
import type {
    AnalyticsFiltersState,
    AnalyticsRangePreset,
} from '@/features/analytics/types/analytics.types';
import type { Habit } from '@/features/habits/types/habit.types';
import { getReferenceNowIso } from '@/features/history/hooks/useHistoryFilters';
import {
    addDaysToDateKey,
    formatDateKeyLabel,
    getTrackingDateKey,
    validateLocalDateRange,
} from '@/lib/format/dates';
import { cn } from '@/lib/utils/cn';

export interface AnalyticsFilterBarProps {
    filters: AnalyticsFiltersState;
    habits: readonly Habit[];
    resolvedFrom?: string;
    resolvedTo?: string;
    timezone: string;
    showHabitSelector?: boolean;
    showArchivedToggle?: boolean;
    hasCustomFilters: boolean;
    onSelectRange: (preset: Exclude<AnalyticsRangePreset, 'custom'>) => void;
    onApplyCustomRange: (from: string, to: string) => void;
    onSelectHabit?: (habitId: number | null) => void;
    onToggleIncludeArchived?: (includeArchived: boolean) => void;
    onResetFilters: () => void;
}

export function AnalyticsFilterBar({
    filters,
    habits,
    resolvedFrom,
    resolvedTo,
    timezone,
    showHabitSelector = true,
    showArchivedToggle = true,
    hasCustomFilters,
    onSelectRange,
    onApplyCustomRange,
    onSelectHabit,
    onToggleIncludeArchived,
    onResetFilters,
}: AnalyticsFilterBarProps) {
    const habitSelectId = useId();
    const fromInputId = useId();
    const toInputId = useId();
    const rangeErrorId = useId();

    const todayKey = getTrackingDateKey(getReferenceNowIso(), timezone);

    const [customOpen, setCustomOpen] = useState(filters.range === 'custom');
    const [draftFrom, setDraftFrom] = useState(
        filters.from || addDaysToDateKey(todayKey, -29),
    );
    const [draftTo, setDraftTo] = useState(filters.to || todayKey);
    const [validationError, setValidationError] = useState<string | null>(null);

    useEffect(() => {
        if (filters.range === 'custom') {
            setCustomOpen(true);
            if (filters.from) setDraftFrom(filters.from);
            if (filters.to) setDraftTo(filters.to);
            setValidationError(null);
        } else {
            setCustomOpen(false);
            setValidationError(null);
        }
    }, [filters.range, filters.from, filters.to]);

    const handleOpenCustom = () => {
        setCustomOpen(true);
        setValidationError(null);
        if (!draftFrom || !draftTo) {
            setDraftFrom(resolvedFrom || addDaysToDateKey(todayKey, -29));
            setDraftTo(resolvedTo || todayKey);
        }
    };

    const handleApplyCustom = () => {
        const error = validateLocalDateRange(draftFrom, draftTo);
        if (error) {
            setValidationError(error);
            return;
        }
        setValidationError(null);
        onApplyCustomRange(draftFrom.trim(), draftTo.trim());
    };

    const selectableHabits = habits.filter(
        (habit) => filters.includeArchived || habit.status === 'active',
    );

    const resolvedRangeSummary =
        resolvedFrom && resolvedTo
            ? `${formatDateKeyLabel(resolvedFrom)} – ${formatDateKeyLabel(resolvedTo)}`
            : null;

    return (
        <Card className="space-y-4 p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                    <p className="text-xs font-medium text-muted-foreground">
                        Consistency measures eligible finished periods; activity
                        counts include entries in selected range.
                    </p>
                    <p className="text-xs tabular-nums text-foreground">
                        {resolvedRangeSummary ? (
                            <>
                                Resolved range:{' '}
                                <span className="font-semibold">
                                    {resolvedRangeSummary}
                                </span>{' '}
                                ·{' '}
                            </>
                        ) : null}
                        <span className="text-muted-foreground">
                            Timezone: {timezone}
                        </span>
                    </p>
                </div>

                {hasCustomFilters ? (
                    <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={onResetFilters}
                    >
                        <RotateCcw
                            className="h-4 w-4 shrink-0"
                            aria-hidden="true"
                        />
                        <span>Reset filters</span>
                    </Button>
                ) : null}
            </div>

            <div className="space-y-3">
                <div className="space-y-1.5">
                    <Label>Date range</Label>
                    <div
                        role="group"
                        aria-label="Analytics date range presets"
                        className="flex flex-wrap gap-1.5"
                    >
                        {ANALYTICS_RANGE_OPTIONS.map((item) => {
                            const selected =
                                item.value === 'custom'
                                    ? customOpen || filters.range === 'custom'
                                    : !customOpen &&
                                      filters.range === item.value;

                            return (
                                <button
                                    key={item.value}
                                    type="button"
                                    aria-pressed={selected}
                                    onClick={() => {
                                        if (item.value === 'custom') {
                                            handleOpenCustom();
                                        } else {
                                            setCustomOpen(false);
                                            setValidationError(null);
                                            onSelectRange(item.value);
                                        }
                                    }}
                                    className={cn(
                                        'inline-flex min-h-11 cursor-pointer items-center justify-center rounded-xl border px-3 text-xs font-medium whitespace-nowrap transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
                                        selected
                                            ? 'border-primary bg-primary-subtle text-primary'
                                            : 'border-border bg-surface text-foreground hover:bg-surface-hover',
                                    )}
                                >
                                    {item.label}
                                </button>
                            );
                        })}
                    </div>
                </div>

                {customOpen ? (
                    <div className="space-y-3 rounded-xl border border-border bg-surface-muted/40 p-3.5">
                        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 lg:items-end">
                            <div className="space-y-1">
                                <Label htmlFor={fromInputId}>From</Label>
                                <Input
                                    id={fromInputId}
                                    type="date"
                                    value={draftFrom}
                                    max={todayKey}
                                    invalid={Boolean(validationError)}
                                    aria-describedby={
                                        validationError
                                            ? rangeErrorId
                                            : undefined
                                    }
                                    onChange={(event) => {
                                        setDraftFrom(event.target.value);
                                        setValidationError(null);
                                    }}
                                />
                            </div>
                            <div className="space-y-1">
                                <Label htmlFor={toInputId}>To</Label>
                                <Input
                                    id={toInputId}
                                    type="date"
                                    value={draftTo}
                                    max={todayKey}
                                    invalid={Boolean(validationError)}
                                    aria-describedby={
                                        validationError
                                            ? rangeErrorId
                                            : undefined
                                    }
                                    onChange={(event) => {
                                        setDraftTo(event.target.value);
                                        setValidationError(null);
                                    }}
                                />
                            </div>
                            <div className="flex justify-end sm:col-span-2 lg:col-span-1 lg:justify-start">
                                <Button
                                    type="button"
                                    variant="primary"
                                    size="md"
                                    onClick={handleApplyCustom}
                                >
                                    Apply range
                                </Button>
                            </div>
                        </div>

                        <FormFieldError
                            id={rangeErrorId}
                            message={validationError ?? undefined}
                        />
                    </div>
                ) : null}

                {showHabitSelector || showArchivedToggle ? (
                    <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-end sm:justify-between">
                        {showHabitSelector && onSelectHabit ? (
                            <div className="w-full space-y-1.5 sm:max-w-xs">
                                <Label htmlFor={habitSelectId}>Habit</Label>
                                <Select
                                    id={habitSelectId}
                                    value={
                                        filters.habitId === null
                                            ? 'all'
                                            : String(filters.habitId)
                                    }
                                    onChange={(event) => {
                                        const raw = event.target.value;
                                        if (raw === 'all') {
                                            onSelectHabit(null);
                                        } else {
                                            const parsed = Number.parseInt(
                                                raw,
                                                10,
                                            );
                                            if (
                                                Number.isInteger(parsed) &&
                                                parsed > 0
                                            ) {
                                                onSelectHabit(parsed);
                                            }
                                        }
                                    }}
                                >
                                    <option value="all">All habits</option>
                                    {selectableHabits.map((habit) => (
                                        <option
                                            key={habit.id}
                                            value={String(habit.id)}
                                        >
                                            {habit.name}
                                            {habit.status === 'archived'
                                                ? ' (Archived)'
                                                : ''}
                                        </option>
                                    ))}
                                </Select>
                            </div>
                        ) : null}

                        {showArchivedToggle && onToggleIncludeArchived ? (
                            <Switch
                                id="analytics-include-archived"
                                checked={filters.includeArchived}
                                onCheckedChange={onToggleIncludeArchived}
                                label="Include archived habits"
                            />
                        ) : null}
                    </div>
                ) : null}
            </div>
        </Card>
    );
}
