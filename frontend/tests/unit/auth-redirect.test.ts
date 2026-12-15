import { describe, expect, it } from 'vitest';
import {
    buildLoginRedirectUrl,
    validateSafeReturnPath,
} from '@/lib/auth/redirect';

describe('Auth redirect validation', () => {
    it('allows safe internal application paths with query strings and hashes', () => {
        expect(validateSafeReturnPath('/habits')).toBe('/habits');
        expect(validateSafeReturnPath('/habits/42?tab=periods#top')).toBe(
            '/habits/42?tab=periods#top',
        );
        expect(validateSafeReturnPath('/settings/timezone')).toBe(
            '/settings/timezone',
        );
    });

    it('blocks external URLs, protocol-relative paths, backslashes, and auth/api routes', () => {
        expect(validateSafeReturnPath('https://evil.example/phish')).toBe(
            '/habits',
        );
        expect(validateSafeReturnPath('http://127.0.0.1:9000')).toBe('/habits');
        expect(validateSafeReturnPath('//evil.example/path')).toBe('/habits');
        expect(validateSafeReturnPath('/habits/..//evil.example')).toBe(
            '/habits',
        );
        expect(validateSafeReturnPath('/\\evil.example')).toBe('/habits');
        expect(validateSafeReturnPath('javascript:alert(1)')).toBe('/habits');
        expect(validateSafeReturnPath('/api/v1/me')).toBe('/habits');
        expect(validateSafeReturnPath('/sanctum/csrf-cookie')).toBe('/habits');
        expect(validateSafeReturnPath('/login?redirectTo=/habits')).toBe(
            '/habits',
        );
        expect(validateSafeReturnPath('/register')).toBe('/habits');
        expect(validateSafeReturnPath('/forgot-password')).toBe('/habits');
        expect(validateSafeReturnPath('/reset-password')).toBe('/habits');
    });

    it('builds login redirect URLs with safe return path and optional expired reason', () => {
        expect(buildLoginRedirectUrl('/habits/42?view=overview')).toBe(
            '/login?redirectTo=%2Fhabits%2F42%3Fview%3Doverview',
        );
        expect(buildLoginRedirectUrl('/settings/timezone', 'expired')).toBe(
            '/login?redirectTo=%2Fsettings%2Ftimezone&reason=expired',
        );
        expect(buildLoginRedirectUrl('https://evil.example', 'expired')).toBe(
            '/login?reason=expired',
        );
        expect(buildLoginRedirectUrl('/login')).toBe('/login');
    });
});
