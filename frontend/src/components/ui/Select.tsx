import { ChevronDown } from 'lucide-react';
import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils/cn';

export type SelectProps = ComponentProps<'select'> & {
    invalid?: boolean;
};

export function Select({
    className,
    invalid = false,
    children,
    ...props
}: SelectProps) {
    return (
        <div className="relative w-full">
            <select
                aria-invalid={invalid || props['aria-invalid'] || undefined}
                className={cn(
                    'min-h-11 w-full appearance-none rounded-lg border bg-surface py-2 pr-10 pl-3.5 text-base text-foreground transition-colors duration-150 focus:outline-none disabled:cursor-not-allowed disabled:border-disabled-border disabled:bg-disabled disabled:text-disabled-foreground',
                    invalid
                        ? 'border-destructive focus:border-destructive'
                        : 'border-border focus:border-primary',
                    className,
                )}
                {...props}
            >
                {children}
            </select>
            <ChevronDown
                className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
            />
        </div>
    );
}
