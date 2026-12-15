import { useId, type ComponentProps, type ReactNode } from 'react';
import { cn } from '@/lib/utils/cn';

export type PageSectionProps = ComponentProps<'section'> & {
    title?: string;
    description?: string;
    action?: ReactNode;
};

export function PageSection({
    title,
    description,
    action,
    className,
    children,
    ...props
}: PageSectionProps) {
    const headingId = useId();

    return (
        <section
            aria-labelledby={title ? headingId : undefined}
            className={cn('space-y-4', className)}
            {...props}
        >
            {title || description || action ? (
                <div className="flex flex-wrap items-end justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                        {title ? (
                            <h2
                                id={headingId}
                                className="text-lg font-semibold tracking-tight text-foreground"
                            >
                                {title}
                            </h2>
                        ) : null}
                        {description ? (
                            <p className="text-sm leading-relaxed text-muted-foreground">
                                {description}
                            </p>
                        ) : null}
                    </div>
                    {action ? <div className="shrink-0">{action}</div> : null}
                </div>
            ) : null}
            {children}
        </section>
    );
}
