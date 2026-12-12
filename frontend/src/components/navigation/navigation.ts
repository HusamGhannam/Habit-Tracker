import {
    ChartNoAxesCombined,
    History,
    LayoutGrid,
    Settings,
    type LucideIcon,
} from 'lucide-react';

export interface PrimaryNavItem {
    id: 'habits' | 'history' | 'analytics' | 'settings';
    label: string;
    to: string;
    icon: LucideIcon;
    description: string;
}

export const PRIMARY_NAV_ITEMS: readonly PrimaryNavItem[] = [
    {
        id: 'habits',
        label: 'Habits',
        to: '/habits',
        icon: LayoutGrid,
        description: 'Daily, weekly, and monthly habit workspace',
    },
    {
        id: 'history',
        label: 'History',
        to: '/history',
        icon: History,
        description: 'Recorded activity timeline and entries',
    },
    {
        id: 'analytics',
        label: 'Analytics',
        to: '/analytics',
        icon: ChartNoAxesCombined,
        description: 'Consistency trends and performance summaries',
    },
    {
        id: 'settings',
        label: 'Settings',
        to: '/settings',
        icon: Settings,
        description: 'Account, timezone, and appearance preferences',
    },
] as const;

export function isPrimaryNavActive(
    pathname: string,
    item: PrimaryNavItem,
): boolean {
    return pathname === item.to || pathname.startsWith(`${item.to}/`);
}
