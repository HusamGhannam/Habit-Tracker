import { Plus } from 'lucide-react';
import type { HabitCardTheme } from '@/lib/color/habit-color';
import { ICON_STROKE } from '@/lib/icons/habit-icons';

export interface QuickLogButtonProps {
    habitName: string;
    cardTheme: HabitCardTheme;
    onClick: () => void;
}

export function QuickLogButton({
    habitName,
    cardTheme,
    onClick,
}: QuickLogButtonProps) {
    return (
        <button
            type="button"
            onClick={onClick}
            aria-label={`Log activity for ${habitName}`}
            className="relative z-10 inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl border transition-transform duration-150 hover:scale-[1.03] active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            style={{
                backgroundColor: cardTheme.actionBg,
                color: cardTheme.actionFg,
                borderColor: cardTheme.actionBorder,
            }}
        >
            <Plus
                className="h-5 w-5"
                strokeWidth={ICON_STROKE}
                aria-hidden="true"
            />
        </button>
    );
}
