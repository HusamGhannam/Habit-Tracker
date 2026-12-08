import type { PropsWithChildren } from 'react';

type PlaceholderScreenProps = PropsWithChildren<{
    title: string;
    description: string;
}>;

export function PlaceholderScreen({
    title,
    description,
    children,
}: PlaceholderScreenProps) {
    return (
        <section
            aria-labelledby="page-title"
            className="space-y-3 rounded-xl border border-border bg-surface p-6 sm:p-8"
        >
            <h1
                id="page-title"
                className="text-2xl font-semibold tracking-tight"
            >
                {title}
            </h1>
            <p className="text-muted-foreground">{description}</p>
            {children}
        </section>
    );
}
