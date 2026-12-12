/**
 * Formats a backend decimal string (e.g. "10.000", "2.500") cleanly by
 * trimming unnecessary trailing fractional zeros while preserving exact digits.
 */
export function formatDecimalString(value: string): string {
    const trimmed = value.trim();
    if (!trimmed.includes('.')) {
        return addThousandsSeparators(trimmed);
    }
    const [whole = '0', fraction = ''] = trimmed.split('.');
    const cleanFraction = fraction.replace(/0+$/, '');
    const formattedWhole = addThousandsSeparators(whole);
    return cleanFraction.length > 0
        ? `${formattedWhole}.${cleanFraction}`
        : formattedWhole;
}

function addThousandsSeparators(integerPart: string): string {
    const sign = integerPart.startsWith('-') ? '-' : '';
    const digits = sign ? integerPart.slice(1) : integerPart;
    return sign + digits.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

/**
 * Formats a server-supplied percentage number for display.
 * Never rounds an incomplete value (< 100) up to "100%".
 */
export function formatPercentage(percentage: number): string {
    if (!Number.isFinite(percentage)) {
        return '—';
    }
    if (percentage > 99 && percentage < 100) {
        return '99.9%';
    }
    if (percentage > 0 && percentage < 1) {
        return `${Number(percentage.toFixed(1))}%`;
    }
    if (Number.isInteger(percentage)) {
        return `${percentage}%`;
    }
    const rounded = Math.round(percentage);
    if (rounded === 100 && percentage < 100) {
        return '99%';
    }
    return `${rounded}%`;
}

export function formatFrequencyLabel(
    period: 'daily' | 'weekly' | 'monthly',
): string {
    switch (period) {
        case 'daily':
            return 'Daily';
        case 'weekly':
            return 'Weekly';
        case 'monthly':
            return 'Monthly';
    }
}

export function formatProgressStatusLabel(
    status: 'not_started' | 'in_progress' | 'completed' | 'exceeded',
): string {
    switch (status) {
        case 'not_started':
            return 'Not started';
        case 'in_progress':
            return 'In progress';
        case 'completed':
            return 'Achieved';
        case 'exceeded':
            return 'Exceeded';
    }
}

export function formatStreakStateLabel(
    state: 'secured' | 'pending' | 'broken' | null,
): string {
    switch (state) {
        case 'secured':
            return 'Secured';
        case 'pending':
            return 'Pending';
        case 'broken':
            return 'Broken';
        case null:
            return 'Unavailable';
    }
}

export function getTrackingGreeting(
    timezone: string,
    now = new Date(),
): string {
    try {
        const hourStr = new Intl.DateTimeFormat('en-US', {
            timeZone: timezone,
            hour: 'numeric',
            hour12: false,
        }).format(now);
        const hour = Number.parseInt(hourStr, 10);
        if (hour < 12) return 'Good morning';
        if (hour < 17) return 'Good afternoon';
        return 'Good evening';
    } catch {
        return 'Welcome back';
    }
}

export function formatTrackingDate(timezone: string, now = new Date()): string {
    try {
        return new Intl.DateTimeFormat('en-US', {
            timeZone: timezone,
            weekday: 'long',
            month: 'long',
            day: 'numeric',
        }).format(now);
    } catch {
        return now.toDateString();
    }
}
