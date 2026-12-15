import { AlertTriangle, RefreshCw } from 'lucide-react';
import { Link, Navigate, Outlet, useLocation } from 'react-router';
import { PageContainer } from '@/components/common/PageContainer';
import { LoadingSpinner } from '@/components/feedback/LoadingSpinner';
import { Button } from '@/components/ui/Button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/Card';
import { buildLoginRedirectUrl } from '@/lib/auth/redirect';
import { useAuthSession } from '@/lib/auth/session';
import { ICON_STROKE } from '@/lib/icons/habit-icons';

/**
 * Enforces an authenticated account session before rendering protected application routes.
 * Fails closed whenever session status is checking, unknown, errored, expired, or unauthenticated.
 */
export function ProtectedRouteBoundary() {
    const { status, error, bootstrapSession } = useAuthSession();
    const location = useLocation();
    const currentPath = `${location.pathname}${location.search}${location.hash}`;

    if (status === 'checking' || status === 'unknown') {
        return (
            <div
                role="status"
                aria-live="polite"
                className="flex min-h-dvh flex-col items-center justify-center gap-3 bg-background px-4 text-foreground"
            >
                <LoadingSpinner label="Verifying your session" />
                <p className="text-sm font-medium text-muted-foreground">
                    Verifying your session...
                </p>
            </div>
        );
    }

    if (status === 'error') {
        return (
            <div className="flex min-h-dvh items-center justify-center bg-background px-4 text-foreground">
                <PageContainer size="narrow">
                    <Card>
                        <CardHeader className="space-y-2">
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-warning-bg text-warning">
                                <AlertTriangle
                                    className="h-5 w-5"
                                    strokeWidth={ICON_STROKE}
                                    aria-hidden="true"
                                />
                            </div>
                            <CardTitle>Unable to verify your session</CardTitle>
                            <CardDescription>
                                {error?.message ??
                                    'We could not reach the server to verify your account.'}
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="flex flex-wrap items-center gap-3">
                            <Button
                                type="button"
                                onClick={() => void bootstrapSession()}
                            >
                                <RefreshCw
                                    className="h-4 w-4"
                                    aria-hidden="true"
                                />
                                Retry verification
                            </Button>
                            <Link
                                to={buildLoginRedirectUrl(currentPath)}
                                className="inline-flex min-h-11 items-center rounded-lg border border-border bg-surface px-4 text-sm font-medium text-foreground no-underline transition-colors hover:bg-surface-hover"
                            >
                                Sign in
                            </Link>
                        </CardContent>
                    </Card>
                </PageContainer>
            </div>
        );
    }

    if (status === 'expired') {
        return (
            <Navigate
                to={buildLoginRedirectUrl(currentPath, 'expired')}
                replace
            />
        );
    }

    if (status === 'unauthenticated') {
        return <Navigate to={buildLoginRedirectUrl(currentPath)} replace />;
    }

    return <Outlet />;
}
