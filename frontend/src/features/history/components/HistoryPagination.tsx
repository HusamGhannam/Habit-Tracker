import { InlineAlert } from '@/components/feedback/InlineAlert';
import { Button } from '@/components/ui/Button';

export interface HistoryPaginationProps {
    loadedCount: number;
    hasNextPage: boolean;
    isFetchingNextPage: boolean;
    isFetchNextPageError: boolean;
    onLoadMore: () => void;
}

export function HistoryPagination({
    loadedCount,
    hasNextPage,
    isFetchingNextPage,
    isFetchNextPageError,
    onLoadMore,
}: HistoryPaginationProps) {
    if (loadedCount === 0) {
        return null;
    }

    return (
        <div className="space-y-3 pt-2">
            {isFetchNextPageError ? (
                <InlineAlert
                    tone="error"
                    title="Could not load more activities"
                    description="Your previously loaded entries are preserved. Check your connection and try loading the next page again."
                    action={
                        <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            loading={isFetchingNextPage}
                            onClick={onLoadMore}
                        >
                            Try again
                        </Button>
                    }
                />
            ) : null}

            <div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
                <p className="text-xs tabular-nums text-muted-foreground">
                    Showing {loadedCount}{' '}
                    {loadedCount === 1 ? 'activity' : 'activities'}
                </p>

                {hasNextPage && !isFetchNextPageError ? (
                    <Button
                        type="button"
                        variant="outline"
                        loading={isFetchingNextPage}
                        onClick={onLoadMore}
                    >
                        Load more activities
                    </Button>
                ) : !hasNextPage ? (
                    <p className="text-xs text-muted-foreground">
                        All matching activities loaded.
                    </p>
                ) : null}
            </div>
        </div>
    );
}
