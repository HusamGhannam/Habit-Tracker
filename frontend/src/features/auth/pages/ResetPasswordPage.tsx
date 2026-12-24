import { useMutation } from '@tanstack/react-query';
import { CheckCircle2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useSearchParams } from 'react-router';
import { InlineAlert } from '@/components/feedback/InlineAlert';
import { FormFieldError } from '@/components/forms/FormFieldError';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { submitPasswordReset } from '@/features/auth/api/authApi';
import { AuthForm } from '@/features/auth/components/AuthForm';
import { PasswordInput } from '@/features/auth/components/PasswordInput';
import {
    resetPasswordSchema,
    type ResetPasswordFormValues,
} from '@/features/auth/schemas/auth.schema';
import { normalizeApiError } from '@/lib/api/errors';
import { ICON_STROKE } from '@/lib/icons/habit-icons';
import { createZodResolver } from '@/lib/validation/zodResolver';
import type { AuthDevScenario } from '@/mocks/authMock';

type ResetDevMode =
    'default' | 'reset_expired_token' | 'reset_network_error' | 'simulate_link';

const RESET_DEV_SCENARIOS: readonly {
    value: ResetDevMode;
    label: string;
}[] = [
    { value: 'simulate_link', label: 'Valid link' },
    { value: 'default', label: 'Current URL params' },
    { value: 'reset_expired_token', label: 'Invalid/expired token' },
    { value: 'reset_network_error', label: 'Network error' },
] as const;

export function ResetPasswordPage() {
    const [searchParams] = useSearchParams();
    const usingCode = searchParams.get('code') === '1';
    const initialTokenRef = useRef(searchParams.get('token')?.trim() ?? '');
    const initialEmailRef = useRef(
        searchParams.get('email')?.trim().toLowerCase() ?? '',
    );

    const [devMode, setDevMode] = useState<ResetDevMode>('default');
    const [completedReset, setCompletedReset] = useState(false);

    // Immediately scrub sensitive recovery parameters from browser address bar
    useEffect(() => {
        if (
            typeof window !== 'undefined' &&
            (window.location.search.includes('token=') ||
                window.location.search.includes('email='))
        ) {
            window.history.replaceState(
                null,
                '',
                `${window.location.pathname}${window.location.hash}`,
            );
        }
    }, []);

    const effectiveToken =
        import.meta.env.DEV &&
        (devMode === 'simulate_link' ||
            devMode === 'reset_expired_token' ||
            devMode === 'reset_network_error')
            ? initialTokenRef.current || 'dev-reset-token'
            : initialTokenRef.current;

    const effectiveEmail =
        import.meta.env.DEV &&
        (devMode === 'simulate_link' ||
            devMode === 'reset_expired_token' ||
            devMode === 'reset_network_error')
            ? initialEmailRef.current || 'alex@smallsteps.app'
            : initialEmailRef.current;

    const hasRequiredLinkParams = Boolean(effectiveToken && effectiveEmail);

    const {
        register,
        handleSubmit,
        setValue,
        setError,
        clearErrors,
        formState: { errors, isSubmitting },
    } = useForm<ResetPasswordFormValues>({
        resolver: createZodResolver(resetPasswordSchema),
        defaultValues: {
            email: effectiveEmail,
            token: effectiveToken,
            password: '',
            password_confirmation: '',
        },
    });

    useEffect(() => {
        setValue('email', effectiveEmail);
        setValue('token', effectiveToken);
    }, [effectiveEmail, effectiveToken, setValue]);

    const devScenario: AuthDevScenario =
        devMode === 'reset_expired_token' || devMode === 'reset_network_error'
            ? devMode
            : 'default';

    const mutation = useMutation({
        mutationFn: async (values: ResetPasswordFormValues) =>
            submitPasswordReset(
                {
                    email: values.email.trim().toLowerCase(),
                    token: values.token.trim(),
                    password: values.password,
                    password_confirmation: values.password_confirmation,
                },
                devScenario,
            ),
        onSuccess: () => {
            setCompletedReset(true);
        },
        onError: (err) => {
            const normalized = normalizeApiError(err);
            if (normalized.fields?.email?.[0]) {
                setError('email', {
                    type: 'server',
                    message: normalized.fields.email[0],
                });
            }
            if (normalized.fields?.password?.[0]) {
                setError('password', {
                    type: 'server',
                    message: normalized.fields.password[0],
                });
            }
        },
    });

    const normalizedError = mutation.error
        ? normalizeApiError(mutation.error)
        : null;
    const isTokenInvalidError = Boolean(normalizedError?.fields?.token?.[0]);
    const busy = isSubmitting || mutation.isPending;

    return (
        <div className="space-y-4">
            <AuthForm
                title="Choose a new password."
                subtitle="Set a new password with at least 12 characters, then sign in with your updated credentials."
                errorMessage={
                    normalizedError &&
                    !normalizedError.fields?.password &&
                    !normalizedError.fields?.email
                        ? (normalizedError.fields?.token?.[0] ??
                          normalizedError.message)
                        : null
                }
                errorTitle={
                    isTokenInvalidError
                        ? usingCode
                            ? 'Recovery code rejected'
                            : 'Recovery link expired'
                        : 'Unable to reset password'
                }
                footer={
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <Link
                            to="/forgot-password"
                            className="inline-flex min-h-11 items-center font-medium text-muted-foreground hover:text-foreground"
                        >
                            Request new link
                        </Link>
                        <Link
                            to="/login"
                            className="inline-flex min-h-11 items-center font-semibold text-primary"
                        >
                            Back to sign in
                        </Link>
                    </div>
                }
            >
                {completedReset ? (
                    <div className="space-y-4">
                        <div className="flex items-start gap-3 rounded-xl border border-success-border bg-success-bg/70 p-4 text-sm text-foreground">
                            <CheckCircle2
                                className="mt-0.5 h-5 w-5 shrink-0 text-success"
                                strokeWidth={ICON_STROKE}
                                aria-hidden="true"
                            />
                            <div className="space-y-1">
                                <p className="font-semibold">
                                    Password updated
                                </p>
                                <p className="text-muted-foreground">
                                    Sign in with your new password to access
                                    your habits.
                                </p>
                            </div>
                        </div>

                        <Link
                            to="/login"
                            className="inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground no-underline transition-colors hover:bg-primary/90"
                        >
                            Continue to sign in
                        </Link>
                    </div>
                ) : !hasRequiredLinkParams && !usingCode ? (
                    <div className="space-y-4">
                        <InlineAlert
                            tone="warning"
                            title="Invalid or incomplete reset link"
                            description="This page requires a valid recovery link from your password reset email. Request a fresh reset link to continue."
                        />
                        <Link
                            to="/forgot-password"
                            className="inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground no-underline transition-colors hover:bg-primary/90"
                        >
                            Request a new reset link
                        </Link>
                    </div>
                ) : (
                    <form
                        noValidate
                        onSubmit={handleSubmit(async (values) => {
                            clearErrors();
                            try {
                                await mutation.mutateAsync(values);
                            } catch {
                                // Handled cleanly via mutation.error and onError
                            }
                        })}
                        className="space-y-4"
                    >
                        {usingCode ? (
                            <div className="space-y-1.5">
                                <Label htmlFor="reset-code">
                                    Recovery code
                                </Label>
                                <Input
                                    id="reset-code"
                                    type="password"
                                    autoComplete="off"
                                    autoCapitalize="none"
                                    spellCheck={false}
                                    invalid={Boolean(errors.token)}
                                    aria-describedby="reset-code-error"
                                    {...register('token')}
                                />
                                <FormFieldError
                                    id="reset-code-error"
                                    message={errors.token?.message}
                                />
                            </div>
                        ) : (
                            <input type="hidden" {...register('token')} />
                        )}

                        <div className="space-y-1.5">
                            <Label htmlFor="reset-email">Account email</Label>
                            <Input
                                id="reset-email"
                                type="email"
                                inputMode="email"
                                autoComplete="email"
                                autoCapitalize="none"
                                spellCheck={false}
                                invalid={Boolean(errors.email)}
                                aria-describedby={
                                    errors.email
                                        ? 'reset-email-error'
                                        : undefined
                                }
                                {...register('email')}
                            />
                            <FormFieldError
                                id="reset-email-error"
                                message={errors.email?.message}
                            />
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="reset-password">New password</Label>
                            <PasswordInput
                                id="reset-password"
                                autoComplete="new-password"
                                placeholder="At least 12 characters"
                                invalid={Boolean(errors.password)}
                                aria-describedby={
                                    errors.password
                                        ? 'reset-password-error'
                                        : 'reset-password-hint'
                                }
                                {...register('password')}
                            />
                            <p
                                id="reset-password-hint"
                                className="text-xs text-muted-foreground"
                            >
                                Must be at least 12 characters.
                            </p>
                            <FormFieldError
                                id="reset-password-error"
                                message={errors.password?.message}
                            />
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="reset-password-confirm">
                                Confirm new password
                            </Label>
                            <PasswordInput
                                id="reset-password-confirm"
                                autoComplete="new-password"
                                placeholder="Repeat your new password"
                                invalid={Boolean(errors.password_confirmation)}
                                aria-describedby={
                                    errors.password_confirmation
                                        ? 'reset-password-confirm-error'
                                        : undefined
                                }
                                {...register('password_confirmation')}
                            />
                            <FormFieldError
                                id="reset-password-confirm-error"
                                message={errors.password_confirmation?.message}
                            />
                        </div>

                        {isTokenInvalidError && !usingCode ? (
                            <p className="text-sm text-muted-foreground">
                                Need a fresh email?{' '}
                                <Link
                                    to="/forgot-password"
                                    className="font-semibold text-primary"
                                >
                                    Request another recovery link
                                </Link>
                                .
                            </p>
                        ) : null}

                        <Button
                            type="submit"
                            size="lg"
                            loading={busy}
                            className="w-full"
                        >
                            Reset password
                        </Button>
                    </form>
                )}
            </AuthForm>

            {import.meta.env.DEV ? (
                <section
                    aria-label="Development password reset scenarios"
                    className="rounded-xl border border-dashed border-border bg-surface-muted/50 p-3 text-xs text-muted-foreground"
                >
                    <p className="mb-2 font-medium text-foreground">
                        Dev reset scenario
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                        {RESET_DEV_SCENARIOS.map((item) => (
                            <button
                                key={item.value}
                                type="button"
                                onClick={() => {
                                    setDevMode(item.value);
                                    setCompletedReset(false);
                                    mutation.reset();
                                }}
                                aria-pressed={devMode === item.value}
                                className={
                                    devMode === item.value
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
