import { cn } from '@/lib/utils/cn';

export interface SegmentedControlOption<T extends string = string> {
    value: T;
    label: string;
    disabled?: boolean;
}

export interface SegmentedControlProps<T extends string = string> {
    options: readonly SegmentedControlOption<T>[];
    value: T;
    onValueChange: (value: T) => void;
    ariaLabel: string;
    className?: string;
}

export function SegmentedControl<T extends string>({
    options,
    value,
    onValueChange,
    ariaLabel,
    className,
}: SegmentedControlProps<T>) {
    return (
        <div
            role="group"
            aria-label={ariaLabel}
            className={cn(
                'inline-flex flex-wrap items-center gap-1 rounded-xl border border-border bg-surface-muted p-1',
                className,
            )}
        >
            {options.map((option) => {
                const active = option.value === value;
                return (
                    <button
                        key={option.value}
                        type="button"
                        aria-pressed={active}
                        disabled={option.disabled}
                        onClick={() => onValueChange(option.value)}
                        className={cn(
                            'min-h-11 shrink-0 cursor-pointer rounded-lg px-3.5 text-sm font-medium whitespace-nowrap transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-45',
                            active
                                ? 'bg-surface text-foreground shadow-[var(--shadow-sm)]'
                                : 'text-muted-foreground hover:text-foreground',
                        )}
                    >
                        {option.label}
                    </button>
                );
            })}
        </div>
    );
}
