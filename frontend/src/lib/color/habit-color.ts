export interface HabitPaletteOption {
    id: string;
    label: string;
    hex: string;
}

export const HABIT_PALETTE: readonly HabitPaletteOption[] = [
    { id: 'ocean', label: 'Ocean blue', hex: '#2563EB' },
    { id: 'forest', label: 'Forest green', hex: '#16A34A' },
    { id: 'lavender', label: 'Lavender', hex: '#7C3AED' },
    { id: 'sunset', label: 'Sunset orange', hex: '#EA580C' },
    { id: 'rose', label: 'Rose', hex: '#DB2777' },
    { id: 'teal', label: 'Teal', hex: '#0D9488' },
    { id: 'amber', label: 'Amber', hex: '#D97706' },
    { id: 'slate', label: 'Slate', hex: '#475569' },
] as const;

export interface Rgb {
    r: number;
    g: number;
    b: number;
}

export interface HabitCardTheme {
    surfaceBg: string;
    borderColor: string;
    foreground: string;
    mutedForeground: string;
    iconBg: string;
    iconColor: string;
    trackBg: string;
    trackFill: string;
    actionBg: string;
    actionFg: string;
    actionBorder: string;
    paintRatio: number;
    contrast: number;
}

const DEFAULT_RGB: Rgb = { r: 37, g: 99, b: 235 };

export function parseHex(hex: string): Rgb {
    const clean = hex.trim().replace(/^#/, '');
    if (!/^[0-9a-fA-F]{6}$/.test(clean)) {
        return DEFAULT_RGB;
    }
    return {
        r: parseInt(clean.slice(0, 2), 16),
        g: parseInt(clean.slice(2, 4), 16),
        b: parseInt(clean.slice(4, 6), 16),
    };
}

function toHex({ r, g, b }: Rgb): string {
    const clampByte = (value: number) =>
        Math.max(0, Math.min(255, Math.round(value)))
            .toString(16)
            .padStart(2, '0');
    return `#${clampByte(r)}${clampByte(g)}${clampByte(b)}`;
}

function toLinear(channel: number): number {
    const srgb = channel / 255;
    return srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
}

export function relativeLuminance(rgb: Rgb): number {
    return (
        0.2126 * toLinear(rgb.r) +
        0.7152 * toLinear(rgb.g) +
        0.0722 * toLinear(rgb.b)
    );
}

export function contrastRatio(a: Rgb, b: Rgb): number {
    const l1 = relativeLuminance(a);
    const l2 = relativeLuminance(b);
    const lighter = Math.max(l1, l2);
    const darker = Math.min(l1, l2);
    return (lighter + 0.05) / (darker + 0.05);
}

export function contrastRatioHex(hexA: string, hexB: string): number {
    return contrastRatio(parseHex(hexA), parseHex(hexB));
}

function mixRgb(from: Rgb, to: Rgb, ratio: number): Rgb {
    const t = Math.max(0, Math.min(1, ratio));
    return {
        r: from.r + (to.r - from.r) * t,
        g: from.g + (to.g - from.g) * t,
        b: from.b + (to.b - from.b) * t,
    };
}

function resolveLightEndpoint(base: Rgb): Rgb {
    const white: Rgb = { r: 255, g: 255, b: 255 };
    const black: Rgb = { r: 15, g: 23, b: 42 };
    if (contrastRatio(base, white) >= 4.7) {
        return base;
    }
    let candidate = base;
    for (let step = 1; step <= 16; step++) {
        candidate = mixRgb(base, black, step / 16);
        if (contrastRatio(candidate, white) >= 4.7) {
            return candidate;
        }
    }
    return candidate;
}

function resolveDarkEndpoint(base: Rgb): Rgb {
    const lightText: Rgb = { r: 241, g: 245, b: 249 };
    const deepDark: Rgb = { r: 15, g: 17, b: 23 };
    const anchored = mixRgb(deepDark, base, 0.7);
    if (contrastRatio(anchored, lightText) >= 5.0) {
        return anchored;
    }
    let candidate = anchored;
    for (let step = 1; step <= 12; step++) {
        candidate = mixRgb(anchored, deepDark, step / 12);
        if (contrastRatio(candidate, lightText) >= 5.0) {
            return candidate;
        }
    }
    return candidate;
}

function ensureContrast(
    surface: Rgb,
    darkInk: Rgb,
    lightInk: Rgb,
): {
    surface: Rgb;
    ink: { primary: Rgb; muted: Rgb; isDarkSurface: boolean; ratio: number };
} {
    let current = surface;
    const darkContrast = contrastRatio(current, darkInk);
    const lightContrast = contrastRatio(current, lightInk);
    const preferLightInk = lightContrast >= darkContrast;

    if (preferLightInk) {
        const deepAnchor: Rgb = { r: 10, g: 14, b: 22 };
        for (let step = 0; step < 16; step++) {
            if (contrastRatio(current, lightInk) >= 4.65) break;
            current = mixRgb(current, deepAnchor, 0.12);
        }
        return {
            surface: current,
            ink: {
                primary: lightInk,
                muted: mixRgb(lightInk, current, 0.2),
                isDarkSurface: true,
                ratio: contrastRatio(current, lightInk),
            },
        };
    }

    const whiteAnchor: Rgb = { r: 255, g: 255, b: 255 };
    for (let step = 0; step < 16; step++) {
        if (contrastRatio(current, darkInk) >= 4.65) break;
        current = mixRgb(current, whiteAnchor, 0.12);
    }
    return {
        surface: current,
        ink: {
            primary: darkInk,
            muted: mixRgb(darkInk, current, 0.32),
            isDarkSurface: false,
            ratio: contrastRatio(current, darkInk),
        },
    };
}

/**
 * Presentation-only utility deriving monotonic habit surface colors from a
 * base hex color and a backend-supplied completion percentage.
 * Paint intensity is capped at 100%, while foreground ink is chosen via WCAG
 * contrast calculations rather than a fixed percentage cutoff.
 */
export function getHabitCardTheme(
    baseHex: string,
    rawPercentage: number,
    isDarkMode: boolean,
): HabitCardTheme {
    const base = parseHex(baseHex);
    const paintRatio = Math.max(
        0,
        Math.min(1, Number.isFinite(rawPercentage) ? rawPercentage / 100 : 0),
    );

    const darkInk: Rgb = { r: 15, g: 23, b: 42 };
    const lightInk: Rgb = { r: 248, g: 250, b: 252 };

    if (!isDarkMode) {
        const endpoint = resolveLightEndpoint(base);
        const startSurface = mixRgb(
            { r: 255, g: 255, b: 255 },
            endpoint,
            0.055,
        );
        const mixWeight = Math.pow(paintRatio, 0.92) * 0.94;
        const rawSurface = mixRgb(startSurface, endpoint, mixWeight);
        const { surface: adjustedSurface, ink } = ensureContrast(
            rawSurface,
            darkInk,
            lightInk,
        );

        const borderRgb = ink.isDarkSurface
            ? mixRgb(adjustedSurface, lightInk, 0.22)
            : mixRgb(adjustedSurface, endpoint, 0.22);

        const trackBgRgb = ink.isDarkSurface
            ? mixRgb(adjustedSurface, lightInk, 0.24)
            : mixRgb(adjustedSurface, endpoint, 0.16);
        const trackFillRgb = ink.isDarkSurface ? lightInk : endpoint;

        const iconBgRgb = ink.isDarkSurface
            ? mixRgb(adjustedSurface, lightInk, 0.16)
            : mixRgb(adjustedSurface, endpoint, 0.14);
        const iconColorRgb = ink.isDarkSurface ? lightInk : endpoint;

        const actionBgRgb = ink.isDarkSurface
            ? mixRgb(adjustedSurface, lightInk, 0.18)
            : mixRgb(adjustedSurface, endpoint, 0.12);

        return {
            surfaceBg: toHex(adjustedSurface),
            borderColor: toHex(borderRgb),
            foreground: toHex(ink.primary),
            mutedForeground: toHex(ink.muted),
            iconBg: toHex(iconBgRgb),
            iconColor: toHex(iconColorRgb),
            trackBg: toHex(trackBgRgb),
            trackFill: toHex(trackFillRgb),
            actionBg: toHex(actionBgRgb),
            actionFg: toHex(ink.isDarkSurface ? lightInk : endpoint),
            actionBorder: toHex(
                ink.isDarkSurface
                    ? mixRgb(adjustedSurface, lightInk, 0.3)
                    : mixRgb(adjustedSurface, endpoint, 0.28),
            ),
            paintRatio,
            contrast: Number(ink.ratio.toFixed(2)),
        };
    }

    const darkCanvas: Rgb = { r: 25, g: 29, b: 39 };
    const startSurface = mixRgb(darkCanvas, base, 0.09);
    const endpoint = resolveDarkEndpoint(base);
    const rawSurface = mixRgb(startSurface, endpoint, paintRatio * 0.92);
    const { surface, ink } = ensureContrast(rawSurface, darkInk, lightInk);

    const vibrantAccent = mixRgb(base, { r: 241, g: 245, b: 249 }, 0.35);

    return {
        surfaceBg: toHex(surface),
        borderColor: toHex(mixRgb(surface, vibrantAccent, 0.3)),
        foreground: toHex(ink.primary),
        mutedForeground: toHex(ink.muted),
        iconBg: toHex(mixRgb(surface, vibrantAccent, 0.22)),
        iconColor: toHex(vibrantAccent),
        trackBg: toHex(mixRgb(surface, lightInk, 0.18)),
        trackFill: toHex(vibrantAccent),
        actionBg: toHex(mixRgb(surface, vibrantAccent, 0.2)),
        actionFg: toHex(lightInk),
        actionBorder: toHex(mixRgb(surface, vibrantAccent, 0.38)),
        paintRatio,
        contrast: Number(ink.ratio.toFixed(2)),
    };
}
