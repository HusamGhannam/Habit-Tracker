import { Skeleton } from '@/components/ui/Skeleton';

export function HistorySkeleton() {
    return (
        <div
            aria-label="Loading activity history"
            aria-busy="true"
            className="space-y-6"
        >
            <div className="space-y-2.5">
                <Skeleton className="h-4 w-32 rounded-md" />
                <Skeleton className="h-44 rounded-2xl" />
            </div>
            <div className="space-y-2.5">
                <Skeleton className="h-4 w-36 rounded-md" />
                <Skeleton className="h-36 rounded-2xl" />
            </div>
        </div>
    );
}
