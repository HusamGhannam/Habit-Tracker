import { Archive, RefreshCw } from 'lucide-react';
import { Link } from 'react-router';
import { InlineAlert } from '@/components/feedback/InlineAlert';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { HabitAppearanceFields } from '@/features/habits/components/HabitAppearanceFields';
import { HabitFormActions } from '@/features/habits/components/HabitFormActions';
import { HabitIdentityFields } from '@/features/habits/components/HabitIdentityFields';
import { HabitPreview } from '@/features/habits/components/HabitPreview';
import { UnsavedChangesDialog } from '@/features/habits/components/UnsavedChangesDialog';
import type { useHabitForm } from '@/features/habits/hooks/useHabitForm';
import { TargetConfiguration } from '@/features/targets/components/TargetConfiguration';
import { ICON_STROKE } from '@/lib/icons/habit-icons';

export interface HabitFormProps {
    mode: 'create' | 'edit';
    controller: ReturnType<typeof useHabitForm>;
}

export function HabitForm({ mode, controller }: HabitFormProps) {
    const {
        form,
        onSubmit,
        handleCancel,
        loadedDetails,
        isSubmitting,
        submitError,
        versionConflict,
        reloadLatestVersion,
        blocker,
        allowNavigationRef,
        isArchived,
    } = controller;

    const {
        register,
        watch,
        setValue,
        trigger,
        formState: { errors, touchedFields, isSubmitted },
    } = form;

    const watchedName = watch('name') ?? '';
    const watchedUnit = watch('unit') ?? '';
    const watchedAmount = watch('targetAmount') ?? '';
    const watchedPeriod = watch('targetPeriod');
    const watchedColor = watch('color');
    const watchedIcon = watch('icon');

    const handlePrecisionChanged = () => {
        if (
            mode === 'create' &&
            (watchedAmount.trim().length > 0 ||
                touchedFields.targetAmount ||
                isSubmitted)
        ) {
            void trigger('targetAmount');
        }
    };

    const formDisabled = isSubmitting || isArchived;

    return (
        <>
            <form
                onSubmit={(event) => {
                    void onSubmit(event);
                }}
                noValidate
                className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12 lg:gap-8"
            >
                <div className="space-y-6 lg:col-span-7 lg:col-start-1">
                    {isArchived && loadedDetails ? (
                        <InlineAlert
                            tone="warning"
                            title="This habit is archived"
                            description="Archived habits keep their full history and cannot be edited while archived. Restore the habit first if you want to make changes."
                            action={
                                <div className="flex flex-wrap gap-2">
                                    <Link
                                        to="/habits/archived"
                                        className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-border bg-surface px-3.5 text-sm font-medium text-foreground no-underline transition-colors hover:bg-surface-hover"
                                    >
                                        <Archive
                                            className="h-4 w-4"
                                            strokeWidth={ICON_STROKE}
                                            aria-hidden="true"
                                        />
                                        <span>Open archived habits</span>
                                    </Link>
                                    <Link
                                        to={`/habits/${loadedDetails.habit.id}`}
                                        className="inline-flex min-h-11 items-center rounded-lg px-3.5 text-sm font-medium text-foreground no-underline transition-colors hover:bg-surface-hover"
                                    >
                                        View habit details
                                    </Link>
                                </div>
                            }
                        />
                    ) : null}

                    {submitError ? (
                        <InlineAlert
                            tone="error"
                            title={
                                versionConflict
                                    ? 'Habit changed in another session'
                                    : submitError.code === 'UNIT_LOCKED'
                                      ? 'Measurement unit is locked'
                                      : submitError.isUncertain
                                        ? 'Submission status uncertain'
                                        : 'Could not save habit'
                            }
                            description={submitError.message}
                            action={
                                versionConflict ? (
                                    <Button
                                        type="button"
                                        size="sm"
                                        variant="outline"
                                        onClick={() => {
                                            void reloadLatestVersion();
                                        }}
                                    >
                                        <RefreshCw
                                            className="h-4 w-4"
                                            strokeWidth={ICON_STROKE}
                                            aria-hidden="true"
                                        />
                                        <span>Reload latest version</span>
                                    </Button>
                                ) : undefined
                            }
                        />
                    ) : null}

                    <Card className="p-5 sm:p-6">
                        <HabitIdentityFields
                            register={register}
                            watch={watch}
                            errors={errors}
                            disabled={formDisabled}
                        />
                    </Card>

                    <Card className="p-5 sm:p-6">
                        <TargetConfiguration
                            mode={mode}
                            habit={loadedDetails?.habit}
                            register={register}
                            watch={watch}
                            setValue={setValue}
                            errors={errors}
                            onPrecisionChanged={handlePrecisionChanged}
                            disabled={formDisabled}
                        />
                    </Card>

                    <Card className="p-5 sm:p-6">
                        <HabitAppearanceFields
                            watch={watch}
                            setValue={setValue}
                            errors={errors}
                            disabled={formDisabled}
                        />
                    </Card>
                </div>

                <div className="lg:sticky lg:top-20 lg:col-span-5 lg:col-start-8 lg:row-span-2 lg:row-start-1">
                    <HabitPreview
                        mode={mode}
                        name={watchedName}
                        unit={watchedUnit}
                        targetAmount={watchedAmount}
                        targetPeriod={watchedPeriod}
                        color={watchedColor}
                        icon={watchedIcon}
                        existingSummary={loadedDetails?.summary}
                    />
                </div>

                <div className="lg:col-span-7 lg:col-start-1">
                    <HabitFormActions
                        mode={mode}
                        isSubmitting={isSubmitting}
                        disabled={isArchived}
                        onCancel={handleCancel}
                    />
                </div>
            </form>

            <UnsavedChangesDialog
                open={blocker.state === 'blocked'}
                onKeepEditing={() => blocker.reset?.()}
                onDiscard={() => {
                    allowNavigationRef.current = true;
                    blocker.proceed?.();
                }}
            />
        </>
    );
}
