import { useEffect, useId, useState } from 'react';
import { FormFieldError } from '@/components/feedback/FormFieldError';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { getReferenceNowIso } from '@/features/history/hooks/useHistoryFilters';
import type { HistoryDatePreset } from '@/features/history/types/history.types';
import {
    addDaysToDateKey,
    getTrackingDateKey,
    validateLocalDateRange,
} from '@/lib/format/dates';
import { cn } from '@/lib/utils/cn';

const DATE_PRESETS: readonly { value: HistoryDatePreset; label: string }[] = [
    { value: 'all', label: 'All history' },
    { value: 'today', label: 'Today' },
    { value: '7d', label: 'Last 7 days' },
    { value: '30d', label: 'Last 30 days' },
    { value: 'month', label: 'This month' },
    { value: 'custom', label: 'Custom range' },
] as const;

export interface HistoryDateRangePickerProps {
    preset: HistoryDatePreset;
    from: string;
    to: string;
    timezone: string;
    onSelectPreset: (preset: Exclude<HistoryDatePreset, 'custom'>) => void;
    onApplyCustomRange: (from: string, to: string) => void;
}

export function HistoryDateRangePicker({
    preset,
    from,
    to,
    timezone,
    onSelectPreset,
    onApplyCustomRange,
}: HistoryDateRangePickerProps) {
    const fromInputId = useId();
    const toInputId = useId();
    const rangeErrorId = useId();

    const [customOpen, setCustomOpen] = useState(preset === 'custom');
    const [draftFrom, setDraftFrom] = useState(from);
    const [draftTo, setDraftTo] = useState(to);
    const [validationError, setValidationError] = useState<string | null>(null);

    useEffect(() => {
        if (preset === 'custom') {
            setCustomOpen(true);
            if (from) setDraftFrom(from);
            if (to) setDraftTo(to);
            setValidationError(null);
        } else {
            setCustomOpen(false);
            setValidationError(null);
        }
    }, [preset, from, to]);

    const todayKey = getTrackingDateKey(getReferenceNowIso(), timezone);

    const handleOpenCustom = () => {
        setCustomOpen(true);
        setValidationError(null);
        if (!draftFrom || !draftTo) {
            setDraftFrom(from || addDaysToDateKey(todayKey, -6));
            setDraftTo(to || todayKey);
        }
    };

    const handleApply = () => {
        const err = validateLocalDateRange(draftFrom, draftTo);
        if (err) {
            setValidationError(err);
            return;
        }
        setValidationError(null);
        onApplyCustomRange(draftFrom.trim(), draftTo.trim());
    };

    return (
        <div className="space-y-2.5">
            <Label>Date range ({timezone})</Label>

            <div
                role="group"
                aria-label="Date range presets"
                className="flex flex-wrap gap-1.5"
            >
                {DATE_PRESETS.map((item) => {
                    const isSelected =
                        item.value === 'custom'
                            ? customOpen || preset === 'custom'
                            : !customOpen && preset === item.value;

                    return (
                        <button
                            key={item.value}
                            type="button"
                            aria-pressed={isSelected}
                            onClick={() => {
                                if (item.value === 'custom') {
                                    handleOpenCustom();
                                } else {
                                    setCustomOpen(false);
                                    setValidationError(null);
                                    onSelectPreset(item.value);
                                }
                            }}
                            className={cn(
                                'inline-flex min-h-11 cursor-pointer items-center justify-center rounded-xl border px-3 text-xs font-medium whitespace-nowrap transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
                                isSelected
                                    ? 'border-primary bg-primary-subtle text-primary'
                                    : 'border-border bg-surface text-foreground hover:bg-surface-hover',
                            )}
                        >
                            {item.label}
                        </button>
                    );
                })}
            </div>

            {customOpen ? (
                <div className="space-y-3 rounded-xl border border-border bg-surface-muted/40 p-3">
                    <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                        <div className="space-y-1">
                            <Label htmlFor={fromInputId}>From</Label>
                            <Input
                                id={fromInputId}
                                type="date"
                                value={draftFrom}
                                max={todayKey}
                                invalid={Boolean(validationError)}
                                aria-describedby={
                                    validationError ? rangeErrorId : undefined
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
                                    validationError ? rangeErrorId : undefined
                                }
                                onChange={(event) => {
                                    setDraftTo(event.target.value);
                                    setValidationError(null);
                                }}
                            />
                        </div>
                    </div>

                    <FormFieldError
                        id={rangeErrorId}
                        message={validationError ?? undefined}
                    />

                    <div className="flex justify-end">
                        <Button
                            type="button"
                            size="sm"
                            variant="primary"
                            onClick={handleApply}
                        >
                            Apply range
                        </Button>
                    </div>
                </div>
            ) : null}
        </div>
    );
}
