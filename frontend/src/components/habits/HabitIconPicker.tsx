import {
    HABIT_ICON_ITEMS,
    ICON_STROKE,
    type HabitIconOption,
} from '@/lib/icons/habit-icons';
import { cn } from '@/lib/utils/cn';

export interface HabitIconPickerProps {
    value: string;
    onChange: (iconId: string) => void;
    options?: readonly HabitIconOption[];
    disabled?: boolean;
    ariaLabel?: string;
    className?: string;
}

export function HabitIconPicker({
    value,
    onChange,
    options = HABIT_ICON_ITEMS,
    disabled = false,
    ariaLabel = 'Habit icon',
    className,
}: HabitIconPickerProps) {
    return (
        <div
            role="radiogroup"
            aria-label={ariaLabel}
            className={cn('grid grid-cols-4 gap-2 sm:grid-cols-8', className)}
        >
            {options.map((option) => {
                const Icon = option.icon;
                const selected = option.id === value;

                return (
                    <button
                        key={option.id}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        aria-label={option.label}
                        disabled={disabled}
                        onClick={() => onChange(option.id)}
                        className={cn(
                            'inline-flex h-11 w-full min-w-11 cursor-pointer items-center justify-center rounded-xl border transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-45',
                            selected
                                ? 'border-selected-border bg-selected text-selected-foreground'
                                : 'border-border bg-surface text-muted-foreground hover:bg-surface-hover hover:text-foreground',
                        )}
                    >
                        <Icon
                            className="h-5 w-5"
                            strokeWidth={ICON_STROKE}
                            aria-hidden="true"
                        />
                    </button>
                );
            })}
        </div>
    );
}
