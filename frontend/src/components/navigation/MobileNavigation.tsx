import { Link, useLocation } from 'react-router';
import {
    isPrimaryNavActive,
    PRIMARY_NAV_ITEMS,
} from '@/components/navigation/navigation';
import { ICON_STROKE } from '@/lib/icons/habit-icons';
import { cn } from '@/lib/utils/cn';

export function MobileNavigation() {
    const { pathname } = useLocation();

    return (
        <nav
            aria-label="Primary"
            className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface/95 backdrop-blur-md pb-safe md:hidden"
        >
            <ul className="mx-auto grid h-16 max-w-lg grid-cols-4 items-center px-1">
                {PRIMARY_NAV_ITEMS.map((item) => {
                    const Icon = item.icon;
                    const active = isPrimaryNavActive(pathname, item);

                    return (
                        <li key={item.id} className="flex justify-center">
                            <Link
                                to={item.to}
                                aria-current={active ? 'page' : undefined}
                                className={cn(
                                    'relative flex min-h-12 w-full max-w-24 flex-col items-center justify-center gap-1 rounded-xl px-2 py-1.5 text-[11px] leading-none no-underline transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
                                    active
                                        ? 'bg-selected/75 font-semibold text-primary'
                                        : 'font-medium text-muted-foreground hover:bg-surface-hover hover:text-foreground',
                                )}
                            >
                                <Icon
                                    className="h-5 w-5 shrink-0"
                                    strokeWidth={active ? 2.1 : ICON_STROKE}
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
    );
}
