import { cn } from '@/lib/utils/cn';

export function Skeleton({ className }: { className?: string }) {
    return (
        <div
            aria-hidden="true"
            className={cn(
                'animate-pulse rounded-lg bg-surface-muted',
                className,
            )}
        />
    );
}

export function SkeletonText({
    lines = 3,
    className,
}: {
    lines?: number;
    className?: string;
}) {
    return (
        <div aria-hidden="true" className={cn('space-y-2.5', className)}>
            {Array.from({ length: lines }).map((_, idx) => (
                <Skeleton
                    key={idx}
                    className={cn(
                        'h-3.5',
                        idx === lines - 1 ? 'w-2/3' : 'w-full',
                    )}
                />
            ))}
        </div>
    );
}

export function SkeletonCard({ className }: { className?: string }) {
    return (
        <div
            aria-hidden="true"
            className={cn(
                'space-y-4 rounded-2xl border border-border bg-surface p-5',
                className,
            )}
        >
            <div className="flex items-center gap-3">
                <Skeleton className="h-10 w-10 rounded-xl" />
                <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-1/2" />
                    <Skeleton className="h-3 w-1/3" />
                </div>
            </div>
            <Skeleton className="h-2.5 w-full rounded-full" />
        </div>
    );
}
