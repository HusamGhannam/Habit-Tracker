import type { FormEventHandler, ReactNode } from 'react';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
} from '@/components/ui/Card';
import { InlineAlert } from '@/components/feedback/InlineAlert';
import { cn } from '@/lib/utils/cn';

export interface AuthFormProps {
    title: string;
    subtitle: string;
    onSubmit?: FormEventHandler<HTMLFormElement>;
    banner?: ReactNode;
    errorMessage?: string | null;
    errorTitle?: string;
    footer?: ReactNode;
    children: ReactNode;
    className?: string;
}

export function AuthForm({
    title,
    subtitle,
    onSubmit,
    banner,
    errorMessage,
    errorTitle = 'Unable to continue',
    footer,
    children,
    className,
}: AuthFormProps) {
    return (
        <Card className={cn('w-full', className)}>
            <CardHeader className="space-y-1.5 pb-4">
                <h1
                    tabIndex={-1}
                    data-page-heading="true"
                    className="text-2xl font-semibold leading-snug tracking-tight text-balance text-foreground focus:outline-none"
                >
                    {title}
                </h1>
                <CardDescription className="text-sm leading-relaxed text-muted-foreground">
                    {subtitle}
                </CardDescription>
            </CardHeader>

            <CardContent className="space-y-5">
                {banner}

                {errorMessage ? (
                    <InlineAlert
                        tone="error"
                        title={errorTitle}
                        description={errorMessage}
                    />
                ) : null}

                {onSubmit ? (
                    <form noValidate onSubmit={onSubmit} className="space-y-4">
                        {children}
                    </form>
                ) : (
                    children
                )}

                {footer ? (
                    <div className="border-t border-border pt-4 text-sm text-muted-foreground">
                        {footer}
                    </div>
                ) : null}
            </CardContent>
        </Card>
    );
}
