import { z } from 'zod';
import { isValidIanaTimezone } from '@/lib/timezones/timezones';

const utf8ByteLength = (value: string) =>
    new TextEncoder().encode(value).length;

export const updateProfileSchema = z.object({
    name: z
        .string()
        .trim()
        .min(1, 'Enter your name.')
        .max(100, 'Name must be 100 characters or fewer.'),
    email: z
        .string()
        .trim()
        .min(1, 'Enter your email address.')
        .max(255, 'Email must be 255 characters or fewer.')
        .email('Enter a valid email address.'),
});

export type UpdateProfileFormValues = z.infer<typeof updateProfileSchema>;

const passwordRule = z
    .string()
    .min(12, 'New password must be at least 12 characters.')
    .refine((value) => !value.includes('\0'), {
        message: 'Password contains an unsupported character.',
    })
    .refine((value) => utf8ByteLength(value) <= 72, {
        message: 'Password must be 72 bytes or fewer.',
    });

export const changePasswordSchema = z
    .object({
        current_password: z
            .string()
            .min(1, 'Enter your current password.')
            .refine((value) => !value.includes('\0'), {
                message: 'Password contains an unsupported character.',
            })
            .refine((value) => utf8ByteLength(value) <= 72, {
                message: 'Password must be 72 bytes or fewer.',
            }),
        password: passwordRule,
        password_confirmation: z.string().min(1, 'Confirm your new password.'),
    })
    .refine((values) => values.password === values.password_confirmation, {
        path: ['password_confirmation'],
        message: 'New passwords do not match.',
    });

export type ChangePasswordFormValues = z.infer<typeof changePasswordSchema>;

export const changeTimezoneSchema = z.object({
    timezone: z
        .string()
        .trim()
        .min(1, 'Select a tracking timezone.')
        .max(100, 'Timezone must be 100 characters or fewer.')
        .refine((value) => isValidIanaTimezone(value), {
            message: 'Select a valid IANA timezone.',
        }),
});

export type ChangeTimezoneFormValues = z.infer<typeof changeTimezoneSchema>;
