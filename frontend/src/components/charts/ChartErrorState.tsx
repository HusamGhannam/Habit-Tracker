import { AlertCircle, RefreshCw } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/utils/cn';

export interface ChartErrorStateProps {
    title: string;
    description: string;
    onRetry?: () => void;
    action?: ReactNode;
    className?: string;
}

export function ChartErrorState({
    title,
    description,
    onRetry,
    action,
    className,
}: ChartErrorStateProps) {
    return (
        <div
            role="alert"
            className={cn(
                'flex flex-col items-start gap-4 rounded-xl border border-destructive-border bg-destructive-bg/40 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5',
                className,
            )}
        >
            <div className="flex items-start gap-3">
                <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-destructive-border bg-surface text-destructive">
                    <AlertCircle className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="space-y-1">
                    <p className="text-sm font-semibold text-foreground">
                        {title}
                    </p>
                    <p className="text-xs text-muted-foreground">
                        {description}
                    </p>
                </div>
            </div>

            {onRetry || action ? (
                <div className="flex flex-wrap items-center gap-2">
                    {action}
                    {onRetry ? (
                        <Button variant="outline" size="sm" onClick={onRetry}>
                            <RefreshCw
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                            />
                            Try again
                        </Button>
                    ) : null}
                </div>
            ) : null}
        </div>
    );
}
