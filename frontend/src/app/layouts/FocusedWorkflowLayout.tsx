import { ArrowLeft } from 'lucide-react';
import { useEffect } from 'react';
import { Link, Outlet, useLocation } from 'react-router';
import { useTheme } from '@/hooks/useTheme';
import { BrandMark, ICON_STROKE } from '@/lib/icons/habit-icons';

function resolveFocusedTitle(pathname: string): string {
    if (pathname === '/habits/new') return 'Create habit · Small Steps';
    if (pathname.endsWith('/edit')) return 'Edit habit · Small Steps';
    return 'Habit workflow · Small Steps';
}

export function FocusedWorkflowLayout() {
    useTheme();
    const { pathname } = useLocation();

    useEffect(() => {
        document.title = resolveFocusedTitle(pathname);
        window.scrollTo({ top: 0, behavior: 'auto' });
    }, [pathname]);

    return (
        <div className="flex min-h-dvh flex-col bg-background text-foreground">
            <a
                href="#main-content"
                className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-primary-foreground"
            >
                Skip to main content
            </a>

            <header className="sticky top-0 z-30 border-b border-border bg-surface/95 backdrop-blur-md pt-safe">
                <div className="mx-auto flex h-14 w-full max-w-5xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
                    <Link
                        to="/habits"
                        className="-ml-2 inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-sm font-medium text-foreground no-underline transition-colors hover:bg-surface-hover"
                    >
                        <ArrowLeft
                            className="h-4 w-4 shrink-0"
                            strokeWidth={ICON_STROKE}
                            aria-hidden="true"
                        />
                        <span>Back to habits</span>
                    </Link>
                    <span className="inline-flex items-center gap-2 text-sm font-semibold tracking-tight text-foreground">
                        <BrandMark className="h-4 w-4 text-primary" />
                        <span>Small Steps</span>
                    </span>
                </div>
            </header>

            <main
                id="main-content"
                tabIndex={-1}
                className="flex-1 pb-safe focus:outline-none"
            >
                <Outlet />
            </main>
        </div>
    );
}
