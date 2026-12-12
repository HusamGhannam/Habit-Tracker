import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { PageContainer } from '@/components/common/PageContainer';
import { PageHeader } from '@/components/common/PageHeader';
import { PageSection } from '@/components/common/PageSection';
import { FormFieldError } from '@/components/forms/FormFieldError';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { Skeleton } from '@/components/ui/Skeleton';
import { AccountForm } from '@/features/account/components/AccountForm';
import {
    useAccountProfile,
    useUpdateProfile,
} from '@/features/account/hooks/useAccount';
import {
    updateProfileSchema,
    type UpdateProfileFormValues,
} from '@/features/settings/schemas/settings.schema';
import { createZodResolver } from '@/lib/validation/zodResolver';
import type { SettingsDevScenario } from '@/mocks/authMock';

const PROFILE_DEV_SCENARIOS: readonly {
    value: SettingsDevScenario;
    label: string;
}[] = [
    { value: 'default', label: 'Default' },
    { value: 'profile_duplicate_email', label: 'Duplicate email (422)' },
    { value: 'version_conflict', label: 'Version conflict (409)' },
    { value: 'network_error', label: 'Network error' },
] as const;

export function ProfileSettingsPage() {
    const [devScenario, setDevScenario] =
        useState<SettingsDevScenario>('default');
    const [savedMessage, setSavedMessage] = useState<string | null>(null);

    const {
        profile,
        isLoading,
        isFetching,
        refetch: refetchProfile,
    } = useAccountProfile(devScenario);
    const updateProfile = useUpdateProfile(devScenario);

    const {
        register,
        handleSubmit,
        reset,
        setError,
        clearErrors,
        formState: { errors, isDirty, isSubmitting },
    } = useForm<UpdateProfileFormValues>({
        resolver: createZodResolver(updateProfileSchema),
        defaultValues: {
            name: profile?.name ?? '',
            email: profile?.email ?? '',
        },
    });

    useEffect(() => {
        if (profile && !isDirty) {
            reset({
                name: profile.name,
                email: profile.email,
            });
        }
    }, [isDirty, profile, reset]);

    const handleReloadLatest = async () => {
        setSavedMessage(null);
        updateProfile.reset();
        clearErrors();
        const result = await refetchProfile();
        if (result.data?.data) {
            reset({
                name: result.data.data.name,
                email: result.data.data.email,
            });
        }
    };

    const busy = isSubmitting || updateProfile.isPending;

    return (
        <PageContainer size="narrow">
            <PageHeader
                title="Profile"
                subtitle="Update how your name appears and the email associated with your account."
                backTo="/settings"
                backLabel="Settings"
            />

            <PageSection className="space-y-4">
                {isLoading && !profile ? (
                    <div className="space-y-3 rounded-2xl border border-border bg-surface p-6">
                        <Skeleton className="h-5 w-32" />
                        <Skeleton className="h-11 w-full" />
                        <Skeleton className="h-11 w-full" />
                    </div>
                ) : (
                    <AccountForm
                        title="Account details"
                        description="Changes are checked against your current account version so concurrent edits cannot silently overwrite each other."
                        errorMessage={
                            updateProfile.normalizedError &&
                            !updateProfile.normalizedError.fields
                                ? updateProfile.normalizedError.message
                                : null
                        }
                        successMessage={savedMessage}
                        isConflict={updateProfile.isVersionConflict}
                        reloadingLatest={isFetching}
                        onReloadLatest={() => void handleReloadLatest()}
                        onSubmit={handleSubmit(async (values) => {
                            if (!profile) return;
                            clearErrors();
                            setSavedMessage(null);
                            try {
                                const res = await updateProfile.mutateAsync({
                                    name: values.name,
                                    email: values.email,
                                    version: profile.version,
                                });
                                reset({
                                    name: res.data.name,
                                    email: res.data.email,
                                });
                                setSavedMessage(
                                    'Your profile details have been updated.',
                                );
                            } catch (err) {
                                const normalized =
                                    updateProfile.normalizedError ??
                                    (err as {
                                        fields?: Record<string, string[]>;
                                    });
                                if (normalized?.fields?.name?.[0]) {
                                    setError('name', {
                                        type: 'server',
                                        message: normalized.fields.name[0],
                                    });
                                }
                                if (normalized?.fields?.email?.[0]) {
                                    setError('email', {
                                        type: 'server',
                                        message: normalized.fields.email[0],
                                    });
                                }
                            }
                        })}
                    >
                        <div className="space-y-1.5">
                            <Label htmlFor="profile-name">Name</Label>
                            <Input
                                id="profile-name"
                                type="text"
                                autoComplete="name"
                                maxLength={100}
                                invalid={Boolean(errors.name)}
                                aria-describedby={
                                    errors.name
                                        ? 'profile-name-error'
                                        : undefined
                                }
                                {...register('name')}
                            />
                            <FormFieldError
                                id="profile-name-error"
                                message={errors.name?.message}
                            />
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="profile-email">Email</Label>
                            <Input
                                id="profile-email"
                                type="email"
                                inputMode="email"
                                autoComplete="email"
                                autoCapitalize="none"
                                spellCheck={false}
                                invalid={Boolean(errors.email)}
                                aria-describedby={
                                    errors.email
                                        ? 'profile-email-error'
                                        : undefined
                                }
                                {...register('email')}
                            />
                            <FormFieldError
                                id="profile-email-error"
                                message={errors.email?.message}
                            />
                        </div>

                        <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
                            <Button
                                type="submit"
                                loading={busy}
                                disabled={!profile}
                            >
                                Save profile
                            </Button>
                        </div>
                    </AccountForm>
                )}

                {import.meta.env.DEV ? (
                    <section
                        aria-label="Development profile scenarios"
                        className="rounded-xl border border-dashed border-border bg-surface-muted/50 p-3 text-xs text-muted-foreground"
                    >
                        <p className="mb-2 font-medium text-foreground">
                            Dev profile scenario
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                            {PROFILE_DEV_SCENARIOS.map((item) => (
                                <button
                                    key={item.value}
                                    type="button"
                                    onClick={() => {
                                        setDevScenario(item.value);
                                        updateProfile.reset();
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
