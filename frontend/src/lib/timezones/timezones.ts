export interface TimezoneOption {
    id: string;
    region: string;
    label: string;
    offsetLabel: string;
    searchText: string;
}

const FALLBACK_IANA_TIMEZONES: readonly string[] = [
    'UTC',
    'America/New_York',
    'America/Chicago',
    'America/Denver',
    'America/Los_Angeles',
    'America/Anchorage',
    'America/Phoenix',
    'America/Toronto',
    'America/Vancouver',
    'America/Mexico_City',
    'America/Bogota',
    'America/Lima',
    'America/Santiago',
    'America/Sao_Paulo',
    'America/Argentina/Buenos_Aires',
    'Europe/London',
    'Europe/Dublin',
    'Europe/Lisbon',
    'Europe/Paris',
    'Europe/Berlin',
    'Europe/Amsterdam',
    'Europe/Brussels',
    'Europe/Madrid',
    'Europe/Rome',
    'Europe/Zurich',
    'Europe/Vienna',
    'Europe/Stockholm',
    'Europe/Warsaw',
    'Europe/Athens',
    'Europe/Istanbul',
    'Africa/Cairo',
    'Africa/Lagos',
    'Africa/Johannesburg',
    'Africa/Nairobi',
    'Asia/Dubai',
    'Asia/Riyadh',
    'Asia/Karachi',
    'Asia/Kolkata',
    'Asia/Dhaka',
    'Asia/Bangkok',
    'Asia/Jakarta',
    'Asia/Singapore',
    'Asia/Hong_Kong',
    'Asia/Shanghai',
    'Asia/Taipei',
    'Asia/Seoul',
    'Asia/Tokyo',
    'Australia/Perth',
    'Australia/Adelaide',
    'Australia/Sydney',
    'Australia/Melbourne',
    'Pacific/Auckland',
    'Pacific/Honolulu',
];

let cachedZones: TimezoneOption[] | null = null;

export function isValidIanaTimezone(timezone: string): boolean {
    const trimmed = timezone.trim();
    if (!trimmed || trimmed.length > 100) {
        return false;
    }

    try {
        new Intl.DateTimeFormat('en-US', { timeZone: trimmed });
        return true;
    } catch {
        return false;
    }
}

export function detectDeviceTimezone(): string | null {
    try {
        const resolved = Intl.DateTimeFormat().resolvedOptions().timeZone;
        if (resolved && isValidIanaTimezone(resolved)) {
            return resolved;
        }
    } catch {
        // Ignore restricted environment failures
    }
    return null;
}

export function formatTimezoneOffsetLabel(
    timezone: string,
    date = new Date(),
): string {
    try {
        const parts = new Intl.DateTimeFormat('en-US', {
            timeZone: timezone,
            timeZoneName: 'shortOffset',
        }).formatToParts(date);
        const raw = parts.find((part) => part.type === 'timeZoneName')?.value;
        if (raw) {
            return raw === 'GMT' ? 'UTC+0' : raw.replace('GMT', 'UTC');
        }
    } catch {
        // Fall through to generic label
    }
    return 'UTC';
}

export function formatCurrentLocalTimeInZone(
    timezone: string,
    date = new Date(),
): string {
    try {
        return new Intl.DateTimeFormat('en-US', {
            timeZone: timezone,
            weekday: 'short',
            hour: 'numeric',
            minute: '2-digit',
        }).format(date);
    } catch {
        return 'Time unavailable';
    }
}

function getRawSupportedTimezones(): string[] {
    try {
        const intlWithSupportedValues = Intl as unknown as {
            supportedValuesOf?: (key: 'timeZone') => string[];
        };
        if (typeof intlWithSupportedValues.supportedValuesOf === 'function') {
            const values =
                intlWithSupportedValues.supportedValuesOf('timeZone');
            if (Array.isArray(values) && values.length > 0) {
                return Array.from(new Set(['UTC', ...values]));
            }
        }
    } catch {
        // Use fallback list when Intl.supportedValuesOf is unavailable
    }

    return [...FALLBACK_IANA_TIMEZONES];
}

function buildTimezoneOption(id: string, referenceDate: Date): TimezoneOption {
    const segments = id.split('/');
    const region = segments.length > 1 ? segments[0]! : 'Global';
    const cityRaw =
        segments.length > 1 ? segments.slice(1).join(' / ') : segments[0]!;
    const label = cityRaw.replace(/_/g, ' ');
    const offsetLabel = formatTimezoneOffsetLabel(id, referenceDate);

    return {
        id,
        region,
        label,
        offsetLabel,
        searchText: `${id} ${label} ${region} ${offsetLabel}`.toLowerCase(),
    };
}

export function getAvailableTimezones(): TimezoneOption[] {
    if (cachedZones) {
        return cachedZones;
    }

    const referenceDate = new Date();
    const raw = getRawSupportedTimezones();
    cachedZones = raw
        .map((id) => buildTimezoneOption(id, referenceDate))
        .sort((a, b) => a.id.localeCompare(b.id));

    return cachedZones;
}

export function formatTimezoneDisplayName(timezone: string): string {
    const segments = timezone.split('/');
    if (segments.length <= 1) {
        return timezone;
    }
    return `${segments.slice(1).join(' / ').replace(/_/g, ' ')} (${timezone})`;
}
