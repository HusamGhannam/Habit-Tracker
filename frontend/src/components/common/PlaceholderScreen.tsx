import type { PropsWithChildren } from 'react';
import { Card } from '@/components/ui/Card';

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
        <Card
            aria-labelledby="page-title"
            className="mx-auto max-w-xl space-y-4 p-6 sm:p-8"
        >
            <h1
                id="page-title"
                className="text-2xl font-semibold tracking-tight text-balance"
            >
                {title}
            </h1>
            <p className="text-sm leading-relaxed text-muted-foreground">
                {description}
            </p>
            {children}
        </Card>
    );
}
