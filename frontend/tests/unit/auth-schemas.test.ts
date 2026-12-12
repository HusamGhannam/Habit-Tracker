import { describe, expect, it } from 'vitest';
import {
    forgotPasswordSchema,
    loginSchema,
    registerSchema,
    resetPasswordSchema,
} from '@/features/auth/schemas/auth.schema';
import {
    changePasswordSchema,
    changeTimezoneSchema,
    updateProfileSchema,
} from '@/features/settings/schemas/settings.schema';

describe('Auth and Settings Zod validation schemas', () => {
    it('enforces email, UTF-8 72-byte limit, and null-byte checks on login', () => {
        expect(
            loginSchema.safeParse({
                email: '  Alex@SmallSteps.App  ',
                password: 'any-valid-password',
            }).success,
        ).toBe(true);

        const tooManyBytes = '😀'.repeat(19); // 76 UTF-8 bytes
        const overByteResult = loginSchema.safeParse({
            email: 'alex@smallsteps.app',
            password: tooManyBytes,
        });
        expect(overByteResult.success).toBe(false);

        const nullByteResult = loginSchema.safeParse({
            email: 'alex@smallsteps.app',
            password: 'password\0secret',
        });
        expect(nullByteResult.success).toBe(false);
    });

    it('validates registration without forcing special characters while enforcing 12-char min, match, and IANA timezone', () => {
        const valid = registerSchema.safeParse({
            name: 'Alex Morgan',
            email: 'alex@smallsteps.app',
            password: 'longsimplepassphrase',
            password_confirmation: 'longsimplepassphrase',
            timezone: 'America/New_York',
        });
        expect(valid.success).toBe(true);

        const mismatch = registerSchema.safeParse({
            name: 'Alex Morgan',
            email: 'alex@smallsteps.app',
            password: 'longsimplepassphrase',
            password_confirmation: 'differentpassphrase',
            timezone: 'America/New_York',
        });
        expect(mismatch.success).toBe(false);

        const badTz = registerSchema.safeParse({
            name: 'Alex Morgan',
            email: 'alex@smallsteps.app',
            password: 'longsimplepassphrase',
            password_confirmation: 'longsimplepassphrase',
            timezone: 'Mars/Olympus',
        });
        expect(badTz.success).toBe(false);
    });

    it('validates forgot-password, reset-password, profile, password-change, and timezone schemas', () => {
        expect(
            forgotPasswordSchema.safeParse({ email: 'alex@smallsteps.app' })
                .success,
        ).toBe(true);

        expect(
            resetPasswordSchema.safeParse({
                email: 'alex@smallsteps.app',
                token: 'token-123',
                password: 'updated-strong-password',
                password_confirmation: 'updated-strong-password',
            }).success,
        ).toBe(true);

        expect(
            updateProfileSchema.safeParse({
                name: 'Alex Morgan',
                email: 'alex@smallsteps.app',
            }).success,
        ).toBe(true);

        expect(
            changePasswordSchema.safeParse({
                current_password: 'old-password',
                password: 'new-password-123',
                password_confirmation: 'new-password-123',
            }).success,
        ).toBe(true);

        expect(
            changeTimezoneSchema.safeParse({ timezone: 'Europe/London' })
                .success,
        ).toBe(true);
        expect(
            changeTimezoneSchema.safeParse({ timezone: 'Not/A/Zone' }).success,
        ).toBe(false);
    });
});
