import { useMemo, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { Link, Navigate, useSearchParams } from 'react-router';
import { FormFieldError } from '@/components/forms/FormFieldError';
import { TimezoneSelector } from '@/components/forms/TimezoneSelector';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { AuthForm } from '@/features/auth/components/AuthForm';
import { PasswordInput } from '@/features/auth/components/PasswordInput';
import { useRegister } from '@/features/auth/hooks/useRegister';
import {
    registerSchema,
    type RegisterFormValues,
} from '@/features/auth/schemas/auth.schema';
import { validateSafeReturnPath } from '@/lib/auth/redirect';
import { useAuthSession } from '@/lib/auth/session';
import { detectDeviceTimezone } from '@/lib/timezones/timezones';
import { createZodResolver } from '@/lib/validation/zodResolver';
import type { AuthDevScenario } from '@/mocks/authMock';

const REGISTER_DEV_SCENARIOS: readonly {
    value: AuthDevScenario;
    label: string;
}[] = [
    { value: 'default', label: 'Valid registration' },
    { value: 'register_duplicate_email', label: 'Duplicate email' },
    { value: 'register_invalid_timezone', label: 'Invalid timezone' },
    { value: 'login_throttled', label: 'Rate limited (429)' },
    { value: 'csrf_recovered', label: '419 CSRF retry' },
] as const;

export function RegisterPage() {
    const [searchParams] = useSearchParams();
    const redirectParam = searchParams.get('redirectTo');
    const { status, origin } = useAuthSession();
    const [devScenario, setDevScenario] = useState<AuthDevScenario>('default');

    const detectedTimezone = useMemo(() => detectDeviceTimezone() ?? 'UTC', []);

    const {
        register,
        handleSubmit,
        setValue,
        setError,
        clearErrors,
        control,
        formState: { errors, isSubmitting },
    } = useForm<RegisterFormValues>({
        resolver: createZodResolver(registerSchema),
        defaultValues: {
            name: '',
            email: '',
            password: '',
            password_confirmation: '',
            timezone: detectedTimezone,
        },
    });

    const selectedTimezone = useWatch({
        control,
        name: 'timezone',
    });

    const { submit, isPending, normalizedError } = useRegister({
        redirectTo: redirectParam,
        devScenario,
        onError: (err) => {
            if (err.fields?.name?.[0]) {
                setError('name', {
                    type: 'server',
                    message: err.fields.name[0],
                });
            }
            if (err.fields?.email?.[0]) {
                setError('email', {
                    type: 'server',
                    message: err.fields.email[0],
                });
            }
            if (err.fields?.password?.[0]) {
                setError('password', {
                    type: 'server',
                    message: err.fields.password[0],
                });
            }
            if (err.fields?.password_confirmation?.[0]) {
                setError('password_confirmation', {
                    type: 'server',
                    message: err.fields.password_confirmation[0],
                });
            }
            if (err.fields?.timezone?.[0]) {
                setError('timezone', {
                    type: 'server',
                    message: err.fields.timezone[0],
                });
            }
        },
    });

    if (status === 'authenticated' && origin !== 'dev-preview') {
        const target = validateSafeReturnPath(redirectParam, '/habits');
        return <Navigate to={target} replace />;
    }

    const safeRedirect = validateSafeReturnPath(redirectParam, '');
    const loginPath = safeRedirect
        ? `/login?redirectTo=${encodeURIComponent(safeRedirect)}`
        : '/login';

    const busy = isSubmitting || isPending;

    return (
        <div className="space-y-4">
            <AuthForm
                title="Start growing."
                subtitle="Small changes. Remarkable results."
                errorMessage={
                    normalizedError && !normalizedError.fields
                        ? normalizedError.message
                        : null
                }
                errorTitle={
                    normalizedError?.status === 429
                        ? 'Too many attempts'
                        : 'Unable to create account'
                }
                onSubmit={handleSubmit(async (values) => {
                    clearErrors();
                    await submit(values);
                })}
                footer={
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <span>Already have an account?</span>
                        <Link
                            to={loginPath}
                            className="inline-flex min-h-11 items-center font-semibold text-primary"
                        >
                            Sign in
                        </Link>
                    </div>
                }
            >
                <div className="space-y-1.5">
                    <Label htmlFor="register-name">Name</Label>
                    <Input
                        id="register-name"
                        type="text"
                        autoComplete="name"
                        maxLength={100}
                        placeholder="Alex Morgan"
                        invalid={Boolean(errors.name)}
                        aria-describedby={
                            errors.name ? 'register-name-error' : undefined
                        }
                        {...register('name')}
                    />
                    <FormFieldError
                        id="register-name-error"
                        message={errors.name?.message}
                    />
                </div>

                <div className="space-y-1.5">
                    <Label htmlFor="register-email">Email</Label>
                    <Input
                        id="register-email"
                        type="email"
                        inputMode="email"
                        autoComplete="email"
                        autoCapitalize="none"
                        spellCheck={false}
                        placeholder="you@example.com"
                        invalid={Boolean(errors.email)}
                        aria-describedby={
                            errors.email ? 'register-email-error' : undefined
                        }
                        {...register('email')}
                    />
                    <FormFieldError
                        id="register-email-error"
                        message={errors.email?.message}
                    />
                </div>

                <div className="space-y-1.5">
                    <Label htmlFor="register-password">Password</Label>
                    <PasswordInput
                        id="register-password"
                        autoComplete="new-password"
                        placeholder="At least 12 characters"
                        invalid={Boolean(errors.password)}
                        aria-describedby={
                            errors.password
                                ? 'register-password-error'
                                : 'register-password-hint'
                        }
                        {...register('password')}
                    />
                    <p
                        id="register-password-hint"
                        className="text-xs text-muted-foreground"
                    >
                        Use at least 12 characters (up to 72 bytes). No special
                        characters are forced.
                    </p>
                    <FormFieldError
                        id="register-password-error"
                        message={errors.password?.message}
                    />
                </div>

                <div className="space-y-1.5">
                    <Label htmlFor="register-password-confirm">
                        Confirm password
                    </Label>
                    <PasswordInput
                        id="register-password-confirm"
                        autoComplete="new-password"
                        placeholder="Repeat your password"
                        invalid={Boolean(errors.password_confirmation)}
                        aria-describedby={
                            errors.password_confirmation
                                ? 'register-password-confirm-error'
                                : undefined
                        }
                        {...register('password_confirmation')}
                    />
                    <FormFieldError
                        id="register-password-confirm-error"
                        message={errors.password_confirmation?.message}
                    />
                </div>

                <TimezoneSelector
                    id="register-timezone"
                    label="Initial tracking timezone"
                    description="Sets when your daily, weekly, and monthly tracking periods begin and end. Future timezone changes apply from your next local day onward so historical streaks stay accurate."
                    value={selectedTimezone}
                    onChange={(tz) => {
                        setValue('timezone', tz, {
                            shouldValidate: true,
                            shouldDirty: true,
                        });
                        clearErrors('timezone');
                    }}
                    error={errors.timezone?.message}
                    showDeviceSuggestion
                />

                <Button
                    type="submit"
                    size="lg"
                    loading={busy}
                    className="w-full"
                >
                    Create account
                </Button>
            </AuthForm>

            {import.meta.env.DEV ? (
                <section
                    aria-label="Development registration scenarios"
                    className="rounded-xl border border-dashed border-border bg-surface-muted/50 p-3 text-xs text-muted-foreground"
                >
                    <p className="mb-2 font-medium text-foreground">
                        Dev registration scenario
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                        {REGISTER_DEV_SCENARIOS.map((item) => (
                            <button
                                key={item.value}
                                type="button"
                                onClick={() => setDevScenario(item.value)}
                                aria-pressed={devScenario === item.value}
                                className={
                                    devScenario === item.value
                                        ? 'min-h-8 cursor-pointer rounded-md bg-primary px-2.5 py-1 font-medium text-primary-foreground'
                                        : 'min-h-8 cursor-pointer rounded-md border border-border bg-surface px-2.5 py-1 font-medium text-foreground hover:bg-surface-hover'
                                }
                            >
                                {item.label}
                            </button>
                        ))}
                    </div>
                </section>
            ) : null}
        </div>
    );
}
