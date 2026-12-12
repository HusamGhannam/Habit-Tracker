import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils/cn';

export type SeparatorProps = ComponentProps<'div'> & {
    orientation?: 'horizontal' | 'vertical';
};

export function Separator({
    orientation = 'horizontal',
    className,
    ...props
}: SeparatorProps) {
    return (
        <div
            role="separator"
            aria-orientation={orientation}
            className={cn(
                'shrink-0 bg-border',
                orientation === 'horizontal' ? 'h-px w-full' : 'h-full w-px',
                className,
            )}
            {...props}
        />
    );
}
