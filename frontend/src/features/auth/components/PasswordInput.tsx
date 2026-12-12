import { Eye, EyeOff } from 'lucide-react';
import { useState, type ComponentProps } from 'react';
import { Input } from '@/components/ui/Input';
import { ICON_STROKE } from '@/lib/icons/habit-icons';
import { cn } from '@/lib/utils/cn';

export type PasswordInputProps = Omit<ComponentProps<'input'>, 'type'> & {
    invalid?: boolean;
};

export function PasswordInput({
    className,
    invalid = false,
    disabled = false,
    ...props
}: PasswordInputProps) {
    const [visible, setVisible] = useState(false);

    return (
        <div className="relative">
            <Input
                type={visible ? 'text' : 'password'}
                invalid={invalid}
                disabled={disabled}
                className={cn('pr-12', className)}
                {...props}
            />
            <button
                type="button"
                disabled={disabled}
                aria-label={visible ? 'Hide password' : 'Show password'}
                aria-pressed={visible}
                onClick={() => setVisible((prev) => !prev)}
                className="absolute top-1/2 right-1 inline-flex min-h-10 min-w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-surface-hover hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50"
            >
                {visible ? (
                    <EyeOff
                        className="h-4 w-4"
                        strokeWidth={ICON_STROKE}
                        aria-hidden="true"
                    />
                ) : (
                    <Eye
                        className="h-4 w-4"
                        strokeWidth={ICON_STROKE}
                        aria-hidden="true"
                    />
                )}
            </button>
        </div>
    );
}
