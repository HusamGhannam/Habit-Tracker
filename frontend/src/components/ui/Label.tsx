import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils/cn';

export type LabelProps = ComponentProps<'label'> & {
    required?: boolean;
    disabled?: boolean;
};

export function Label({
    className,
    required = false,
    disabled = false,
    children,
    ...props
}: LabelProps) {
    return (
        <label
            className={cn(
                'inline-flex items-center gap-1 text-sm font-medium leading-snug text-foreground',
                disabled && 'cursor-not-allowed text-disabled-foreground',
                className,
            )}
            {...props}
        >
            <span>{children}</span>
            {required ? (
                <span aria-hidden="true" className="text-destructive">
                    *
                </span>
            ) : null}
        </label>
    );
}
