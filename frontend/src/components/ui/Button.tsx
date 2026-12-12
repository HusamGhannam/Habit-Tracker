import { cva, type VariantProps } from 'class-variance-authority';
import type { ComponentProps } from 'react';
import { LoadingSpinner } from '@/components/feedback/LoadingSpinner';
import { cn } from '@/lib/utils/cn';

export const buttonVariants = cva(
    'inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 rounded-lg font-medium transition-colors duration-150 cursor-pointer disabled:pointer-events-none disabled:bg-disabled disabled:text-disabled-foreground disabled:border-disabled-border',
    {
        variants: {
            variant: {
                primary:
                    'bg-primary text-primary-foreground hover:bg-primary-hover active:bg-primary-active',
                secondary:
                    'bg-surface-muted text-foreground hover:bg-surface-hover active:bg-surface-active',
                outline:
                    'border border-border bg-surface text-foreground hover:bg-surface-hover active:bg-surface-active',
                ghost: 'text-foreground hover:bg-surface-hover active:bg-surface-active disabled:bg-transparent',
                destructive:
                    'bg-destructive text-white hover:opacity-92 active:opacity-85',
            },
            size: {
                sm: 'min-h-11 px-3.5 text-sm',
                md: 'min-h-11 px-4 text-sm',
                lg: 'min-h-12 px-5 text-base',
            },
        },
        defaultVariants: { variant: 'primary', size: 'md' },
    },
);

export type ButtonProps = ComponentProps<'button'> &
    VariantProps<typeof buttonVariants> & {
        loading?: boolean;
    };

export function Button({
    className,
    type = 'button',
    variant,
    size,
    loading = false,
    disabled,
    children,
    ...props
}: ButtonProps) {
    return (
        <button
            type={type}
            disabled={disabled || loading}
            aria-busy={loading || undefined}
            className={cn(buttonVariants({ variant, size }), className)}
            {...props}
        >
            {loading ? <LoadingSpinner size="sm" label="Working" /> : null}
            {children}
        </button>
    );
}
