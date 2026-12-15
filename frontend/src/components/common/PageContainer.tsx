import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils/cn';

const sizeClasses = {
    narrow: 'max-w-2xl',
    default: 'max-w-5xl',
    wide: 'max-w-7xl',
} as const;

export type PageContainerProps = ComponentProps<'div'> & {
    size?: keyof typeof sizeClasses;
};

export function PageContainer({
    size = 'default',
    className,
    children,
    ...props
}: PageContainerProps) {
    return (
        <div
            className={cn(
                'mx-auto w-full space-y-6 px-4 py-6 sm:space-y-8 sm:px-6 sm:py-8 lg:px-8',
                sizeClasses[size],
                className,
            )}
            {...props}
        >
            {children}
        </div>
    );
}
