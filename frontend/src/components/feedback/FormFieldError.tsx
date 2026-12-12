import { AlertCircle } from 'lucide-react';
import { cn } from '@/lib/utils/cn';

export interface FormFieldErrorProps {
    message?: string;
    id?: string;
    className?: string;
}

export function FormFieldError({
    message,
    id,
    className,
}: FormFieldErrorProps) {
    if (!message) return null;

    return (
        <p
            id={id}
            role="alert"
            className={cn(
                'mt-1.5 flex items-center gap-1.5 text-xs font-medium text-destructive',
                className,
            )}
        >
            <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{message}</span>
        </p>
    );
}
