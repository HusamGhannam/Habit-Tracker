import { z } from 'zod';
import { isValidIanaTimezone } from '@/lib/timezones/timezones';

const utf8ByteLength = (value: string) =>
    new TextEncoder().encode(value).length;

const emailSchema = z
    .string()
    .trim()
    .min(1, 'Enter your email address.')
    .max(255, 'Email must be 255 characters or fewer.')
    .email('Enter a valid email address.');

export const loginPasswordSchema = z
    .string()
    .min(1, 'Enter your password.')
    .refine((value) => !value.includes('\0'), {
        message: 'Password contains an unsupported character.',
    })
    .refine((value) => utf8ByteLength(value) <= 72, {
        message: 'Password must be 72 bytes or fewer.',
    });

export const newPasswordSchema = z
    .string()
    .min(12, 'Password must be at least 12 characters.')
    .refine((value) => !value.includes('\0'), {
        message: 'Password contains an unsupported character.',
    })
    .refine((value) => utf8ByteLength(value) <= 72, {
        message: 'Password must be 72 bytes or fewer.',
    });

export const loginSchema = z.object({
    email: emailSchema,
    password: loginPasswordSchema,
});

export type LoginFormValues = z.infer<typeof loginSchema>;

export const registerSchema = z
    .object({
        name: z
            .string()
            .trim()
            .min(1, 'Enter your name.')
            .max(100, 'Name must be 100 characters or fewer.'),
        email: emailSchema,
        password: newPasswordSchema,
        password_confirmation: z.string().min(1, 'Confirm your password.'),
        timezone: z
            .string()
            .trim()
            .min(1, 'Select a tracking timezone.')
            .max(100, 'Timezone must be 100 characters or fewer.')
            .refine((value) => isValidIanaTimezone(value), {
                message: 'Select a valid IANA timezone.',
            }),
    })
    .refine((values) => values.password === values.password_confirmation, {
        path: ['password_confirmation'],
        message: 'Passwords do not match.',
    });

export type RegisterFormValues = z.infer<typeof registerSchema>;

export const forgotPasswordSchema = z.object({
    email: emailSchema,
});

export type ForgotPasswordFormValues = z.infer<typeof forgotPasswordSchema>;

export const resetPasswordSchema = z
    .object({
        email: emailSchema,
        token: z
            .string()
            .trim()
            .min(1, 'Enter your recovery code or open a valid reset link.')
            .max(255, 'The recovery token is invalid.'),
        password: newPasswordSchema,
        password_confirmation: z.string().min(1, 'Confirm your new password.'),
    })
    .refine((values) => values.password === values.password_confirmation, {
        path: ['password_confirmation'],
        message: 'Passwords do not match.',
    });

export type ResetPasswordFormValues = z.infer<typeof resetPasswordSchema>;
