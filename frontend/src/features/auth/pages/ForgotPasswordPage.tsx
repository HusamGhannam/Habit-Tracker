import { useMutation } from '@tanstack/react-query';
import { MailCheck } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, Navigate } from 'react-router';
import { InlineAlert } from '@/components/feedback/InlineAlert';
import { FormFieldError } from '@/components/forms/FormFieldError';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { requestPasswordRecovery } from '@/features/auth/api/authApi';
import { AuthForm } from '@/features/auth/components/AuthForm';
import {
    forgotPasswordSchema,
    type ForgotPasswordFormValues,
} from '@/features/auth/schemas/auth.schema';
import { normalizeApiError } from '@/lib/api/errors';
import { useAuthSession } from '@/lib/auth/session';
import { ICON_STROKE } from '@/lib/icons/habit-icons';
import { createZodResolver } from '@/lib/validation/zodResolver';
import type { AuthDevScenario } from '@/mocks/authMock';

const FORGOT_DEV_SCENARIOS: readonly {
    value: AuthDevScenario;
    label: string;
}[] = [
    { value: 'default', label: 'Recovery sent' },
    { value: 'forgot_throttled', label: 'Rate limited (429)' },
    { value: 'forgot_unavailable', label: 'Service unavailable (503)' },
] as const;

export function ForgotPasswordPage() {
    const { status, origin } = useAuthSession();
    const [devScenario, setDevScenario] = useState<AuthDevScenario>('default');
    const [submittedMessage, setSubmittedMessage] = useState<string | null>(
        null,
    );
    const [submittedEmail, setSubmittedEmail] = useState<string>('');

    const {
        register,
        handleSubmit,
        setError,
        clearErrors,
        formState: { errors, isSubmitting },
    } = useForm<ForgotPasswordFormValues>({
        resolver: createZodResolver(forgotPasswordSchema),
        defaultValues: {
            email: '',
        },
    });

    const mutation = useMutation({
        mutationFn: async (values: ForgotPasswordFormValues) => {
            const normalizedEmail = values.email.trim().toLowerCase();
            setSubmittedEmail(normalizedEmail);
            return requestPasswordRecovery(
                { email: normalizedEmail },
                devScenario,
            );
        },
        onSuccess: (response) => {
            setSubmittedMessage(
                response.data.message ||
                    'If the account exists, password reset instructions will be sent.',
            );
        },
        onError: (err) => {
            const normalized = normalizeApiError(err);
            if (normalized.fields?.email?.[0]) {
                setError('email', {
                    type: 'server',
                    message: normalized.fields.email[0],
                });
            }
        },
    });

    if (status === 'authenticated' && origin !== 'dev-preview') {
        return <Navigate to="/habits" replace />;
    }

    const normalizedError = mutation.error
        ? normalizeApiError(mutation.error)
        : null;
    const busy = isSubmitting || mutation.isPending;

    return (
        <div className="space-y-4">
            <AuthForm
                title="Reset your password."
                subtitle="Enter the email associated with your account and we will send recovery instructions if an account matches."
                errorMessage={
                    normalizedError && !normalizedError.fields
                        ? normalizedError.message
                        : null
                }
                errorTitle={
                    normalizedError?.status === 429
                        ? 'Too many requests'
                        : 'Recovery request failed'
                }
                footer={
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <Link
                            to="/reset-password?code=1"
                            className="inline-flex min-h-11 items-center font-semibold text-primary"
                        >
                            Use a recovery code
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
                {submittedMessage ? (
                    <div className="space-y-4">
                        <InlineAlert
                            tone="success"
                            title="Check your email"
                            description={submittedMessage}
                        />

                        <div className="flex items-start gap-3 rounded-xl border border-border bg-surface-muted/40 p-3.5 text-sm text-muted-foreground">
                            <MailCheck
                                className="mt-0.5 h-5 w-5 shrink-0 text-primary"
                                strokeWidth={ICON_STROKE}
                                aria-hidden="true"
                            />
                            <p className="leading-relaxed">
                                Open the recovery link from your email on this
                                device to choose a new password. Links expire
                                automatically for security.
                            </p>
                        </div>

                        {import.meta.env.DEV ? (
                            <div className="rounded-xl border border-dashed border-border bg-surface-muted/40 p-3 text-xs text-muted-foreground">
                                <p className="mb-2 font-medium text-foreground">
                                    Dev preview shortcut
                                </p>
                                <Link
                                    to={`/reset-password?token=dev-reset-token&email=${encodeURIComponent(
                                        submittedEmail || 'alex@smallsteps.app',
                                    )}`}
                                    className="inline-flex min-h-11 items-center font-semibold text-primary"
                                >
                                    Open simulated reset link
                                </Link>
                            </div>
                        ) : null}

                        <div className="flex flex-wrap items-center gap-3">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => {
                                    setSubmittedMessage(null);
                                    mutation.reset();
                                }}
                            >
                                Try another email
                            </Button>
                            <Link
                                to="/login"
                                className="inline-flex min-h-11 items-center px-2 text-sm font-semibold text-primary"
                            >
                                Return to sign in
                            </Link>
                        </div>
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
                        <div className="space-y-1.5">
                            <Label htmlFor="forgot-email">Email</Label>
                            <Input
                                id="forgot-email"
                                type="email"
                                inputMode="email"
                                autoComplete="email"
                                autoCapitalize="none"
                                spellCheck={false}
                                placeholder="you@example.com"
                                invalid={Boolean(errors.email)}
                                aria-describedby={
                                    errors.email
                                        ? 'forgot-email-error'
                                        : undefined
                                }
                                {...register('email')}
                            />
                            <FormFieldError
                                id="forgot-email-error"
                                message={errors.email?.message}
                            />
                        </div>

                        <Button
                            type="submit"
                            size="lg"
                            loading={busy}
                            className="w-full"
                        >
                            Send reset link
                        </Button>
                    </form>
                )}
            </AuthForm>

            {import.meta.env.DEV ? (
                <section
                    aria-label="Development password recovery scenarios"
                    className="rounded-xl border border-dashed border-border bg-surface-muted/50 p-3 text-xs text-muted-foreground"
                >
                    <p className="mb-2 font-medium text-foreground">
                        Dev recovery scenario
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                        {FORGOT_DEV_SCENARIOS.map((item) => (
                            <button
                                key={item.value}
                                type="button"
                                onClick={() => {
                                    setDevScenario(item.value);
                                    setSubmittedMessage(null);
                                    mutation.reset();
                                }}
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
