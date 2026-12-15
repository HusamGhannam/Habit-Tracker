import { useEffect, useRef } from 'react';
import { Outlet, useLocation } from 'react-router';
import { DesktopSidebar } from '@/components/navigation/DesktopSidebar';
import { MobileNavigation } from '@/components/navigation/MobileNavigation';
import { useTheme } from '@/hooks/useTheme';

function resolveRouteTitle(pathname: string): string {
    if (pathname === '/habits') return 'Habits · Small Steps';
    if (pathname === '/habits/archived') return 'Archived Habits · Small Steps';
    if (pathname.startsWith('/habits/')) return 'Habit Details · Small Steps';
    if (pathname === '/history') return 'Activity History · Small Steps';
    if (pathname === '/analytics') return 'Analytics · Small Steps';
    if (pathname.startsWith('/analytics/habits/')) {
        return 'Habit Analytics · Small Steps';
    }
    if (pathname === '/settings') return 'Settings · Small Steps';
    if (pathname === '/settings/profile') return 'Profile · Small Steps';
    if (pathname === '/settings/password') return 'Password · Small Steps';
    if (pathname === '/settings/timezone') return 'Timezone · Small Steps';
    if (pathname === '/settings/appearance') return 'Appearance · Small Steps';
    return 'Small Steps';
}

export function AppShell() {
    useTheme();
    const { pathname } = useLocation();
    const previousPathnameRef = useRef<string | null>(null);

    useEffect(() => {
        document.title = resolveRouteTitle(pathname);

        if (
            previousPathnameRef.current !== null &&
            previousPathnameRef.current !== pathname
        ) {
            window.scrollTo({ top: 0, behavior: 'auto' });
            const heading = document.querySelector<HTMLElement>(
                '[data-page-heading="true"]',
            );
            heading?.focus({ preventScroll: true });
        }

        previousPathnameRef.current = pathname;
    }, [pathname]);

    return (
        <div className="flex min-h-dvh w-full bg-background text-foreground">
            <a
                href="#main-content"
                className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-primary-foreground"
            >
                Skip to main content
            </a>

            <DesktopSidebar />

            <div className="flex min-w-0 flex-1 flex-col">
                <main
                    id="main-content"
                    tabIndex={-1}
                    className="min-w-0 flex-1 pb-[calc(5rem+env(safe-area-inset-bottom,0px))] focus:outline-none md:pb-10"
                >
                    <Outlet />
                </main>
            </div>

            <MobileNavigation />
        </div>
    );
}
