import { Skeleton } from '@/components/ui/Skeleton';
import { cn } from '@/lib/utils/cn';

export interface ChartSkeletonProps {
    ariaLabel?: string;
    variant?: 'chart' | 'heatmap' | 'dual';
    className?: string;
}

export function ChartSkeleton({
    ariaLabel = 'Loading chart',
    variant = 'chart',
    className,
}: ChartSkeletonProps) {
    if (variant === 'dual') {
        return (
            <div
                aria-label={ariaLabel}
                aria-busy="true"
                className={cn('grid gap-4 lg:grid-cols-2', className)}
            >
                <Skeleton className="h-56 w-full rounded-xl" />
                <Skeleton className="h-56 w-full rounded-xl" />
            </div>
        );
    }

    return (
        <div
            aria-label={ariaLabel}
            aria-busy="true"
            className={cn('w-full', className)}
        >
            <Skeleton
                className={cn(
                    'w-full rounded-xl',
                    variant === 'heatmap' ? 'h-48' : 'h-72',
                )}
            />
        </div>
    );
}
