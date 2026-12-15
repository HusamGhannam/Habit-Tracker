import { Monitor, Moon, Sun } from 'lucide-react';
import { Link, useLocation } from 'react-router';
import {
    isPrimaryNavActive,
    PRIMARY_NAV_ITEMS,
} from '@/components/navigation/navigation';
import { Avatar } from '@/components/ui/Avatar';
import { useTheme, type ThemePreference } from '@/hooks/useTheme';
import { useOptionalAuthSession } from '@/lib/auth/session';
import { BrandMark, ICON_STROKE } from '@/lib/icons/habit-icons';
import { cn } from '@/lib/utils/cn';

const THEME_OPTIONS: readonly {
    value: ThemePreference;
    label: string;
    icon: typeof Sun;
}[] = [
    { value: 'light', label: 'Light', icon: Sun },
    { value: 'dark', label: 'Dark', icon: Moon },
    { value: 'system', label: 'System', icon: Monitor },
] as const;

export function DesktopSidebar() {
    const { pathname } = useLocation();
    const { preference, setPreference } = useTheme();
    const auth = useOptionalAuthSession();
    const user = auth?.user ?? null;

    return (
        <aside
            aria-label="Workspace navigation"
            className="hidden md:sticky md:top-0 md:flex md:h-dvh md:w-20 md:shrink-0 md:flex-col md:justify-between md:border-r md:border-border md:bg-surface lg:w-60"
        >
            <div className="flex flex-col gap-6 p-3 lg:p-4">
                <Link
                    to="/habits"
                    className="flex min-h-11 items-center justify-center gap-2.5 rounded-xl px-2 text-foreground no-underline transition-colors hover:bg-surface-hover lg:justify-start"
                >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-selected text-primary">
                        <BrandMark className="h-5 w-5" />
                    </span>
                    <span className="hidden text-base font-semibold tracking-tight whitespace-nowrap lg:inline">
                        Small Steps
                    </span>
                </Link>

                <nav aria-label="Primary">
                    <ul className="flex flex-col gap-1.5">
                        {PRIMARY_NAV_ITEMS.map((item) => {
                            const Icon = item.icon;
                            const active = isPrimaryNavActive(pathname, item);

                            return (
                                <li key={item.id}>
                                    <Link
                                        to={item.to}
                                        aria-current={
                                            active ? 'page' : undefined
                                        }
                                        className={cn(
                                            'flex min-h-11 flex-col items-center justify-center gap-1 rounded-xl px-2 py-2 text-[11px] no-underline transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring lg:flex-row lg:justify-start lg:gap-3 lg:px-3 lg:text-sm',
                                            active
                                                ? 'bg-selected font-semibold text-selected-foreground'
                                                : 'font-medium text-muted-foreground hover:bg-surface-hover hover:text-foreground',
                                        )}
                                    >
                                        <Icon
                                            className="h-5 w-5 shrink-0"
                                            strokeWidth={
                                                active ? 2.1 : ICON_STROKE
                                            }
                                            aria-hidden="true"
                                        />
                                        <span className="whitespace-nowrap">
                                            {item.label}
                                        </span>
                                    </Link>
                                </li>
                            );
                        })}
                    </ul>
                </nav>
            </div>

            <div className="flex flex-col gap-3 border-t border-border p-3 lg:p-4">
                <div className="flex justify-center lg:hidden">
                    <button
                        type="button"
                        onClick={() => {
                            const order: ThemePreference[] = [
                                'system',
                                'light',
                                'dark',
                            ];
                            const next =
                                order[
                                    (order.indexOf(preference) + 1) %
                                        order.length
                                ]!;
                            setPreference(next);
                        }}
                        aria-label={`Switch theme (current: ${preference})`}
                        className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl border border-border bg-surface-muted text-foreground transition-colors hover:bg-surface-hover"
                    >
                        {preference === 'dark' ? (
                            <Moon className="h-4 w-4" aria-hidden="true" />
                        ) : preference === 'light' ? (
                            <Sun className="h-4 w-4" aria-hidden="true" />
                        ) : (
                            <Monitor className="h-4 w-4" aria-hidden="true" />
                        )}
                    </button>
                </div>

                <div
                    role="group"
                    aria-label="Theme appearance"
                    className="hidden lg:grid lg:grid-cols-3 lg:gap-1 lg:rounded-xl lg:border lg:border-border lg:bg-surface-muted lg:p-1"
                >
                    {THEME_OPTIONS.map((option) => {
                        const ThemeIcon = option.icon;
                        const selected = preference === option.value;
                        return (
                            <button
                                key={option.value}
                                type="button"
                                aria-pressed={selected}
                                aria-label={`${option.label} theme`}
                                onClick={() => setPreference(option.value)}
                                className={cn(
                                    'flex min-h-9 cursor-pointer items-center justify-center gap-1 rounded-lg px-2 text-xs font-medium whitespace-nowrap transition-colors',
                                    selected
                                        ? 'bg-surface text-foreground shadow-[var(--shadow-sm)]'
                                        : 'text-muted-foreground hover:text-foreground',
                                )}
                            >
                                <ThemeIcon
                                    className="h-3.5 w-3.5 shrink-0"
                                    aria-hidden="true"
                                />
                                <span>{option.label}</span>
                            </button>
                        );
                    })}
                </div>

                {user ? (
                    <Link
                        to="/settings/profile"
                        aria-label={`Account settings for ${user.name}`}
                        className="flex min-h-11 items-center justify-center gap-3 rounded-xl px-1 py-1 text-foreground no-underline transition-colors hover:bg-surface-hover lg:justify-start lg:px-2"
                    >
                        <Avatar name={user.name} size="sm" />
                        <div className="hidden min-w-0 lg:block">
                            <p className="truncate text-sm font-medium text-foreground">
                                {user.name}
                            </p>
                            <p className="truncate text-xs text-muted-foreground">
                                {user.timezone}
                            </p>
                        </div>
                    </Link>
                ) : import.meta.env.DEV ? (
                    <div className="flex items-center justify-center gap-3 rounded-xl px-1 py-1 lg:justify-start lg:px-2">
                        <Avatar name="Alex Morgan" size="sm" />
                        <div className="hidden min-w-0 lg:block">
                            <p className="truncate text-sm font-medium text-foreground">
                                Alex Morgan
                            </p>
                            <p className="truncate text-xs text-muted-foreground">
                                Local workspace
                            </p>
                        </div>
                    </div>
                ) : null}
            </div>
        </aside>
    );
}
