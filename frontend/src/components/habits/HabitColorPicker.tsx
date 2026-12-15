import { Check } from 'lucide-react';
import { useEffect, useId, useState } from 'react';
import { Input } from '@/components/ui/Input';
import {
    contrastRatioHex,
    HABIT_PALETTE,
    type HabitPaletteOption,
} from '@/lib/color/habit-color';
import { cn } from '@/lib/utils/cn';

const HEX_COLOR_PATTERN = /^#[0-9A-Fa-f]{6}$/;

export function isValidHexColor(hex: string): boolean {
    return HEX_COLOR_PATTERN.test(hex.trim());
}

export interface HabitColorPickerProps {
    value: string;
    onChange: (hex: string) => void;
    options?: readonly HabitPaletteOption[];
    allowCustomHex?: boolean;
    disabled?: boolean;
    ariaLabel?: string;
    className?: string;
}

export function HabitColorPicker({
    value,
    onChange,
    options = HABIT_PALETTE,
    allowCustomHex = false,
    disabled = false,
    ariaLabel = 'Habit color',
    className,
}: HabitColorPickerProps) {
    const normalizedValue = value.toUpperCase();
    const customInputId = useId();
    const customErrorId = useId();
    const [customDraft, setCustomDraft] = useState(normalizedValue);
    const [customError, setCustomError] = useState<string | null>(null);

    useEffect(() => {
        setCustomDraft(value.toUpperCase());
        setCustomError(null);
    }, [value]);

    const handleCustomHexChange = (nextRaw: string) => {
        setCustomDraft(nextRaw);
        const trimmed = nextRaw.trim();
        const candidate = trimmed.startsWith('#') ? trimmed : `#${trimmed}`;
        if (isValidHexColor(candidate)) {
            setCustomError(null);
            onChange(candidate.toUpperCase());
        } else {
            setCustomError('Enter a 6-digit hex color like #2563EB.');
        }
    };

    const isPaletteMatch = options.some(
        (option) => option.hex.toUpperCase() === normalizedValue,
    );

    return (
        <div className={cn('space-y-3', className)}>
            <div
                role="radiogroup"
                aria-label={ariaLabel}
                className="flex flex-wrap gap-2.5"
            >
                {options.map((option) => {
                    const selected =
                        option.hex.toUpperCase() === normalizedValue;
                    const checkColor =
                        contrastRatioHex(option.hex, '#FFFFFF') >= 4.5
                            ? '#FFFFFF'
                            : '#0F172A';

                    return (
                        <button
                            key={option.id}
                            type="button"
                            role="radio"
                            aria-checked={selected}
                            aria-label={option.label}
                            disabled={disabled}
                            onClick={() => onChange(option.hex)}
                            className={cn(
                                'inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl border transition-transform duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-45',
                                selected
                                    ? 'scale-105 border-foreground ring-2 ring-ring ring-offset-2 ring-offset-surface'
                                    : 'border-border hover:scale-105',
                            )}
                            style={{ backgroundColor: option.hex }}
                        >
                            {selected ? (
                                <Check
                                    className="h-5 w-5 stroke-[2.5]"
                                    style={{ color: checkColor }}
                                    aria-hidden="true"
                                />
                            ) : null}
                        </button>
                    );
                })}
            </div>

            {allowCustomHex ? (
                <div className="space-y-1.5 pt-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                        <label
                            htmlFor={customInputId}
                            className="text-xs font-medium text-muted-foreground"
                        >
                            Custom hex color
                        </label>
                        {!isPaletteMatch && isValidHexColor(normalizedValue) ? (
                            <span className="text-xs font-medium text-foreground">
                                · Custom active
                            </span>
                        ) : null}
                    </div>
                    <div className="flex items-center gap-2.5">
                        <input
                            type="color"
                            aria-label="Choose custom color swatch"
                            disabled={disabled}
                            value={
                                isValidHexColor(normalizedValue)
                                    ? normalizedValue
                                    : '#2563EB'
                            }
                            onChange={(event) => {
                                const next = event.target.value.toUpperCase();
                                setCustomDraft(next);
                                setCustomError(null);
                                onChange(next);
                            }}
                            className="h-11 w-11 shrink-0 cursor-pointer rounded-lg border border-border bg-surface p-1 disabled:cursor-not-allowed disabled:opacity-50"
                        />
                        <Input
                            id={customInputId}
                            type="text"
                            value={customDraft}
                            disabled={disabled}
                            maxLength={7}
                            invalid={Boolean(customError)}
                            aria-describedby={
                                customError ? customErrorId : undefined
                            }
                            placeholder="#2563EB"
                            onChange={(event) =>
                                handleCustomHexChange(event.target.value)
                            }
                            className="max-w-36 font-mono text-sm uppercase"
                        />
                    </div>
                    {customError ? (
                        <p
                            id={customErrorId}
                            role="alert"
                            className="text-xs font-medium text-destructive"
                        >
                            {customError}
                        </p>
                    ) : null}
                </div>
            ) : null}
        </div>
    );
}
