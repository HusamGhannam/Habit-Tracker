import { Compass } from 'lucide-react';
import { Link } from 'react-router';
import { PageContainer } from '@/components/common/PageContainer';
import { Card, CardContent, CardHeader } from '@/components/ui/Card';
import { useOptionalAuthSession } from '@/lib/auth/session';
import { ICON_STROKE } from '@/lib/icons/habit-icons';

export function NotFoundPage() {
    const auth = useOptionalAuthSession();
    const isAuthenticated = auth?.status === 'authenticated';
    const destination = isAuthenticated ? '/habits' : '/login';
    const label = isAuthenticated ? 'Return to Habits' : 'Return to Sign in';

    return (
        <div className="flex min-h-dvh items-center justify-center bg-background text-foreground">
            <PageContainer size="narrow">
                <Card>
                    <CardHeader>
                        <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-surface-muted text-primary">
                            <Compass
                                className="h-5 w-5"
                                strokeWidth={ICON_STROKE}
                                aria-hidden="true"
                            />
                        </div>
                        <h1
                            tabIndex={-1}
                            data-page-heading="true"
                            className="text-xl font-semibold tracking-tight text-foreground focus:outline-none"
                        >
                            Page not found
                        </h1>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <p className="text-sm leading-relaxed text-muted-foreground">
                            The page you requested does not exist or may have
                            moved.
                        </p>
                        <Link
                            to={destination}
                            className="inline-flex min-h-11 items-center rounded-lg border border-border bg-surface px-4 text-sm font-medium text-foreground no-underline transition-colors hover:bg-surface-hover"
                        >
                            {label}
                        </Link>
                    </CardContent>
                </Card>
            </PageContainer>
        </div>
    );
}
