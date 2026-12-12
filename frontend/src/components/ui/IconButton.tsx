import type { VariantProps } from 'class-variance-authority';
import type { ComponentProps } from 'react';
import { LoadingSpinner } from '@/components/feedback/LoadingSpinner';
import { buttonVariants } from '@/components/ui/Button';
import { cn } from '@/lib/utils/cn';

const iconSizeClasses = {
    sm: 'min-h-11 min-w-11 p-0',
    md: 'min-h-11 min-w-11 p-0',
    lg: 'min-h-12 min-w-12 p-0',
} as const;

export type IconButtonProps = Omit<ComponentProps<'button'>, 'aria-label'> &
    VariantProps<typeof buttonVariants> & {
        'aria-label': string;
        loading?: boolean;
    };

export function IconButton({
    className,
    type = 'button',
    variant = 'outline',
    size = 'md',
    loading = false,
    disabled,
    children,
    ...props
}: IconButtonProps) {
    const resolvedSize = size ?? 'md';
    return (
        <button
            type={type}
            disabled={disabled || loading}
            aria-busy={loading || undefined}
            className={cn(
                buttonVariants({ variant, size: resolvedSize }),
                iconSizeClasses[resolvedSize],
                className,
            )}
            {...props}
        >
            {loading ? (
                <LoadingSpinner size="sm" label={props['aria-label']} />
            ) : (
                children
            )}
        </button>
    );
}
