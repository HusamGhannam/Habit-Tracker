import { cva, type VariantProps } from 'class-variance-authority';
import type { ComponentProps, ReactNode } from 'react';
import { cn } from '@/lib/utils/cn';

const badgeVariants = cva(
    'inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium leading-tight whitespace-nowrap',
    {
        variants: {
            variant: {
                neutral: 'border-border bg-surface-muted text-muted-foreground',
                primary:
                    'border-selected-border bg-selected text-selected-foreground',
                success:
                    'border-success-border bg-success-bg text-success-foreground',
                warning:
                    'border-warning-border bg-warning-bg text-warning-foreground',
                error: 'border-destructive-border bg-destructive-bg text-destructive-foreground',
                info: 'border-info-border bg-info-bg text-info-foreground',
            },
        },
        defaultVariants: { variant: 'neutral' },
    },
);

export type BadgeProps = ComponentProps<'span'> &
    VariantProps<typeof badgeVariants> & {
        icon?: ReactNode;
    };

export function Badge({
    className,
    variant,
    icon,
    children,
    ...props
}: BadgeProps) {
    return (
        <span className={cn(badgeVariants({ variant }), className)} {...props}>
            {icon ? (
                <span aria-hidden="true" className="inline-flex shrink-0">
                    {icon}
                </span>
            ) : null}
            <span>{children}</span>
        </span>
    );
}
