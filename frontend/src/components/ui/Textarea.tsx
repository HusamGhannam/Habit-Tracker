import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils/cn';

export type TextareaProps = ComponentProps<'textarea'> & {
    invalid?: boolean;
};

export function Textarea({
    className,
    invalid = false,
    ...props
}: TextareaProps) {
    return (
        <textarea
            aria-invalid={invalid || props['aria-invalid'] || undefined}
            className={cn(
                'min-h-24 w-full rounded-lg border bg-surface px-3.5 py-2.5 text-base text-foreground placeholder:text-muted-foreground transition-colors duration-150 focus:outline-none disabled:cursor-not-allowed disabled:border-disabled-border disabled:bg-disabled disabled:text-disabled-foreground',
                invalid
                    ? 'border-destructive focus:border-destructive'
                    : 'border-border focus:border-primary',
                className,
            )}
            {...props}
        />
    );
}
