const AUTH_GUEST_PREFIXES = [
    '/login',
    '/register',
    '/forgot-password',
    '/reset-password',
];

const FORBIDDEN_PREFIXES = ['/api', '/sanctum'];

/**
 * Validates a return path so login/session redirects can only target safe,
 * internal application routes and never cause open redirects or auth loops.
 */
export function validateSafeReturnPath(
    rawTarget: string | null | undefined,
    fallback = '/habits',
): string {
    if (!rawTarget) {
        return fallback;
    }

    const trimmed = rawTarget.trim();
    if (!trimmed.startsWith('/') || trimmed.startsWith('//')) {
        return fallback;
    }

    // Reject control chars, backslashes, or protocol markers disguised in path
    if (/[\r\n\t\\]/.test(trimmed)) {
        return fallback;
    }

    try {
        const parsed = new URL(trimmed, 'http://localhost');
        if (
            parsed.origin !== 'http://localhost' ||
            parsed.pathname.startsWith('//')
        ) {
            return fallback;
        }

        const normalizedPath = `${parsed.pathname}${parsed.search}${parsed.hash}`;
        const lowerPath = parsed.pathname.toLowerCase();

        if (
            FORBIDDEN_PREFIXES.some(
                (prefix) =>
                    lowerPath === prefix || lowerPath.startsWith(`${prefix}/`),
            )
        ) {
            return fallback;
        }

        if (
            AUTH_GUEST_PREFIXES.some(
                (prefix) =>
                    lowerPath === prefix || lowerPath.startsWith(`${prefix}/`),
            )
        ) {
            return fallback;
        }

        return normalizedPath || fallback;
    } catch {
        return fallback;
    }
}

export function buildLoginRedirectUrl(
    returnTo: string | null | undefined,
    reason?: 'expired',
): string {
    const safeReturn = validateSafeReturnPath(returnTo, '');
    const params = new URLSearchParams();
    if (safeReturn && safeReturn !== '/habits') {
        params.set('redirectTo', safeReturn);
    }
    if (reason === 'expired') {
        params.set('reason', 'expired');
    }
    const query = params.toString();
    return query ? `/login?${query}` : '/login';
}
