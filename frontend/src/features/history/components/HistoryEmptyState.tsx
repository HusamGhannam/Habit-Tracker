import { CalendarSearch, History } from 'lucide-react';
import { Link } from 'react-router';
import { EmptyState } from '@/components/common/EmptyState';
import { Button, buttonVariants } from '@/components/ui/Button';
import { ICON_STROKE } from '@/lib/icons/habit-icons';
import { cn } from '@/lib/utils/cn';

export interface HistoryEmptyStateProps {
    hasActiveFilters: boolean;
    onClearFilters: () => void;
}

export function HistoryEmptyState({
    hasActiveFilters,
    onClearFilters,
}: HistoryEmptyStateProps) {
    if (hasActiveFilters) {
        return (
            <EmptyState
                icon={
                    <CalendarSearch
                        className="h-6 w-6"
                        strokeWidth={ICON_STROKE}
                        aria-hidden="true"
                    />
                }
                title="No activities match your filters"
                description="Try widening your date range, choosing a different habit, or including archived habits."
                action={
                    <Button
                        type="button"
                        variant="outline"
                        onClick={onClearFilters}
                    >
                        Clear filters
                    </Button>
                }
            />
        );
    }

    return (
        <EmptyState
            icon={
                <History
                    className="h-6 w-6"
                    strokeWidth={ICON_STROKE}
                    aria-hidden="true"
                />
            }
            title="No activity recorded yet"
            description="Every small step counts. Log an activity from your dashboard to build your timeline."
            action={
                <Link
                    to="/habits"
                    className={cn(
                        buttonVariants({ variant: 'primary' }),
                        'no-underline',
                    )}
                >
                    Go to dashboard
                </Link>
            }
        />
    );
}
