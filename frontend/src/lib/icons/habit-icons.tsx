import {
    BookOpen,
    Brain,
    CheckCircle2,
    Clock,
    Code2,
    Droplets,
    Dumbbell,
    FileText,
    Flame,
    Footprints,
    Heart,
    Moon,
    Music,
    PenLine,
    Sparkles,
    Sun,
    Target,
    type LucideIcon,
} from 'lucide-react';

export const ICON_SIZES = {
    xs: 14,
    sm: 16,
    md: 20,
    lg: 24,
} as const;

export const ICON_STROKE = 1.75;

export interface HabitIconOption {
    id: string;
    label: string;
    category: string;
    icon: LucideIcon;
}

export const HABIT_ICON_ITEMS: readonly HabitIconOption[] = [
    {
        id: 'book-open',
        label: 'Reading',
        category: 'Reading and learning',
        icon: BookOpen,
    },
    {
        id: 'file-text',
        label: 'Study notes',
        category: 'Reading and learning',
        icon: FileText,
    },
    {
        id: 'code',
        label: 'Programming',
        category: 'Work and programming',
        icon: Code2,
    },
    {
        id: 'dumbbell',
        label: 'Strength',
        category: 'Fitness and movement',
        icon: Dumbbell,
    },
    {
        id: 'footprints',
        label: 'Walking',
        category: 'Fitness and movement',
        icon: Footprints,
    },
    {
        id: 'droplets',
        label: 'Hydration',
        category: 'Health and hydration',
        icon: Droplets,
    },
    {
        id: 'heart',
        label: 'Health',
        category: 'Health and hydration',
        icon: Heart,
    },
    {
        id: 'brain',
        label: 'Mindfulness',
        category: 'Mindfulness',
        icon: Brain,
    },
    {
        id: 'sparkles',
        label: 'Growth',
        category: 'Mindfulness',
        icon: Sparkles,
    },
    {
        id: 'moon',
        label: 'Sleep',
        category: 'Sleep',
        icon: Moon,
    },
    {
        id: 'sun',
        label: 'Morning',
        category: 'Personal organization',
        icon: Sun,
    },
    {
        id: 'clock',
        label: 'Time block',
        category: 'Personal organization',
        icon: Clock,
    },
    {
        id: 'music',
        label: 'Music',
        category: 'Creativity',
        icon: Music,
    },
    {
        id: 'pen-line',
        label: 'Journaling',
        category: 'Creativity',
        icon: PenLine,
    },
    {
        id: 'flame',
        label: 'Momentum',
        category: 'General goals',
        icon: Flame,
    },
    {
        id: 'check-circle',
        label: 'Daily check',
        category: 'General goals',
        icon: CheckCircle2,
    },
    {
        id: 'target',
        label: 'Focus goal',
        category: 'General goals',
        icon: Target,
    },
] as const;

const ICON_MAP: Record<string, LucideIcon> = Object.fromEntries(
    HABIT_ICON_ITEMS.map((item) => [item.id, item.icon]),
);

export const HABIT_ICON_OPTIONS = HABIT_ICON_ITEMS.map((item) => item.id);

export function getHabitIcon(name: string): LucideIcon {
    return ICON_MAP[name] ?? Target;
}

export function BrandMark({ className = 'h-6 w-6' }: { className?: string }) {
    return (
        <svg
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
            className={className}
        >
            <rect
                x="3"
                y="15"
                width="5"
                height="6"
                rx="1.5"
                fill="currentColor"
                opacity="0.45"
            />
            <rect
                x="9.5"
                y="10"
                width="5"
                height="11"
                rx="1.5"
                fill="currentColor"
                opacity="0.72"
            />
            <rect
                x="16"
                y="4"
                width="5"
                height="17"
                rx="1.5"
                fill="currentColor"
            />
        </svg>
    );
}
