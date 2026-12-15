import { Card } from '@/components/ui/Card';
import { Skeleton, SkeletonCard } from '@/components/ui/Skeleton';

export function HabitGridSkeleton({
    count = 6,
    label = 'Loading habits',
}: {
    count?: number;
    label?: string;
}) {
    return (
        <div
            aria-label={label}
            aria-busy="true"
            className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3"
        >
            {Array.from({ length: count }, (_, index) => (
                <SkeletonCard key={index} />
            ))}
        </div>
    );
}

export function DashboardSkeleton() {
    return (
        <div
            aria-label="Loading dashboard"
            aria-busy="true"
            className="space-y-6 sm:space-y-8"
        >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div className="space-y-2">
                    <Skeleton className="h-8 w-56" />
                    <Skeleton className="h-4 w-72 max-w-full" />
                </div>
                <Skeleton className="h-11 w-36 rounded-lg" />
            </div>

            <Card className="p-5 sm:p-6">
                <div className="flex items-center gap-4 sm:gap-5">
                    <Skeleton className="h-20 w-20 shrink-0 rounded-full" />
                    <div className="flex-1 space-y-2.5">
                        <Skeleton className="h-3.5 w-24" />
                        <Skeleton className="h-6 w-52 max-w-full" />
                        <Skeleton className="h-4 w-64 max-w-full" />
                    </div>
                </div>
            </Card>

            <div className="flex flex-wrap gap-3">
                <Skeleton className="h-12 w-72 max-w-full rounded-xl" />
                <Skeleton className="h-12 w-64 max-w-full rounded-xl" />
            </div>

            <HabitGridSkeleton count={6} />
        </div>
    );
}
