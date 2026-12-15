import { Clock } from 'lucide-react';
import { useId, useMemo } from 'react';
import { FormFieldError } from '@/components/feedback/FormFieldError';
import { InlineAlert } from '@/components/feedback/InlineAlert';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import type {
    AmbiguousOffsetChoice,
    TimestampMode,
} from '@/features/entries/schemas/activityForm.schema';
import {
    formatIsoAsDateAndTimeInZone,
    resolveZonedDateTime,
} from '@/lib/format/dates';
import { ICON_STROKE } from '@/lib/icons/habit-icons';
import { cn } from '@/lib/utils/cn';

const MODE_OPTIONS: readonly { value: TimestampMode; label: string }[] = [
    { value: 'now', label: 'Just now' },
    { value: 'earlier', label: 'Earlier' },
] as const;

export interface ActivityTimestampPickerProps {
    mode: TimestampMode;
    onModeChange: (mode: TimestampMode) => void;
    date: string;
    onDateChange: (value: string) => void;
    time: string;
    onTimeChange: (value: string) => void;
    ambiguousOffsetChoice: AmbiguousOffsetChoice;
    onAmbiguousOffsetChoiceChange: (choice: AmbiguousOffsetChoice) => void;
    timezone: string;
    disabled?: boolean;
    hideModeToggle?: boolean;
    dateError?: string;
    timeError?: string;
}

export function ActivityTimestampPicker({
    mode,
    onModeChange,
    date,
    onDateChange,
    time,
    onTimeChange,
    ambiguousOffsetChoice,
    onAmbiguousOffsetChoiceChange,
    timezone,
    disabled = false,
    hideModeToggle = false,
    dateError,
    timeError,
}: ActivityTimestampPickerProps) {
    const dateInputId = useId();
    const timeInputId = useId();
    const dateErrorId = useId();
    const timeErrorId = useId();

    const effectiveMode: TimestampMode = hideModeToggle ? 'earlier' : mode;

    const resolution = useMemo(() => {
        if (effectiveMode !== 'earlier') return null;
        return resolveZonedDateTime(date, time, timezone);
    }, [effectiveMode, date, time, timezone]);

    const applyRelativeDate = (daysAgo: 0 | 1) => {
        if (disabled) return;
        const baseMs = import.meta.env.DEV
            ? Date.parse('2026-12-09T14:30:00Z')
            : Date.now();
        const targetIso = new Date(baseMs - daysAgo * 86_400_000).toISOString();
        const wall = formatIsoAsDateAndTimeInZone(targetIso, timezone);
        onDateChange(wall.date);
    };

    const maxDateInZone = useMemo(() => {
        const baseMs = import.meta.env.DEV
            ? Math.max(Date.now(), Date.parse('2026-12-09T14:30:00Z'))
            : Date.now();
        return formatIsoAsDateAndTimeInZone(
            new Date(baseMs).toISOString(),
            timezone,
        ).date;
    }, [timezone]);

    return (
        <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <Label>When did this happen?</Label>
                <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Clock
                        className="h-3.5 w-3.5 shrink-0"
                        strokeWidth={ICON_STROKE}
                        aria-hidden="true"
                    />
                    <span>{timezone}</span>
                </span>
            </div>

            {!hideModeToggle ? (
                <SegmentedControl<TimestampMode>
                    ariaLabel="Activity timing"
                    value={mode}
                    onValueChange={(next) => {
                        if (!disabled) onModeChange(next);
                    }}
                    options={MODE_OPTIONS.map((opt) => ({
                        ...opt,
                        disabled,
                    }))}
                />
            ) : null}

            {effectiveMode === 'now' ? (
                <p className="text-xs leading-relaxed text-muted-foreground">
                    Recorded immediately at the moment your request reaches the
                    server.
                </p>
            ) : (
                <div className="space-y-3 rounded-xl border border-border bg-surface-muted/40 p-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-xs font-medium text-muted-foreground">
                            Backdate in {timezone}
                        </p>
                        <div className="flex items-center gap-1.5">
                            <button
                                type="button"
                                disabled={disabled}
                                onClick={() => applyRelativeDate(0)}
                                className="min-h-11 cursor-pointer rounded-lg border border-border bg-surface px-3 text-xs font-medium text-foreground transition-colors hover:bg-surface-hover disabled:opacity-50"
                            >
                                Today
                            </button>
                            <button
                                type="button"
                                disabled={disabled}
                                onClick={() => applyRelativeDate(1)}
                                className="min-h-11 cursor-pointer rounded-lg border border-border bg-surface px-3 text-xs font-medium text-foreground transition-colors hover:bg-surface-hover disabled:opacity-50"
                            >
                                Yesterday
                            </button>
                        </div>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                        <div className="space-y-1">
                            <Label htmlFor={dateInputId} required>
                                Date
                            </Label>
                            <Input
                                id={dateInputId}
                                type="date"
                                value={date}
                                max={maxDateInZone}
                                disabled={disabled}
                                invalid={Boolean(dateError)}
                                aria-describedby={
                                    dateError ? dateErrorId : undefined
                                }
                                onChange={(e) => onDateChange(e.target.value)}
                            />
                            <FormFieldError
                                id={dateErrorId}
                                message={dateError}
                            />
                        </div>

                        <div className="space-y-1">
                            <Label htmlFor={timeInputId} required>
                                Time
                            </Label>
                            <Input
                                id={timeInputId}
                                type="time"
                                value={time}
                                disabled={disabled}
                                invalid={Boolean(timeError)}
                                aria-describedby={
                                    timeError ? timeErrorId : undefined
                                }
                                onChange={(e) => onTimeChange(e.target.value)}
                            />
                            <FormFieldError
                                id={timeErrorId}
                                message={timeError}
                            />
                        </div>
                    </div>

                    {resolution?.status === 'ambiguous' ? (
                        <div
                            role="radiogroup"
                            aria-label="Choose clock occurrence"
                            className="space-y-2 rounded-xl border border-warning/40 bg-warning/10 p-3"
                        >
                            <p className="text-xs font-medium text-foreground">
                                This local time occurred twice due to a daylight
                                saving fallback. Choose which occurrence to
                                record:
                            </p>
                            <div className="grid gap-2 sm:grid-cols-2">
                                {resolution.options.map((opt, idx) => {
                                    const choice: AmbiguousOffsetChoice =
                                        idx === 0 ? 'first' : 'second';
                                    const selected =
                                        ambiguousOffsetChoice === choice;
                                    return (
                                        <button
                                            key={opt.iso}
                                            type="button"
                                            role="radio"
                                            aria-checked={selected}
                                            disabled={disabled}
                                            onClick={() =>
                                                onAmbiguousOffsetChoiceChange(
                                                    choice,
                                                )
                                            }
                                            className={cn(
                                                'flex min-h-11 cursor-pointer flex-col items-start justify-center rounded-lg border px-3 py-2 text-left text-xs transition-colors',
                                                selected
                                                    ? 'border-primary bg-surface font-semibold text-foreground'
                                                    : 'border-border bg-surface/70 text-muted-foreground hover:bg-surface',
                                            )}
                                        >
                                            <span>
                                                {idx === 0
                                                    ? 'First occurrence'
                                                    : 'Second occurrence'}
                                            </span>
                                            <span className="tabular-nums text-muted-foreground">
                                                {opt.zoneShortName
                                                    ? `${opt.zoneShortName} (${opt.offsetLabel})`
                                                    : opt.offsetLabel}
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    ) : resolution?.status === 'nonexistent' ? (
                        <InlineAlert
                            tone="warning"
                            title="Skipped clock time"
                            description={resolution.message}
                        />
                    ) : null}
                </div>
            )}
        </div>
    );
}
