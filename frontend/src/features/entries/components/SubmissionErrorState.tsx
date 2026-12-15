import { RefreshCw, RotateCcw } from 'lucide-react';
import { Link } from 'react-router';
import { InlineAlert } from '@/components/feedback/InlineAlert';
import { Button, buttonVariants } from '@/components/ui/Button';
import type { NormalizedApiError } from '@/lib/api/errors';
import { ICON_STROKE } from '@/lib/icons/habit-icons';
import { cn } from '@/lib/utils/cn';

export interface SubmissionErrorStateProps {
    habitId: number;
    error: NormalizedApiError;
    isRetrying?: boolean;
    onRetrySameRequest: () => void;
    onDiscardIntent: () => void;
    onRefreshHabit?: () => void;
}

export function SubmissionErrorState({
    habitId,
    error,
    isRetrying = false,
    onRetrySameRequest,
    onDiscardIntent,
    onRefreshHabit,
}: SubmissionErrorStateProps) {
    if (error.isUncertain) {
        return (
            <InlineAlert
                tone="warning"
                title="Couldn’t confirm whether your activity was saved"
                description="To avoid creating a duplicate entry, retry using this same submission key or discard to start fresh."
                action={
                    <div className="flex flex-wrap gap-2">
                        <Button
                            type="button"
                            size="sm"
                            variant="primary"
                            loading={isRetrying}
                            onClick={onRetrySameRequest}
                        >
                            <RefreshCw
                                className="h-3.5 w-3.5 shrink-0"
                                strokeWidth={ICON_STROKE}
                                aria-hidden="true"
                            />
                            <span>Retry safely</span>
                        </Button>
                        <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={isRetrying}
                            onClick={onDiscardIntent}
                        >
                            Discard &amp; edit
                        </Button>
                    </div>
                }
            />
        );
    }

    if (error.code === 'HABIT_ARCHIVED') {
        return (
            <InlineAlert
                tone="warning"
                title="This habit was archived"
                description={error.message}
                action={
                    <div className="flex flex-wrap gap-2">
                        {onRefreshHabit ? (
                            <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={onRefreshHabit}
                            >
                                Refresh status
                            </Button>
                        ) : null}
                        <Link
                            to={`/habits/${habitId}`}
                            className={cn(
                                buttonVariants({
                                    variant: 'outline',
                                    size: 'sm',
                                }),
                                'no-underline',
                            )}
                        >
                            View habit
                        </Link>
                    </div>
                }
            />
        );
    }

    if (error.code === 'IDEMPOTENCY_KEY_CONFLICT') {
        return (
            <InlineAlert
                tone="error"
                title="Submission key conflict"
                description="Your previous request key cannot be reused with changed values. Start a fresh registration to submit these details."
                action={
                    <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={onDiscardIntent}
                    >
                        <RotateCcw
                            className="h-3.5 w-3.5 shrink-0"
                            strokeWidth={ICON_STROKE}
                            aria-hidden="true"
                        />
                        <span>Start fresh log</span>
                    </Button>
                }
            />
        );
    }

    if (error.code === 'PROCESSED_RESOURCE_DELETED') {
        return (
            <InlineAlert
                tone="info"
                title="Earlier entry was already removed"
                description="That recorded entry has been deleted, so retrying the same request won’t recreate it automatically."
                action={
                    <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={onDiscardIntent}
                    >
                        Create new entry
                    </Button>
                }
            />
        );
    }

    if (error.code === 'UNAUTHENTICATED' || error.status === 401) {
        return (
            <InlineAlert
                tone="error"
                title="Session expired"
                description="Sign in again before logging activity."
                action={
                    <Link
                        to="/login"
                        className={cn(
                            buttonVariants({ variant: 'primary', size: 'sm' }),
                            'no-underline',
                        )}
                    >
                        Sign in
                    </Link>
                }
            />
        );
    }

    const title =
        error.status === 429
            ? 'Please wait a moment'
            : error.status === 422
              ? 'Check your entry details'
              : 'Could not log activity';

    return (
        <InlineAlert tone="error" title={title} description={error.message} />
    );
}
