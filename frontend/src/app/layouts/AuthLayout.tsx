import { useEffect } from 'react';
import { Link, Outlet, useLocation } from 'react-router';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { useTheme, type ThemePreference } from '@/hooks/useTheme';
import { BrandMark } from '@/lib/icons/habit-icons';

function resolveAuthTitle(pathname: string): string {
    if (pathname === '/register') return 'Create account · Small Steps';
    if (pathname === '/forgot-password') {
        return 'Password recovery · Small Steps';
    }
    if (pathname === '/reset-password') return 'Reset password · Small Steps';
    return 'Sign in · Small Steps';
}

export function AuthLayout() {
    const { preference, setPreference } = useTheme();
    const { pathname } = useLocation();

    useEffect(() => {
        document.title = resolveAuthTitle(pathname);
    }, [pathname]);

    return (
        <div className="flex min-h-dvh flex-col justify-between bg-background px-4 pt-safe pb-safe text-foreground sm:px-6">
            <header className="mx-auto flex w-full max-w-md items-center justify-between pt-6 pb-4">
                <Link
                    to="/login"
                    className="inline-flex min-h-11 items-center gap-2.5 text-foreground no-underline"
                >
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-surface text-primary shadow-[var(--shadow-sm)]">
                        <BrandMark className="h-5 w-5" />
                    </span>
                    <span className="text-lg font-semibold tracking-tight">
                        Small Steps
                    </span>
                </Link>
            </header>

            <main
                id="main-content"
                className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-6"
            >
                <Outlet />
            </main>

            <footer className="mx-auto flex w-full max-w-md flex-col items-center gap-3 pt-4 pb-6">
                <SegmentedControl<ThemePreference>
                    ariaLabel="Appearance preference"
                    value={preference}
                    onValueChange={setPreference}
                    options={[
                        { value: 'system', label: 'System' },
                        { value: 'light', label: 'Light' },
                        { value: 'dark', label: 'Dark' },
                    ]}
                />
                <p className="text-xs text-muted-foreground">
                    Small actions. Lasting change.
                </p>
            </footer>
        </div>
    );
}
