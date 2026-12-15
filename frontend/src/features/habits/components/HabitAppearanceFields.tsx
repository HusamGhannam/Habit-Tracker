import { useId } from 'react';
import type {
    FieldErrors,
    UseFormSetValue,
    UseFormWatch,
} from 'react-hook-form';
import { FormFieldError } from '@/components/feedback/FormFieldError';
import { HabitColorPicker } from '@/components/habits/HabitColorPicker';
import { HabitIconPicker } from '@/components/habits/HabitIconPicker';
import { Label } from '@/components/ui/Label';
import type { HabitFormValues } from '@/features/habits/schemas/habitForm.schema';

export interface HabitAppearanceFieldsProps {
    watch: UseFormWatch<HabitFormValues>;
    setValue: UseFormSetValue<HabitFormValues>;
    errors: FieldErrors<HabitFormValues>;
    disabled?: boolean;
}

export function HabitAppearanceFields({
    watch,
    setValue,
    errors,
    disabled = false,
}: HabitAppearanceFieldsProps) {
    const headingId = useId();
    const color = watch('color');
    const icon = watch('icon');

    return (
        <section aria-labelledby={headingId} className="space-y-5">
            <div className="space-y-1">
                <h2
                    id={headingId}
                    className="text-lg font-semibold tracking-tight text-foreground"
                >
                    Make it yours
                </h2>
                <p className="text-sm text-muted-foreground">
                    Choose a color and icon that make this habit easy to
                    recognize on your dashboard.
                </p>
            </div>

            <div className="space-y-2.5">
                <Label>Color</Label>
                <HabitColorPicker
                    value={color}
                    disabled={disabled}
                    allowCustomHex
                    onChange={(nextHex) =>
                        setValue('color', nextHex, {
                            shouldDirty: true,
                            shouldValidate: true,
                        })
                    }
                />
                <FormFieldError message={errors.color?.message} />
            </div>

            <div className="space-y-2.5">
                <Label>Icon</Label>
                <HabitIconPicker
                    value={icon}
                    disabled={disabled}
                    onChange={(nextIcon) =>
                        setValue('icon', nextIcon, {
                            shouldDirty: true,
                            shouldValidate: true,
                        })
                    }
                />
                <FormFieldError message={errors.icon?.message} />
            </div>
        </section>
    );
}
