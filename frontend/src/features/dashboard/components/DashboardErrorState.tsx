import { AlertCircle, LogIn, RefreshCw, WifiOff } from 'lucide-react';
import { Link } from 'react-router';
import { Button, buttonVariants } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import type { NormalizedApiError } from '@/lib/api/errors';
import { ICON_STROKE } from '@/lib/icons/habit-icons';
import { cn } from '@/lib/utils/cn';

export interface DashboardErrorStateProps {
    error: NormalizedApiError | null;
    onRetry: () => void;
    retrying?: boolean;
}

export function DashboardErrorState({
    error,
    onRetry,
    retrying = false,
}: DashboardErrorStateProps) {
    const isSessionExpired = error?.status === 401;
    const isNetwork = error?.code === 'NETWORK_ERROR';

    const title = isSessionExpired
        ? 'Your session has expired'
        : isNetwork
          ? 'Connection issue'
          : 'Unable to load your dashboard';

    const description = isSessionExpired
        ? 'Please sign in again to view your habits and current period progress.'
        : isNetwork
          ? 'We couldn’t reach the server. Check your internet connection and try again.'
          : 'Something went wrong while loading your dashboard. Please try again in a moment.';

    return (
        <Card
            role="alert"
            className="flex flex-col items-start gap-4 p-6 sm:flex-row sm:items-center sm:justify-between"
        >
            <div className="flex items-start gap-3.5">
                <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-destructive-border bg-destructive-bg text-destructive">
                    {isNetwork ? (
                        <WifiOff
                            className="h-5 w-5"
                            strokeWidth={ICON_STROKE}
                            aria-hidden="true"
                        />
                    ) : (
                        <AlertCircle
                            className="h-5 w-5"
                            strokeWidth={ICON_STROKE}
                            aria-hidden="true"
                        />
                    )}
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

            {isSessionExpired ? (
                <Link
                    to="/login"
                    className={cn(
                        buttonVariants({ variant: 'primary', size: 'md' }),
                        'w-full no-underline sm:w-auto',
                    )}
                >
                    <LogIn
                        className="h-4 w-4 shrink-0"
                        strokeWidth={ICON_STROKE}
                        aria-hidden="true"
                    />
                    <span>Sign in</span>
                </Link>
            ) : (
                <Button
                    variant="outline"
                    onClick={onRetry}
                    loading={retrying}
                    className="w-full sm:w-auto"
                >
                    <RefreshCw
                        className="h-4 w-4 shrink-0"
                        strokeWidth={ICON_STROKE}
                        aria-hidden="true"
                    />
                    <span>Try again</span>
                </Button>
            )}
        </Card>
    );
}
