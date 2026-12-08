import { cva, type VariantProps } from 'class-variance-authority';
import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils/cn';

const button = cva(
    'inline-flex min-h-11 items-center justify-center rounded-md px-4 text-sm font-semibold disabled:opacity-50',
    {
        variants: {
            variant: {
                primary: 'bg-primary text-primary-foreground',
                secondary: 'border border-border bg-surface text-foreground',
            },
        },
        defaultVariants: { variant: 'primary' },
    },
);

type ButtonProps = ComponentProps<'button'> & VariantProps<typeof button>;

export function Button({
    className,
    type = 'button',
    variant,
    ...props
}: ButtonProps) {
    return (
        <button
            type={type}
            className={cn(button({ variant }), className)}
            {...props}
        />
    );
}
