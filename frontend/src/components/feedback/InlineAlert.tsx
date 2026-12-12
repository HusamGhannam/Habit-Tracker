import { AlertCircle, AlertTriangle, CheckCircle2, Info } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils/cn';

export type InlineAlertTone = 'info' | 'success' | 'warning' | 'error';

export interface InlineAlertProps {
    tone?: InlineAlertTone;
    title: string;
    description?: string;
    action?: ReactNode;
    className?: string;
}

const toneMap: Record<
    InlineAlertTone,
    { container: string; iconClass: string; Icon: typeof Info }
> = {
    info: {
        container: 'border-info-border bg-info-bg text-info-foreground',
        iconClass: 'text-info',
        Icon: Info,
    },
    success: {
        container:
            'border-success-border bg-success-bg text-success-foreground',
        iconClass: 'text-success',
        Icon: CheckCircle2,
    },
    warning: {
        container:
            'border-warning-border bg-warning-bg text-warning-foreground',
        iconClass: 'text-warning',
        Icon: AlertTriangle,
    },
    error: {
        container:
            'border-destructive-border bg-destructive-bg text-destructive-foreground',
        iconClass: 'text-destructive',
        Icon: AlertCircle,
    },
};

export function InlineAlert({
    tone = 'info',
    title,
    description,
    action,
    className,
}: InlineAlertProps) {
    const { container, iconClass, Icon } = toneMap[tone];

    return (
        <div
            role={tone === 'error' || tone === 'warning' ? 'alert' : 'status'}
            className={cn(
                'flex items-start gap-3 rounded-xl border p-4',
                container,
                className,
            )}
        >
            <Icon
                className={cn('mt-0.5 h-5 w-5 shrink-0', iconClass)}
                aria-hidden="true"
            />
            <div className="min-w-0 flex-1 space-y-1">
                <p className="text-sm font-semibold leading-snug">{title}</p>
                {description ? (
                    <p className="text-sm leading-relaxed opacity-90">
                        {description}
                    </p>
                ) : null}
                {action ? <div className="pt-2">{action}</div> : null}
            </div>
        </div>
    );
}
