import { Check, ChevronDown, Clock, Search, X } from 'lucide-react';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Input } from '@/components/ui/Input';
import {
    detectDeviceTimezone,
    formatCurrentLocalTimeInZone,
    formatTimezoneDisplayName,
    getAvailableTimezones,
    type TimezoneOption,
} from '@/lib/timezones/timezones';
import { cn } from '@/lib/utils/cn';

export interface TimezoneSelectorProps {
    id?: string;
    label?: string;
    description?: string;
    error?: string;
    value: string;
    onChange: (timezone: string) => void;
    disabled?: boolean;
    showDeviceSuggestion?: boolean;
    className?: string;
}

export function TimezoneSelector({
    id,
    label = 'Tracking timezone',
    description,
    error,
    value,
    onChange,
    disabled = false,
    showDeviceSuggestion = true,
    className,
}: TimezoneSelectorProps) {
    const generatedId = useId();
    const controlId = id ?? generatedId;
    const errorId = `${controlId}-error`;
    const descriptionId = `${controlId}-description`;

    const [pickerOpen, setPickerOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const searchInputRef = useRef<HTMLInputElement>(null);

    const allTimezones = useMemo(() => getAvailableTimezones(), []);
    const deviceTimezone = useMemo(() => detectDeviceTimezone(), []);

    const selectedOption = useMemo<TimezoneOption | null>(() => {
        if (!value) return null;
        return (
            allTimezones.find((option) => option.id === value) ?? {
                id: value,
                region: value.split('/')[0] ?? 'Custom',
                label: formatTimezoneDisplayName(value),
                offsetLabel: 'IANA zone',
                searchText: value.toLowerCase(),
            }
        );
    }, [allTimezones, value]);

    const filteredOptions = useMemo(() => {
        const trimmed = searchQuery.trim().toLowerCase();
        if (!trimmed) {
            return allTimezones.slice(0, 120);
        }
        return allTimezones
            .filter((option) => option.searchText.includes(trimmed))
            .slice(0, 120);
    }, [allTimezones, searchQuery]);

    useEffect(() => {
        if (pickerOpen) {
            const frame = requestAnimationFrame(() => {
                searchInputRef.current?.focus();
            });
            return () => cancelAnimationFrame(frame);
        } else {
            setSearchQuery('');
        }
    }, [pickerOpen]);

    const showSuggestion =
        showDeviceSuggestion &&
        deviceTimezone !== null &&
        deviceTimezone !== value;

    const currentLocalPreview = value
        ? formatCurrentLocalTimeInZone(value)
        : null;

    return (
        <div className={cn('space-y-2', className)}>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
                <label
                    htmlFor={controlId}
                    className="block text-sm font-medium text-foreground"
                >
                    {label}
                </label>
                {currentLocalPreview ? (
                    <span className="text-xs text-muted-foreground tabular-nums">
                        Local time · {currentLocalPreview}
                    </span>
                ) : null}
            </div>

            <button
                id={controlId}
                type="button"
                disabled={disabled}
                aria-haspopup="dialog"
                aria-expanded={pickerOpen}
                aria-invalid={Boolean(error) || undefined}
                aria-describedby={
                    [description ? descriptionId : null, error ? errorId : null]
                        .filter(Boolean)
                        .join(' ') || undefined
                }
                onClick={() => setPickerOpen(true)}
                className={cn(
                    'flex min-h-11 w-full cursor-pointer items-center justify-between gap-3 rounded-lg border bg-surface px-3.5 py-2.5 text-left transition-colors duration-150 focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:border-disabled-border disabled:bg-disabled disabled:text-disabled-foreground',
                    error
                        ? 'border-destructive focus-visible:border-destructive'
                        : 'border-border hover:border-border-strong',
                )}
            >
                <span className="flex min-w-0 items-center gap-2.5">
                    <Clock
                        className="h-4 w-4 shrink-0 text-muted-foreground"
                        aria-hidden="true"
                    />
                    <span className="min-w-0">
                        <span className="block truncate text-base font-medium text-foreground">
                            {selectedOption
                                ? selectedOption.id
                                : 'Select IANA timezone'}
                        </span>
                        {selectedOption ? (
                            <span className="block truncate text-xs text-muted-foreground">
                                {selectedOption.label} ·{' '}
                                {selectedOption.offsetLabel}
                            </span>
                        ) : null}
                    </span>
                </span>
                <ChevronDown
                    className="h-4 w-4 shrink-0 text-muted-foreground"
                    aria-hidden="true"
                />
            </button>

            {description ? (
                <p
                    id={descriptionId}
                    className="text-xs leading-relaxed text-muted-foreground"
                >
                    {description}
                </p>
            ) : null}

            {showSuggestion && !disabled ? (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-surface-muted/60 px-3 py-2 text-xs">
                    <span className="text-muted-foreground">
                        Device timezone detected:{' '}
                        <span className="font-medium text-foreground">
                            {deviceTimezone}
                        </span>
                    </span>
                    <button
                        type="button"
                        onClick={() => onChange(deviceTimezone)}
                        className="inline-flex min-h-11 cursor-pointer items-center rounded-md px-3 font-medium text-primary transition-colors hover:bg-surface-hover"
                    >
                        Use device timezone
                    </button>
                </div>
            ) : null}

            {error ? (
                <p
                    id={errorId}
                    role="alert"
                    className="text-sm font-medium text-destructive"
                >
                    {error}
                </p>
            ) : null}

            <Dialog
                open={pickerOpen}
                onClose={() => setPickerOpen(false)}
                title="Select tracking timezone"
                description="Choose an IANA timezone to define daily, weekly, and monthly boundaries."
                className="max-w-lg"
                footer={
                    <Button
                        variant="outline"
                        onClick={() => setPickerOpen(false)}
                    >
                        Cancel
                    </Button>
                }
            >
                <div className="space-y-3">
                    <div className="relative">
                        <Search
                            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                            aria-hidden="true"
                        />
                        <Input
                            ref={searchInputRef}
                            type="search"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Search city, region, or UTC offset (e.g. New York, Tokyo)"
                            aria-label="Search timezones"
                            className="pr-10 pl-9"
                        />
                        {searchQuery ? (
                            <button
                                type="button"
                                onClick={() => setSearchQuery('')}
                                aria-label="Clear search"
                                className="absolute top-1/2 right-1.5 inline-flex min-h-10 min-w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-muted-foreground hover:bg-surface-hover hover:text-foreground"
                            >
                                <X className="h-4 w-4" aria-hidden="true" />
                            </button>
                        ) : null}
                    </div>

                    {showSuggestion ? (
                        <button
                            type="button"
                            onClick={() => {
                                onChange(deviceTimezone);
                                setPickerOpen(false);
                            }}
                            className="flex min-h-11 w-full cursor-pointer items-center justify-between rounded-xl border border-selected-border bg-selected/60 px-3.5 py-2.5 text-left text-sm transition-colors hover:bg-selected"
                        >
                            <span>
                                <span className="block font-medium text-foreground">
                                    Use detected device timezone
                                </span>
                                <span className="block text-xs text-muted-foreground">
                                    {deviceTimezone}
                                </span>
                            </span>
                            <span className="text-xs font-semibold text-primary">
                                Select
                            </span>
                        </button>
                    ) : null}

                    <div
                        role="listbox"
                        aria-label="Available IANA timezones"
                        className="max-h-72 divide-y divide-border overflow-y-auto rounded-xl border border-border"
                    >
                        {filteredOptions.length === 0 ? (
                            <div className="p-6 text-center text-sm text-muted-foreground">
                                No timezones matched “{searchQuery}”. Try a city
                                or region name such as Europe/London or
                                America/Chicago.
                            </div>
                        ) : (
                            filteredOptions.map((option) => {
                                const selected = option.id === value;
                                return (
                                    <button
                                        key={option.id}
                                        type="button"
                                        role="option"
                                        aria-selected={selected}
                                        onClick={() => {
                                            onChange(option.id);
                                            setPickerOpen(false);
                                        }}
                                        className={cn(
                                            'flex min-h-12 w-full cursor-pointer items-center justify-between gap-3 px-3.5 py-2.5 text-left transition-colors',
                                            selected
                                                ? 'bg-selected/70 text-foreground'
                                                : 'hover:bg-surface-hover',
                                        )}
                                    >
                                        <span className="min-w-0">
                                            <span className="block truncate text-sm font-medium text-foreground">
                                                {option.id}
                                            </span>
                                            <span className="block truncate text-xs text-muted-foreground">
                                                {option.region} · {option.label}
                                            </span>
                                        </span>
                                        <span className="flex shrink-0 items-center gap-2">
                                            <span className="text-xs text-muted-foreground tabular-nums">
                                                {option.offsetLabel}
                                            </span>
                                            {selected ? (
                                                <Check
                                                    className="h-4 w-4 text-primary"
                                                    aria-hidden="true"
                                                />
                                            ) : null}
                                        </span>
                                    </button>
                                );
                            })
                        )}
                    </div>
                </div>
            </Dialog>
        </div>
    );
}
