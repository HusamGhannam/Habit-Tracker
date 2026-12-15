import { useId } from 'react';
import type {
    FieldErrors,
    UseFormRegister,
    UseFormWatch,
} from 'react-hook-form';
import { FormFieldError } from '@/components/feedback/FormFieldError';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { Textarea } from '@/components/ui/Textarea';
import type { HabitFormValues } from '@/features/habits/schemas/habitForm.schema';
import { MAX_HABIT_NAME_LENGTH } from '@/lib/measurement/units';

export interface HabitIdentityFieldsProps {
    register: UseFormRegister<HabitFormValues>;
    watch: UseFormWatch<HabitFormValues>;
    errors: FieldErrors<HabitFormValues>;
    disabled?: boolean;
}

export function HabitIdentityFields({
    register,
    watch,
    errors,
    disabled = false,
}: HabitIdentityFieldsProps) {
    const nameId = useId();
    const nameErrorId = useId();
    const nameHintId = useId();
    const descriptionId = useId();
    const motivationId = useId();

    const nameValue = watch('name') ?? '';
    const trimmedLength = nameValue.trim().length;

    return (
        <section aria-labelledby={`${nameId}-section`} className="space-y-5">
            <div className="space-y-1">
                <h2
                    id={`${nameId}-section`}
                    className="text-lg font-semibold tracking-tight text-foreground"
                >
                    Your habit
                </h2>
                <p className="text-sm text-muted-foreground">
                    Give your habit a clear, specific name and optional personal
                    context.
                </p>
            </div>

            <div className="space-y-1.5">
                <div className="flex items-baseline justify-between gap-2">
                    <Label htmlFor={nameId} required>
                        Habit name
                    </Label>
                    <span
                        className="text-xs tabular-nums text-muted-foreground"
                        aria-hidden="true"
                    >
                        {trimmedLength}/{MAX_HABIT_NAME_LENGTH}
                    </span>
                </div>
                <Input
                    id={nameId}
                    type="text"
                    maxLength={MAX_HABIT_NAME_LENGTH}
                    disabled={disabled}
                    invalid={Boolean(errors.name)}
                    aria-required="true"
                    aria-describedby={
                        errors.name
                            ? `${nameErrorId} ${nameHintId}`
                            : nameHintId
                    }
                    placeholder="e.g. Read books, Exercise, Study programming"
                    {...register('name')}
                />
                <p id={nameHintId} className="text-xs text-muted-foreground">
                    Keep it concrete, such as Drink water or Meditate.
                </p>
                <FormFieldError
                    id={nameErrorId}
                    message={errors.name?.message}
                />
            </div>

            <div className="space-y-1.5">
                <div className="flex items-baseline justify-between gap-2">
                    <Label htmlFor={descriptionId}>Description</Label>
                    <span className="text-xs text-muted-foreground">
                        Optional
                    </span>
                </div>
                <Textarea
                    id={descriptionId}
                    rows={2}
                    disabled={disabled}
                    invalid={Boolean(errors.description)}
                    placeholder="Optional details about when or how you practice this habit"
                    {...register('description')}
                />
                <FormFieldError message={errors.description?.message} />
            </div>

            <div className="space-y-1.5">
                <div className="flex items-baseline justify-between gap-2">
                    <Label htmlFor={motivationId}>Why it matters</Label>
                    <span className="text-xs text-muted-foreground">
                        Optional
                    </span>
                </div>
                <Textarea
                    id={motivationId}
                    rows={2}
                    disabled={disabled}
                    invalid={Boolean(errors.motivation)}
                    placeholder="Optional personal motivation — what kind of person does this help you become?"
                    {...register('motivation')}
                />
                <FormFieldError message={errors.motivation?.message} />
            </div>
        </section>
    );
}
