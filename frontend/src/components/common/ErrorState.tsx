import type { ReactNode } from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';

interface ErrorStateProps {
    title?: string;
    description: string;
    onRetry?: () => void;
    retrying?: boolean;
    action?: ReactNode;
}

export function ErrorState({
    title = 'Unable to load data',
    description,
    onRetry,
    retrying = false,
    action,
}: ErrorStateProps) {
    return (
        <Card
            role="alert"
            className="flex flex-col items-start gap-4 p-6 sm:flex-row sm:items-center sm:justify-between"
        >
            <div className="flex items-start gap-3.5">
                <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-destructive-border bg-destructive-bg text-destructive">
                    <AlertCircle className="h-5 w-5" aria-hidden="true" />
                </div>
                <div className="space-y-1">
                    <h2 className="text-base font-semibold text-foreground">
                        {title}
                    </h2>
                    <p className="text-sm text-muted-foreground">
                        {description}
                    </p>
                </div>
            </div>
            {onRetry || action ? (
                <div className="flex w-full shrink-0 flex-wrap items-center gap-2 sm:w-auto">
                    {onRetry ? (
                        <Button
                            variant="outline"
                            onClick={onRetry}
                            loading={retrying}
                            className="w-full sm:w-auto"
                        >
                            <RefreshCw className="h-4 w-4" aria-hidden="true" />
                            Try again
                        </Button>
                    ) : null}
                    {action}
                </div>
            ) : null}
        </Card>
    );
}
