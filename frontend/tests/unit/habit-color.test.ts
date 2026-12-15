import { describe, expect, it } from 'vitest';
import {
    contrastRatio,
    getHabitCardTheme,
    HABIT_PALETTE,
    relativeLuminance,
} from '@/lib/color/habit-color';

function hexToRgb(hex: string) {
    const clean = hex.replace('#', '');
    return {
        r: parseInt(clean.slice(0, 2), 16),
        g: parseInt(clean.slice(2, 4), 16),
        b: parseInt(clean.slice(4, 6), 16),
    };
}

describe('dynamic habit color progression system', () => {
    it('defines all 8 initial customization palette colors', () => {
        expect(HABIT_PALETTE.map((c) => c.hex)).toEqual([
            '#2563EB',
            '#16A34A',
            '#7C3AED',
            '#EA580C',
            '#DB2777',
            '#0D9488',
            '#D97706',
            '#475569',
        ]);
    });

    it.each([...HABIT_PALETTE.map((c) => c.hex), '#FACC15', '#111827'])(
        'guarantees WCAG AA >= 4.5:1 foreground contrast across 0%..150% in light and dark mode for %s',
        (color) => {
            const percentages = [0, 25, 50, 75, 100, 150];
            for (const isDark of [false, true]) {
                for (const pct of percentages) {
                    const theme = getHabitCardTheme(color, pct, isDark);
                    const ratio = contrastRatio(
                        hexToRgb(theme.surfaceBg),
                        hexToRgb(theme.foreground),
                    );
                    expect(ratio).toBeGreaterThanOrEqual(4.5);
                }
            }
        },
    );

    it('increases intensity monotonically from 0% to 100% in light mode and caps above 100%', () => {
        const t0 = getHabitCardTheme('#2563EB', 0, false);
        const t50 = getHabitCardTheme('#2563EB', 50, false);
        const t100 = getHabitCardTheme('#2563EB', 100, false);
        const t150 = getHabitCardTheme('#2563EB', 150, false);

        const l0 = relativeLuminance(hexToRgb(t0.surfaceBg));
        const l50 = relativeLuminance(hexToRgb(t50.surfaceBg));
        const l100 = relativeLuminance(hexToRgb(t100.surfaceBg));

        expect(l0).toBeGreaterThan(l50);
        expect(l50).toBeGreaterThan(l100);
        expect(t150.surfaceBg).toBe(t100.surfaceBg);
        expect(t150.paintRatio).toBe(1);
    });
});
