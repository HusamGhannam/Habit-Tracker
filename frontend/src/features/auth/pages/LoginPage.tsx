import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, Navigate, useSearchParams } from 'react-router';
import { FormFieldError } from '@/components/forms/FormFieldError';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { AuthForm } from '@/features/auth/components/AuthForm';
import { PasswordInput } from '@/features/auth/components/PasswordInput';
import { SessionExpiredNotice } from '@/features/auth/components/SessionExpiredNotice';
import { useLogin } from '@/features/auth/hooks/useLogin';
import {
    loginSchema,
    type LoginFormValues,
} from '@/features/auth/schemas/auth.schema';
import { validateSafeReturnPath } from '@/lib/auth/redirect';
import { useAuthSession } from '@/lib/auth/session';
import { createZodResolver } from '@/lib/validation/zodResolver';
import type { AuthDevScenario } from '@/mocks/authMock';

const LOGIN_DEV_SCENARIOS: readonly {
    value: AuthDevScenario;
    label: string;
}[] = [
    { value: 'default', label: 'Valid login' },
    { value: 'invalid_credentials', label: 'Invalid credentials' },
    { value: 'login_throttled', label: 'Rate limited (429)' },
    { value: 'csrf_recovered', label: '419 CSRF retry' },
    { value: 'session_bootstrap_error', label: 'Network error' },
    { value: 'session_expired', label: 'Session expired' },
] as const;

export function LoginPage() {
    const [searchParams] = useSearchParams();
    const redirectParam = searchParams.get('redirectTo');
    const reasonParam = searchParams.get('reason');
    const { status, origin, expiredNotice, clearExpiredNotice } =
        useAuthSession();
    const [devScenario, setDevScenario] = useState<AuthDevScenario>('default');

    const {
        register,
        handleSubmit,
        setError,
        clearErrors,
        formState: { errors, isSubmitting },
    } = useForm<LoginFormValues>({
        resolver: createZodResolver(loginSchema),
        defaultValues: {
            email: import.meta.env.DEV ? 'alex@smallsteps.app' : '',
            password: '',
        },
    });

    const { submit, isPending, normalizedError } = useLogin({
        redirectTo: redirectParam,
        devScenario,
        onError: (err) => {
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
        },
    });

    if (status === 'authenticated' && origin !== 'dev-preview') {
        const target = validateSafeReturnPath(redirectParam, '/habits');
        return <Navigate to={target} replace />;
    }

    const showExpiredNotice =
        reasonParam === 'expired' ||
        status === 'expired' ||
        Boolean(expiredNotice) ||
        (import.meta.env.DEV && devScenario === 'session_expired');

    const safeRedirect = validateSafeReturnPath(redirectParam, '');
    const registerPath = safeRedirect
        ? `/register?redirectTo=${encodeURIComponent(safeRedirect)}`
        : '/register';

    const busy = isSubmitting || isPending;

    return (
        <div className="space-y-4">
            <AuthForm
                title="Welcome back."
                subtitle="Continue becoming your better self."
                banner={
                    <SessionExpiredNotice
                        visible={showExpiredNotice}
                        message={expiredNotice}
                    />
                }
                errorMessage={
                    normalizedError && !normalizedError.fields
                        ? normalizedError.message
                        : null
                }
                errorTitle={
                    normalizedError?.status === 429
                        ? 'Too many attempts'
                        : 'Sign-in failed'
                }
                onSubmit={handleSubmit(async (values) => {
                    clearErrors();
                    clearExpiredNotice();
                    await submit(values);
                })}
                footer={
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <span>New to Small Steps?</span>
                        <Link
                            to={registerPath}
                            className="inline-flex min-h-11 items-center font-semibold text-primary"
                        >
                            Create account
                        </Link>
                    </div>
                }
            >
                <div className="space-y-1.5">
                    <Label htmlFor="login-email">Email</Label>
                    <Input
                        id="login-email"
                        type="email"
                        inputMode="email"
                        autoComplete="email"
                        autoCapitalize="none"
                        spellCheck={false}
                        placeholder="you@example.com"
                        invalid={Boolean(errors.email)}
                        aria-describedby={
                            errors.email ? 'login-email-error' : undefined
                        }
                        {...register('email')}
                    />
                    <FormFieldError
                        id="login-email-error"
                        message={errors.email?.message}
                    />
                </div>

                <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                        <Label htmlFor="login-password">Password</Label>
                        <Link
                            to="/forgot-password"
                            className="inline-flex min-h-11 items-center text-xs font-medium text-primary"
                        >
                            Forgot password?
                        </Link>
                    </div>
                    <PasswordInput
                        id="login-password"
                        autoComplete="current-password"
                        placeholder="Enter your password"
                        invalid={Boolean(errors.password)}
                        aria-describedby={
                            errors.password ? 'login-password-error' : undefined
                        }
                        {...register('password')}
                    />
                    <FormFieldError
                        id="login-password-error"
                        message={errors.password?.message}
                    />
                </div>

                <Button
                    type="submit"
                    size="lg"
                    loading={busy}
                    className="w-full"
                >
                    Sign in
                </Button>
            </AuthForm>

            {import.meta.env.DEV ? (
                <section
                    aria-label="Development auth scenarios"
                    className="rounded-xl border border-dashed border-border bg-surface-muted/50 p-3 text-xs text-muted-foreground"
                >
                    <p className="mb-2 font-medium text-foreground">
                        Dev auth scenario
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                        {LOGIN_DEV_SCENARIOS.map((item) => (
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
