import { Skeleton } from '@/components/ui/Skeleton';

const SKELETON_ROWS = 7;
const SKELETON_WEEKS = 13;

export interface HeatmapSkeletonProps {
    ariaLabel?: string;
}

export function HeatmapSkeleton({
    ariaLabel = 'Loading activity heatmap',
}: HeatmapSkeletonProps) {
    return (
        <div
            aria-label={ariaLabel}
            aria-busy="true"
            className="space-y-4 overflow-hidden"
        >
            <div className="flex flex-wrap items-center justify-between gap-2">
                <Skeleton className="h-4 w-44 rounded-md" />
                <Skeleton className="h-4 w-28 rounded-md" />
            </div>

            <div className="overflow-x-hidden">
                <div className="inline-flex flex-col gap-1.5">
                    {/* Month header stub */}
                    <div className="flex items-center gap-1.5">
                        <div className="w-9 shrink-0" />
                        {Array.from({ length: SKELETON_WEEKS }).map(
                            (_, col) => (
                                <div
                                    key={`m-${col}`}
                                    className="flex w-6 shrink-0 items-center sm:w-7"
                                >
                                    {col % 4 === 0 ? (
                                        <Skeleton className="h-3 w-6 rounded" />
                                    ) : null}
                                </div>
                            ),
                        )}
                    </div>

                    {/* 7 weekday rows */}
                    {Array.from({ length: SKELETON_ROWS }).map((_, row) => (
                        <div
                            key={`r-${row}`}
                            className="flex items-center gap-1.5"
                        >
                            <Skeleton className="h-3 w-7 shrink-0 rounded" />
                            {Array.from({ length: SKELETON_WEEKS }).map(
                                (_, col) => (
                                    <Skeleton
                                        key={`c-${row}-${col}`}
                                        className="h-6 w-6 shrink-0 rounded-[5px] sm:h-7 sm:w-7"
                                    />
                                ),
                            )}
                        </div>
                    ))}
                </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
                <Skeleton className="h-4 w-56 rounded-md" />
                <Skeleton className="h-14 w-full rounded-xl" />
            </div>
        </div>
    );
}
