import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { PageContainer } from '@/components/common/PageContainer';
import { PageHeader } from '@/components/common/PageHeader';
import { PageSection } from '@/components/common/PageSection';
import { FormFieldError } from '@/components/forms/FormFieldError';
import { Button } from '@/components/ui/Button';
import { Label } from '@/components/ui/Label';
import { AccountForm } from '@/features/account/components/AccountForm';
import {
    useAccountProfile,
    useChangePassword,
} from '@/features/account/hooks/useAccount';
import { PasswordInput } from '@/features/auth/components/PasswordInput';
import {
    changePasswordSchema,
    type ChangePasswordFormValues,
} from '@/features/settings/schemas/settings.schema';
import { normalizeApiError } from '@/lib/api/errors';
import { createZodResolver } from '@/lib/validation/zodResolver';
import type { SettingsDevScenario } from '@/mocks/authMock';

const PASSWORD_DEV_SCENARIOS: readonly {
    value: SettingsDevScenario;
    label: string;
}[] = [
    { value: 'default', label: 'Valid change' },
    { value: 'wrong_current_password', label: 'Wrong current password (422)' },
    { value: 'version_conflict', label: 'Version conflict (409)' },
    { value: 'network_error', label: 'Network error' },
] as const;

export function ChangePasswordPage() {
    const [devScenario, setDevScenario] =
        useState<SettingsDevScenario>('default');
    const [savedMessage, setSavedMessage] = useState<string | null>(null);

    const {
        profile,
        isFetching,
        refetch: refetchProfile,
    } = useAccountProfile(devScenario);
    const changePassword = useChangePassword(devScenario);

    const {
        register,
        handleSubmit,
        reset,
        setError,
        clearErrors,
        formState: { errors, isSubmitting },
    } = useForm<ChangePasswordFormValues>({
        resolver: createZodResolver(changePasswordSchema),
        defaultValues: {
            current_password: '',
            password: '',
            password_confirmation: '',
        },
    });

    const handleReloadLatest = async () => {
        setSavedMessage(null);
        changePassword.reset();
        clearErrors();
        await refetchProfile();
    };

    const busy = isSubmitting || changePassword.isPending;

    return (
        <PageContainer size="narrow">
            <PageHeader
                title="Password"
                subtitle="Choose a strong password of at least 12 characters. Changing your password refreshes your current session token."
                backTo="/settings"
                backLabel="Settings"
            />

            <PageSection className="space-y-4">
                <AccountForm
                    title="Update password"
                    description="Other signed-in sessions will be invalidated once your password is updated."
                    errorMessage={
                        changePassword.normalizedError &&
                        !changePassword.normalizedError.fields
                            ? changePassword.normalizedError.message
                            : null
                    }
                    successMessage={savedMessage}
                    isConflict={changePassword.isVersionConflict}
                    reloadingLatest={isFetching}
                    onReloadLatest={() => void handleReloadLatest()}
                    onSubmit={handleSubmit(async (values) => {
                        if (!profile) return;
                        clearErrors();
                        setSavedMessage(null);
                        try {
                            await changePassword.mutateAsync({
                                current_password: values.current_password,
                                password: values.password,
                                password_confirmation:
                                    values.password_confirmation,
                                version: profile.version,
                            });
                            reset({
                                current_password: '',
                                password: '',
                                password_confirmation: '',
                            });
                            setSavedMessage(
                                'Your password has been updated and other sessions were signed out.',
                            );
                        } catch (err) {
                            const normalized = normalizeApiError(err);
                            if (normalized.fields?.current_password?.[0]) {
                                setError('current_password', {
                                    type: 'server',
                                    message:
                                        normalized.fields.current_password[0],
                                });
                            }
                            if (normalized.fields?.password?.[0]) {
                                setError('password', {
                                    type: 'server',
                                    message: normalized.fields.password[0],
                                });
                            }
                            if (normalized.fields?.password_confirmation?.[0]) {
                                setError('password_confirmation', {
                                    type: 'server',
                                    message:
                                        normalized.fields
                                            .password_confirmation[0],
                                });
                            }
                        }
                    })}
                >
                    <div className="space-y-1.5">
                        <Label htmlFor="password-current">
                            Current password
                        </Label>
                        <PasswordInput
                            id="password-current"
                            autoComplete="current-password"
                            placeholder="Enter your current password"
                            invalid={Boolean(errors.current_password)}
                            aria-describedby={
                                errors.current_password
                                    ? 'password-current-error'
                                    : undefined
                            }
                            {...register('current_password')}
                        />
                        <FormFieldError
                            id="password-current-error"
                            message={errors.current_password?.message}
                        />
                    </div>

                    <div className="space-y-1.5">
                        <Label htmlFor="password-new">New password</Label>
                        <PasswordInput
                            id="password-new"
                            autoComplete="new-password"
                            placeholder="At least 12 characters"
                            invalid={Boolean(errors.password)}
                            aria-describedby={
                                errors.password
                                    ? 'password-new-error'
                                    : 'password-new-hint'
                            }
                            {...register('password')}
                        />
                        <p
                            id="password-new-hint"
                            className="text-xs text-muted-foreground"
                        >
                            Minimum 12 characters, up to 72 bytes.
                        </p>
                        <FormFieldError
                            id="password-new-error"
                            message={errors.password?.message}
                        />
                    </div>

                    <div className="space-y-1.5">
                        <Label htmlFor="password-confirm">
                            Confirm new password
                        </Label>
                        <PasswordInput
                            id="password-confirm"
                            autoComplete="new-password"
                            placeholder="Repeat your new password"
                            invalid={Boolean(errors.password_confirmation)}
                            aria-describedby={
                                errors.password_confirmation
                                    ? 'password-confirm-error'
                                    : undefined
                            }
                            {...register('password_confirmation')}
                        />
                        <FormFieldError
                            id="password-confirm-error"
                            message={errors.password_confirmation?.message}
                        />
                    </div>

                    <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
                        <Button
                            type="submit"
                            loading={busy}
                            disabled={!profile}
                        >
                            Update password
                        </Button>
                    </div>
                </AccountForm>

                {import.meta.env.DEV ? (
                    <section
                        aria-label="Development password scenarios"
                        className="rounded-xl border border-dashed border-border bg-surface-muted/50 p-3 text-xs text-muted-foreground"
                    >
                        <p className="mb-2 font-medium text-foreground">
                            Dev password scenario
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                            {PASSWORD_DEV_SCENARIOS.map((item) => (
                                <button
                                    key={item.value}
                                    type="button"
                                    onClick={() => {
                                        setDevScenario(item.value);
                                        changePassword.reset();
                                        setSavedMessage(null);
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
            </PageSection>
        </PageContainer>
    );
}
