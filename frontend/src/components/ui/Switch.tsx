import { useId } from 'react';
import { cn } from '@/lib/utils/cn';

export interface SwitchProps {
    checked: boolean;
    onCheckedChange: (checked: boolean) => void;
    label: string;
    description?: string;
    disabled?: boolean;
    id?: string;
    className?: string;
}

export function Switch({
    checked,
    onCheckedChange,
    label,
    description,
    disabled = false,
    id,
    className,
}: SwitchProps) {
    const generatedId = useId();
    const switchId = id ?? generatedId;

    return (
        <div
            className={cn(
                'flex min-h-11 items-center justify-between gap-4 py-1',
                disabled && 'opacity-60',
                className,
            )}
        >
            <label
                htmlFor={switchId}
                className={cn(
                    'min-w-0 flex-1 space-y-0.5 select-none',
                    disabled ? 'cursor-not-allowed' : 'cursor-pointer',
                )}
            >
                <span className="block text-sm font-medium leading-snug text-foreground">
                    {label}
                </span>
                {description ? (
                    <span className="block text-xs leading-relaxed text-muted-foreground">
                        {description}
                    </span>
                ) : null}
            </label>
            <button
                id={switchId}
                type="button"
                role="switch"
                aria-checked={checked}
                disabled={disabled}
                onClick={() => onCheckedChange(!checked)}
                className={cn(
                    'relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
                    disabled ? 'cursor-not-allowed' : 'cursor-pointer',
                    checked
                        ? 'border-primary bg-primary'
                        : 'border-border-strong bg-surface-muted',
                )}
            >
                <span
                    aria-hidden="true"
                    className={cn(
                        'pointer-events-none inline-block h-5 w-5 rounded-full bg-surface shadow-sm transition-transform duration-150',
                        checked ? 'translate-x-6' : 'translate-x-1',
                    )}
                />
            </button>
        </div>
    );
}
