import { Archive, FilterX, Plus, Sparkles } from 'lucide-react';
import { Link } from 'react-router';
import { EmptyState } from '@/components/common/EmptyState';
import { Button, buttonVariants } from '@/components/ui/Button';
import { ICON_STROKE } from '@/lib/icons/habit-icons';
import { cn } from '@/lib/utils/cn';

export type DashboardEmptyKind = 'new_user' | 'filtered' | 'archived';

export interface DashboardEmptyStateProps {
    kind: DashboardEmptyKind;
    onClearFilters?: () => void;
}

export function DashboardEmptyState({
    kind,
    onClearFilters,
}: DashboardEmptyStateProps) {
    if (kind === 'filtered') {
        return (
            <EmptyState
                icon={
                    <FilterX
                        className="h-6 w-6"
                        strokeWidth={ICON_STROKE}
                        aria-hidden="true"
                    />
                }
                title="No habits match your current filters"
                description="Try viewing all tracking frequencies or switching the completion filter to see your active habits."
                action={
                    onClearFilters ? (
                        <Button variant="outline" onClick={onClearFilters}>
                            Clear filters
                        </Button>
                    ) : undefined
                }
            />
        );
    }

    if (kind === 'archived') {
        return (
            <EmptyState
                icon={
                    <Archive
                        className="h-6 w-6"
                        strokeWidth={ICON_STROKE}
                        aria-hidden="true"
                    />
                }
                title="All your habits are archived"
                description="Restore a previous habit with its full historical record, or start a new habit for the current period."
                action={
                    <div className="flex flex-wrap items-center justify-center gap-3">
                        <Link
                            to="/habits/archived"
                            className={cn(
                                buttonVariants({
                                    variant: 'outline',
                                    size: 'md',
                                }),
                                'no-underline',
                            )}
                        >
                            View archived habits
                        </Link>
                        <Link
                            to="/habits/new"
                            className={cn(
                                buttonVariants({
                                    variant: 'primary',
                                    size: 'md',
                                }),
                                'no-underline',
                            )}
                        >
                            Create habit
                        </Link>
                    </div>
                }
            />
        );
    }

    return (
        <EmptyState
            icon={
                <Sparkles
                    className="h-6 w-6"
                    strokeWidth={ICON_STROKE}
                    aria-hidden="true"
                />
            }
            title="Every great habit begins with one small step."
            description="Create your first habit to set a clear target and begin recording daily, weekly, or monthly progress."
            action={
                <Link
                    to="/habits/new"
                    className={cn(
                        buttonVariants({ variant: 'primary', size: 'md' }),
                        'no-underline',
                    )}
                >
                    <Plus
                        className="h-4 w-4 shrink-0"
                        strokeWidth={ICON_STROKE}
                        aria-hidden="true"
                    />
                    <span>Create your first habit</span>
                </Link>
            }
        />
    );
}
