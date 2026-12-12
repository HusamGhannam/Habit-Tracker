import { Check, Minus } from 'lucide-react';
import { useEffect, useId, useRef, type ComponentProps } from 'react';
import { cn } from '@/lib/utils/cn';

export type CheckboxProps = Omit<ComponentProps<'input'>, 'type'> & {
    label: string;
    description?: string;
    indeterminate?: boolean;
    invalid?: boolean;
};

export function Checkbox({
    id,
    className,
    label,
    description,
    checked,
    defaultChecked,
    indeterminate = false,
    disabled = false,
    invalid = false,
    ...props
}: CheckboxProps) {
    const generatedId = useId();
    const inputId = id ?? generatedId;
    const inputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (inputRef.current) {
            inputRef.current.indeterminate = indeterminate;
        }
    }, [indeterminate]);

    return (
        <label
            htmlFor={inputId}
            className={cn(
                'group inline-flex min-h-11 items-start gap-3 py-1.5 select-none',
                disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer',
                className,
            )}
        >
            <span className="relative mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center">
                <input
                    ref={inputRef}
                    id={inputId}
                    type="checkbox"
                    checked={checked}
                    defaultChecked={defaultChecked}
                    disabled={disabled}
                    aria-invalid={invalid || undefined}
                    className="peer sr-only"
                    {...props}
                />
                <span
                    aria-hidden="true"
                    className={cn(
                        'flex h-5 w-5 items-center justify-center rounded-md border transition-colors duration-150 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring',
                        invalid
                            ? 'border-destructive bg-surface'
                            : 'border-border-strong bg-surface group-hover:border-primary',
                        'peer-checked:border-primary peer-checked:bg-primary peer-checked:text-primary-foreground',
                        indeterminate &&
                            'border-primary bg-primary text-primary-foreground',
                        'peer-disabled:border-disabled-border peer-disabled:bg-disabled',
                    )}
                >
                    {indeterminate ? (
                        <Minus
                            className="h-3.5 w-3.5 stroke-[2.5]"
                            aria-hidden="true"
                        />
                    ) : (
                        <Check
                            className={cn(
                                'h-3.5 w-3.5 stroke-[2.5] opacity-0 transition-opacity',
                                'peer-checked:opacity-100',
                                checked ? 'opacity-100' : undefined,
                            )}
                            aria-hidden="true"
                        />
                    )}
                </span>
            </span>
            <span className="min-w-0 space-y-0.5">
                <span className="block text-sm font-medium leading-snug text-foreground">
                    {label}
                </span>
                {description ? (
                    <span className="block text-xs leading-relaxed text-muted-foreground">
                        {description}
                    </span>
                ) : null}
            </span>
        </label>
    );
}
