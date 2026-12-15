function safeDate(iso: string): Date | null {
    const parsed = new Date(iso);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function getDateParts(
    date: Date,
    timezone: string,
): { year: number; month: number; day: number } {
    try {
        const parts = new Intl.DateTimeFormat('en-US', {
            timeZone: timezone,
            year: 'numeric',
            month: 'numeric',
            day: 'numeric',
        }).formatToParts(date);

        const lookup = Object.fromEntries(
            parts.map((part) => [part.type, part.value]),
        );

        return {
            year: Number.parseInt(lookup.year ?? '1970', 10),
            month: Number.parseInt(lookup.month ?? '1', 10),
            day: Number.parseInt(lookup.day ?? '1', 10),
        };
    } catch {
        return {
            year: date.getUTCFullYear(),
            month: date.getUTCMonth() + 1,
            day: date.getUTCDate(),
        };
    }
}

export function formatShortDate(
    iso: string,
    timezone = 'UTC',
    includeYear = true,
): string {
    const date = safeDate(iso);
    if (!date) return iso;
    try {
        return new Intl.DateTimeFormat('en-US', {
            timeZone: timezone,
            month: 'short',
            day: 'numeric',
            ...(includeYear ? { year: 'numeric' } : {}),
        }).format(date);
    } catch {
        return date.toISOString().slice(0, 10);
    }
}

export function formatLongDate(iso: string, timezone = 'UTC'): string {
    const date = safeDate(iso);
    if (!date) return iso;
    try {
        return new Intl.DateTimeFormat('en-US', {
            timeZone: timezone,
            month: 'long',
            day: 'numeric',
            year: 'numeric',
        }).format(date);
    } catch {
        return date.toISOString().slice(0, 10);
    }
}

export function formatDateTime(iso: string, timezone = 'UTC'): string {
    const date = safeDate(iso);
    if (!date) return iso;
    try {
        return new Intl.DateTimeFormat('en-US', {
            timeZone: timezone,
            month: 'short',
            day: 'numeric',
            year: 'numeric',
            hour: 'numeric',
            minute: '2-digit',
        }).format(date);
    } catch {
        return date.toISOString();
    }
}

/**
 * Formats a half-open [starts_at, ends_at) backend interval into an inclusive
 * human-readable calendar range in the supplied IANA tracking timezone.
 * Never reconstructs period bounds from device time or adds the exclusive end day.
 */
export function formatHalfOpenPeriodRange(
    startsAtIso: string,
    endsAtIso: string,
    periodType: 'daily' | 'weekly' | 'monthly',
    timezone = 'UTC',
): string {
    const start = safeDate(startsAtIso);
    const end = safeDate(endsAtIso);
    if (!start || !end) return '—';

    // Subtract 1ms so exclusive [start, end) lands on the last included instant.
    const inclusiveEndMs = Math.max(start.getTime(), end.getTime() - 1);
    const inclusiveEnd = new Date(inclusiveEndMs);

    const startParts = getDateParts(start, timezone);
    const endParts = getDateParts(inclusiveEnd, timezone);

    if (
        periodType === 'daily' ||
        (startParts.year === endParts.year &&
            startParts.month === endParts.month &&
            startParts.day === endParts.day)
    ) {
        return formatLongDate(startsAtIso, timezone);
    }

    const monthFormatter = new Intl.DateTimeFormat('en-US', {
        timeZone: timezone,
        month: 'long',
    });

    if (
        startParts.year === endParts.year &&
        startParts.month === endParts.month
    ) {
        const monthName = monthFormatter.format(start);
        return `${monthName} ${startParts.day}–${endParts.day}, ${startParts.year}`;
    }

    if (startParts.year === endParts.year) {
        return `${formatShortDate(startsAtIso, timezone, false)} – ${formatShortDate(inclusiveEnd.toISOString(), timezone, false)}, ${startParts.year}`;
    }

    return `${formatShortDate(startsAtIso, timezone, true)} – ${formatShortDate(inclusiveEnd.toISOString(), timezone, true)}`;
}

/**
 * Formats a half-open target validity interval [effective_from, effective_until).
 */
export function formatTargetValidityRange(
    effectiveFromIso: string,
    effectiveUntilIso: string | null,
    timezone = 'UTC',
): string {
    const startLabel = formatShortDate(effectiveFromIso, timezone, true);
    if (!effectiveUntilIso) {
        return `From ${startLabel}`;
    }
    const end = safeDate(effectiveUntilIso);
    const start = safeDate(effectiveFromIso);
    if (!end || !start) {
        return `${startLabel} – ${formatShortDate(effectiveUntilIso, timezone, true)}`;
    }
    const inclusiveEnd = new Date(Math.max(start.getTime(), end.getTime() - 1));
    const endLabel = formatShortDate(
        inclusiveEnd.toISOString(),
        timezone,
        true,
    );
    return `${startLabel} – ${endLabel}`;
}

export function formatIneligibilityReason(reason: string): string {
    switch (reason) {
        case 'initial_partial_period':
            return 'This habit started partway through this tracking period and does not count toward consistency statistics.';
        case 'archived_during_period':
            return 'This period was interrupted by an archive status change and is excluded from consistency statistics.';
        case 'restored_during_period':
            return 'This habit was restored partway through this tracking period and does not count toward consistency statistics.';
        case 'target_transition_partial':
            return 'A target frequency change activated partway through this period and is excluded from consistency statistics.';
        case 'timezone_transition':
            return 'A tracking timezone change affected boundaries during this period.';
        default:
            return 'This period does not meet full-period eligibility criteria for streaks.';
    }
}

export function getTrackingDateKey(iso: string, timezone = 'UTC'): string {
    const date = safeDate(iso);
    if (!date) return iso.slice(0, 10);
    const parts = getDateParts(date, timezone);
    return `${String(parts.year).padStart(4, '0')}-${String(parts.month).padStart(2, '0')}-${String(parts.day).padStart(2, '0')}`;
}

export function addDaysToDateKey(dateKey: string, deltaDays: number): string {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey.trim());
    if (!match) return dateKey;
    const year = Number.parseInt(match[1]!, 10);
    const month = Number.parseInt(match[2]!, 10);
    const day = Number.parseInt(match[3]!, 10);
    const shifted = new Date(Date.UTC(year, month - 1, day + deltaDays));
    return `${String(shifted.getUTCFullYear()).padStart(4, '0')}-${String(shifted.getUTCMonth() + 1).padStart(2, '0')}-${String(shifted.getUTCDate()).padStart(2, '0')}`;
}

export function getMonthStartDateKey(dateKey: string): string {
    const match = /^(\d{4})-(\d{2})-\d{2}$/.exec(dateKey.trim());
    if (!match) return dateKey;
    return `${match[1]}-${match[2]}-01`;
}

export function getTodayAndYesterdayKeys(
    nowIso: string,
    timezone = 'UTC',
): { today: string; yesterday: string } {
    const today = getTrackingDateKey(nowIso, timezone);
    return {
        today,
        yesterday: addDaysToDateKey(today, -1),
    };
}

export function formatDateKeyLabel(
    dateKey: string,
    options?: { includeWeekday?: boolean; monthStyle?: 'short' | 'long' },
): string {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey.trim());
    if (!match) return dateKey;
    const year = Number.parseInt(match[1]!, 10);
    const month = Number.parseInt(match[2]!, 10);
    const day = Number.parseInt(match[3]!, 10);
    const utcNoon = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
    return new Intl.DateTimeFormat('en-US', {
        timeZone: 'UTC',
        ...(options?.includeWeekday ? { weekday: 'long' } : {}),
        month: options?.monthStyle ?? 'short',
        day: 'numeric',
        year: 'numeric',
    }).format(utcNoon);
}

export function formatTimelineDateHeading(
    dateKey: string,
    nowIso: string,
    timezone = 'UTC',
): { title: string; subtitle: string | null } {
    const { today, yesterday } = getTodayAndYesterdayKeys(nowIso, timezone);
    if (dateKey === today) {
        return {
            title: 'Today',
            subtitle: formatDateKeyLabel(dateKey),
        };
    }
    if (dateKey === yesterday) {
        return {
            title: 'Yesterday',
            subtitle: formatDateKeyLabel(dateKey),
        };
    }
    return {
        title: formatDateKeyLabel(dateKey, { includeWeekday: true }),
        subtitle: null,
    };
}

export function formatTimeInZone(iso: string, timezone = 'UTC'): string {
    const date = safeDate(iso);
    if (!date) return iso;
    try {
        return new Intl.DateTimeFormat('en-US', {
            timeZone: timezone,
            hour: 'numeric',
            minute: '2-digit',
        }).format(date);
    } catch {
        return date.toISOString().slice(11, 16);
    }
}

export function getShortZoneLabel(iso: string, timezone = 'UTC'): string {
    const date = safeDate(iso);
    if (!date) return timezone;
    return getShortZoneAbbreviation(date.getTime(), timezone) || timezone;
}

export function validateLocalDateRange(
    from: string,
    to: string,
): string | null {
    const checkSingle = (value: string, label: string): string | null => {
        const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
        if (!match) {
            return `${label} date must use YYYY-MM-DD format.`;
        }
        const y = Number.parseInt(match[1]!, 10);
        const m = Number.parseInt(match[2]!, 10);
        const d = Number.parseInt(match[3]!, 10);
        const check = new Date(Date.UTC(y, m - 1, d));
        if (
            y === 0 ||
            check.getUTCFullYear() !== y ||
            check.getUTCMonth() !== m - 1 ||
            check.getUTCDate() !== d
        ) {
            return `Choose a valid ${label.toLowerCase()} calendar date.`;
        }
        return null;
    };

    if (!from.trim() && !to.trim()) {
        return null;
    }
    if (!from.trim() || !to.trim()) {
        return 'Select both a start date and an end date.';
    }
    const fromErr = checkSingle(from, 'Start');
    if (fromErr) return fromErr;
    const toErr = checkSingle(to, 'End');
    if (toErr) return toErr;

    if (from > to) {
        return 'The end date must be on or after the start date.';
    }
    return null;
}

export function formatHalfOpenPeriodQueryRange(
    startsAtIso: string,
    endsAtIso: string,
    timezone = 'UTC',
): { from: string; to: string } | null {
    const start = safeDate(startsAtIso);
    const end = safeDate(endsAtIso);
    if (!start || !end) return null;
    const inclusiveEnd = new Date(Math.max(start.getTime(), end.getTime() - 1));
    return {
        from: getTrackingDateKey(start.toISOString(), timezone),
        to: getTrackingDateKey(inclusiveEnd.toISOString(), timezone),
    };
}

interface WallClockParts {
    year: number;
    month: number;
    day: number;
    hour: number;
    minute: number;
    second: number;
}

function getWallClockPartsInZone(
    utcMs: number,
    timezone: string,
): WallClockParts {
    const date = new Date(utcMs);
    const formatter = new Intl.DateTimeFormat('en-US', {
        timeZone: timezone,
        hourCycle: 'h23',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
    });
    const parts = formatter.formatToParts(date);
    const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
    return {
        year: Number.parseInt(map.year ?? '1970', 10),
        month: Number.parseInt(map.month ?? '1', 10),
        day: Number.parseInt(map.day ?? '1', 10),
        hour: Number.parseInt(map.hour ?? '0', 10) % 24,
        minute: Number.parseInt(map.minute ?? '0', 10),
        second: Number.parseInt(map.second ?? '0', 10),
    };
}

function getZoneOffsetMinutes(utcMs: number, timezone: string): number {
    const parts = getWallClockPartsInZone(utcMs, timezone);
    const asUtc = Date.UTC(
        parts.year,
        parts.month - 1,
        parts.day,
        parts.hour,
        parts.minute,
        parts.second,
    );
    return Math.round((asUtc - utcMs) / 60_000);
}

export function formatOffsetMinutes(offsetMinutes: number): string {
    const sign = offsetMinutes >= 0 ? '+' : '-';
    const abs = Math.abs(offsetMinutes);
    const hours = String(Math.floor(abs / 60)).padStart(2, '0');
    const mins = String(abs % 60).padStart(2, '0');
    return `${sign}${hours}:${mins}`;
}

function getShortZoneAbbreviation(utcMs: number, timezone: string): string {
    try {
        const parts = new Intl.DateTimeFormat('en-US', {
            timeZone: timezone,
            timeZoneName: 'short',
        }).formatToParts(new Date(utcMs));
        return parts.find((p) => p.type === 'timeZoneName')?.value ?? '';
    } catch {
        return '';
    }
}

export function formatIsoAsDateAndTimeInZone(
    iso: string,
    timezone: string,
): { date: string; time: string } {
    const parsed = safeDate(iso) ?? new Date();
    const parts = getWallClockPartsInZone(parsed.getTime(), timezone);
    return {
        date: `${String(parts.year).padStart(4, '0')}-${String(parts.month).padStart(2, '0')}-${String(parts.day).padStart(2, '0')}`,
        time: `${String(parts.hour).padStart(2, '0')}:${String(parts.minute).padStart(2, '0')}`,
    };
}

export interface ZonedInstantCandidate {
    iso: string;
    utcIso: string;
    utcMs: number;
    offsetMinutes: number;
    offsetLabel: string;
    zoneShortName: string;
}

export type ZonedDateTimeResolution =
    | { status: 'invalid'; message: string }
    | { status: 'nonexistent'; message: string }
    | { status: 'valid'; candidate: ZonedInstantCandidate }
    | {
          status: 'ambiguous';
          options: [ZonedInstantCandidate, ZonedInstantCandidate];
      };

/**
 * Resolves a local date ("YYYY-MM-DD") and time ("HH:mm") inside a specific
 * IANA tracking timezone into an ISO-8601 timestamp with explicit UTC offset.
 * Detects both nonexistent spring-forward gaps and ambiguous fall-back folds.
 */
export function resolveZonedDateTime(
    dateStr: string,
    timeStr: string,
    timezone: string,
): ZonedDateTimeResolution {
    const dateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
    const timeMatch = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(timeStr.trim());
    if (!dateMatch || !timeMatch) {
        return {
            status: 'invalid',
            message: 'Enter a valid calendar date and time.',
        };
    }

    const year = Number.parseInt(dateMatch[1]!, 10);
    const month = Number.parseInt(dateMatch[2]!, 10);
    const day = Number.parseInt(dateMatch[3]!, 10);
    const hour = Number.parseInt(timeMatch[1]!, 10);
    const minute = Number.parseInt(timeMatch[2]!, 10);

    const checkDate = new Date(Date.UTC(year, month - 1, day));
    if (
        checkDate.getUTCFullYear() !== year ||
        checkDate.getUTCMonth() !== month - 1 ||
        checkDate.getUTCDate() !== day ||
        year < 1900
    ) {
        return {
            status: 'invalid',
            message: 'Enter a valid calendar date.',
        };
    }

    const naiveUtcMs = Date.UTC(year, month - 1, day, hour, minute, 0);

    // Sample offsets across a wide +/- 16h window around the naive UTC instant
    // so both sides of any DST transition are discovered accurately.
    const candidateOffsets = new Set<number>();
    for (let deltaHours = -16; deltaHours <= 16; deltaHours += 2) {
        candidateOffsets.add(
            getZoneOffsetMinutes(naiveUtcMs + deltaHours * 3_600_000, timezone),
        );
    }

    const matchesByUtcMs = new Map<number, ZonedInstantCandidate>();
    for (const offsetMinutes of candidateOffsets) {
        const candidateUtcMs = naiveUtcMs - offsetMinutes * 60_000;
        const resolvedParts = getWallClockPartsInZone(candidateUtcMs, timezone);
        if (
            resolvedParts.year === year &&
            resolvedParts.month === month &&
            resolvedParts.day === day &&
            resolvedParts.hour === hour &&
            resolvedParts.minute === minute
        ) {
            const actualOffset = getZoneOffsetMinutes(candidateUtcMs, timezone);
            const offsetLabel = formatOffsetMinutes(actualOffset);
            const iso = `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}T${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}:00${offsetLabel}`;
            matchesByUtcMs.set(candidateUtcMs, {
                iso,
                utcIso: new Date(candidateUtcMs).toISOString(),
                utcMs: candidateUtcMs,
                offsetMinutes: actualOffset,
                offsetLabel,
                zoneShortName: getShortZoneAbbreviation(
                    candidateUtcMs,
                    timezone,
                ),
            });
        }
    }

    const matches = Array.from(matchesByUtcMs.values()).sort(
        (a, b) => a.utcMs - b.utcMs,
    );

    if (matches.length === 0) {
        return {
            status: 'nonexistent',
            message: `That local time did not occur in ${timezone} due to a clock change. Choose a different time.`,
        };
    }

    if (matches.length === 1) {
        return {
            status: 'valid',
            candidate: matches[0]!,
        };
    }

    return {
        status: 'ambiguous',
        options: [matches[0]!, matches[matches.length - 1]!],
    };
}
